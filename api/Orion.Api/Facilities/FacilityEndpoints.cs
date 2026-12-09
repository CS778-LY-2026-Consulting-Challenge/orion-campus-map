using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Npgsql;

namespace Orion.Api.Facilities;

// Shared saving (#104, #105). Requests are checked here, where they enter the
// API, with the same rules as web/src/shared/types.ts. The contract is on #104.

public record NewFacilityRequest(string? Type, string? FloorId, string? RoomId, double[]? Point, string? Name, string? Details);
public record StateChangeRequest(string? Condition, string? Presence);
public record PositionChangeRequest(string? FloorId, string? RoomId, double[]? Point);

public record StateResponse(string Condition, string Presence, DateTime? UpdatedAt);
public record FacilityResponse(Guid Id, string Type, string FloorId, string? RoomId, double[] Point, string Name, string? Details, StateResponse State);
public record StateValues(string Condition, string Presence);
public record FacilityUpdateResponse(string Id, Guid FacilityId, string FacilityName, string Kind, StateValues? Previous, StateValues? Next, string By, DateTime At);

/// <summary>The floors of each building that the app shows. Hidden floors (#77) are not listed, so nothing can be added on them.</summary>
public class ShownFloorsOptions : Dictionary<string, string[]>;

public static class FacilityEndpoints
{
    public const string PassphraseHeader = "X-Team-Passphrase";
    /// <summary>A random ID the app sends with each save, and again on Retry, so one save makes one event.</summary>
    public const string RequestIdHeader = "Idempotency-Key";
    public const string WritePolicy = "writes";
    public const string TeamPolicy = "team";

    /// <summary>
    /// The types of an Added facility. Toilets and study spaces are rooms in
    /// the University's map data, so they are not facility types; rows saved
    /// with those types before are kept but never listed.
    /// </summary>
    static readonly string[] Types = ["microwave", "printer", "vending", "water", "other"];
    /// <summary>
    /// The types a page opened before printers and vending machines (#245)
    /// understands. Such a page sends no list of types, and would reject the
    /// whole list if it held any other type.
    /// </summary>
    static readonly string[] TypesForOlderPages = ["water", "microwave", "other"];
    static readonly string[] Conditions = ["unknown", "working", "not-working"];
    static readonly string[] Presences = ["unknown", "present", "absent"];

    public static void MapFacilityEndpoints(this WebApplication app)
    {
        app.MapGet("/api/buildings/{buildingId}/facilities", ListFacilities);
        app.MapPost("/api/facilities", AddFacility).RequireRateLimiting(WritePolicy);
        app.MapPatch("/api/facilities/{id:guid}/state", UpdateState).RequireRateLimiting(WritePolicy);
        app.MapPatch("/api/facilities/{id:guid}/position", MoveFacility).RequireRateLimiting(WritePolicy);
        app.MapDelete("/api/facilities/{id:guid}", RemoveFacility).RequireRateLimiting(WritePolicy);
        app.MapGet("/api/updates", RecentUpdates).RequireRateLimiting(TeamPolicy);
        app.MapPost("/api/updates/{id:long}/undo", Undo).RequireRateLimiting(TeamPolicy);
    }

    /// <param name="types">The types the page understands, comma-separated, so a page opened before a type existed is never sent one.</param>
    static async Task<IResult> ListFacilities(string buildingId, string? types, OrionDb db, CancellationToken cancel)
    {
        // Only current types: a team undo can make an older toilet or study row current again.
        var shown = Types.Intersect(types?.Split(',') ?? TypesForOlderPages).ToArray();
        var facilities = await db.Facilities
            .Where(f => f.BuildingId == buildingId && !f.Removed && shown.Contains(f.Type))
            .OrderBy(f => f.FloorId).ThenBy(f => f.Name)
            .ToListAsync(cancel);
        return Results.Ok(facilities.Select(ToResponse));
    }

    static async Task<IResult> AddFacility(NewFacilityRequest request, HttpRequest http, ShownFloorsOptions shownFloors, OrionDb db, TimeProvider clock, CancellationToken cancel)
    {
        if (!TryReadRequestId(http, out var requestId)) return InvalidRequestId();

        var buildingId = shownFloors.FirstOrDefault(b => b.Value.Contains(request.FloorId)).Key;
        var name = request.Name?.Trim() ?? "";
        if (request.Type == "other")
        {
            request = request with
            {
                Type = name.ToLowerInvariant() switch
                {
                    "printer" => "printer",
                    "vending machine" => "vending",
                    _ => "other"
                }
            };
        }
        var details = string.IsNullOrWhiteSpace(request.Details) ? null : request.Details.Trim();
        var problem =
            !Types.Contains(request.Type) ? "Choose one of the facility types." :
            PositionProblem(buildingId is not null, request.FloorId, request.RoomId, request.Point) ??
            (name.Length is < 1 or > 60 ? "Give the facility a name of 1 to 60 characters." :
            details?.Length > 200 ? "Keep the details to 200 characters." :
            null);
        if (problem is not null) return Error(StatusCodes.Status400BadRequest, "invalid", problem);

        var save = requestId is { } key
            ? new SaveRequest(key, Fingerprint("add", request.Type, request.FloorId, request.RoomId, request.Point![0], request.Point[1], name, details))
            : null;
        if (save is not null && await Repeat(db, save, cancel) is { } answer) return answer;

        var facility = new Facility
        {
            Id = Guid.NewGuid(),
            BuildingId = buildingId!,
            FloorId = request.FloorId!,
            RoomId = request.RoomId,
            Type = request.Type!,
            Name = name,
            Details = details,
            Lng = request.Point![0],
            Lat = request.Point[1],
            Condition = "unknown",
            Presence = "unknown",
        };
        var removed = new FacilitySnapshot("unknown", "unknown", null, Removed: true);
        db.Facilities.Add(facility);
        db.FacilityEvents.Add(new FacilityEvent
        {
            Facility = facility,
            Kind = "added",
            Actor = "student",
            RequestId = save?.Id,
            RequestFingerprint = save?.Fingerprint,
            At = Now(clock),
            Before = removed,
            After = facility.Snapshot(),
        });
        try
        {
            await db.SaveChangesAsync(cancel);
        }
        catch (DbUpdateException error) when (save is not null && IsRequestIdTaken(error))
        {
            // Another request with this ID was saved while this one was saving.
            db.ChangeTracker.Clear();
            return (await Repeat(db, save, cancel))!;
        }
        return Created(facility);
    }

    static async Task<IResult> UpdateState(Guid id, StateChangeRequest change, HttpRequest http, OrionDb db, TimeProvider clock, CancellationToken cancel)
    {
        if (!TryReadRequestId(http, out var requestId)) return InvalidRequestId();
        var problem =
            change.Condition is null && change.Presence is null ? "Change the condition, the presence or both." :
            change.Condition is not null && !Conditions.Contains(change.Condition) ? "Unknown condition." :
            change.Presence is not null && !Presences.Contains(change.Presence) ? "Unknown presence." :
            null;
        if (problem is not null) return Error(StatusCodes.Status400BadRequest, "invalid", problem);

        var save = requestId is { } key ? new SaveRequest(key, Fingerprint("state", id, change.Condition, change.Presence)) : null;

        await using var transaction = await db.Database.BeginTransactionAsync(cancel);
        var facility = await LockFacility(db, id, cancel);
        if (facility is null || facility.Removed) return NotFound();
        // The facility's row is locked, so a retry of this save waits here
        // until the first try has committed, and then finds it.
        if (save is not null && await Repeat(db, save, cancel) is { } answer) return answer;

        var before = facility.Snapshot();
        facility.Condition = change.Condition ?? facility.Condition;
        facility.Presence = change.Presence ?? facility.Presence;
        facility.UpdatedAt = Now(clock);
        return await SaveChange(db, transaction, facility, "state", before, facility.UpdatedAt.Value, save, cancel, () => Results.Ok(ToResponse(facility)));
    }

    /// <summary>Puts a facility somewhere else in its building (#261). Its state stays as it is.</summary>
    static async Task<IResult> MoveFacility(Guid id, PositionChangeRequest request, HttpRequest http, ShownFloorsOptions shownFloors, OrionDb db, TimeProvider clock, CancellationToken cancel)
    {
        if (!TryReadRequestId(http, out var requestId)) return InvalidRequestId();
        var save = requestId is { } key
            ? new SaveRequest(key, Fingerprint("move", id, request.FloorId, request.RoomId, request.Point))
            : null;

        await using var transaction = await db.Database.BeginTransactionAsync(cancel);
        var facility = await LockFacility(db, id, cancel);
        if (facility is null) return NotFound();
        if (save is not null && await Repeat(db, save, cancel) is { } answer) return answer;
        if (facility.Removed) return NotFound();

        var floorShown = shownFloors.TryGetValue(facility.BuildingId, out var floors) && floors.Contains(request.FloorId);
        if (PositionProblem(floorShown, request.FloorId, request.RoomId, request.Point) is { } problem)
            return Error(StatusCodes.Status400BadRequest, "invalid", problem);

        var before = facility.Snapshot();
        facility.FloorId = request.FloorId!;
        facility.RoomId = request.RoomId;
        facility.Lng = request.Point![0];
        facility.Lat = request.Point[1];
        return await SaveChange(db, transaction, facility, "moved", before, Now(clock), save, cancel, () => Results.Ok(ToResponse(facility)));
    }

    /// <summary>
    /// Takes a facility off the map for everyone, such as one added by
    /// mistake. It is kept, so the team can undo the removal (#148).
    /// </summary>
    static async Task<IResult> RemoveFacility(Guid id, HttpRequest http, OrionDb db, TimeProvider clock, CancellationToken cancel)
    {
        if (!TryReadRequestId(http, out var requestId)) return InvalidRequestId();
        var save = requestId is { } key ? new SaveRequest(key, Fingerprint("remove", id)) : null;

        await using var transaction = await db.Database.BeginTransactionAsync(cancel);
        var facility = await LockFacility(db, id, cancel);
        if (facility is null) return NotFound();
        // A retry of a removal that was saved finds the facility removed, and is answered as the first try was.
        if (save is not null && await Repeat(db, save, cancel) is { } answer) return answer;
        if (facility.Removed) return NotFound();

        var before = facility.Snapshot();
        facility.Removed = true;
        return await SaveChange(db, transaction, facility, "removed", before, Now(clock), save, cancel, Results.NoContent);
    }

    /// <summary>Records a change a student made to a locked facility, and commits it.</summary>
    static async Task<IResult> SaveChange(OrionDb db, IDbContextTransaction transaction, Facility facility, string kind,
        FacilitySnapshot before, DateTime at, SaveRequest? save, CancellationToken cancel, Func<IResult> answer)
    {
        db.FacilityEvents.Add(new FacilityEvent
        {
            FacilityId = facility.Id,
            Kind = kind,
            Actor = "student",
            RequestId = save?.Id,
            RequestFingerprint = save?.Fingerprint,
            At = at,
            Before = before,
            After = facility.Snapshot(),
        });
        try
        {
            await db.SaveChangesAsync(cancel);
        }
        catch (DbUpdateException error) when (save is not null && IsRequestIdTaken(error))
        {
            // Another request with this ID, such as an addition, was saved
            // while this one was saving. Nothing of this one is kept.
            await transaction.RollbackAsync(cancel);
            db.ChangeTracker.Clear();
            return (await Repeat(db, save, cancel))!;
        }
        await transaction.CommitAsync(cancel);
        return answer();
    }

    /// <summary>Why a facility cannot be placed here, or null when it can.</summary>
    /// <param name="floorShown">The floor is one the map shows, in the facility's building.</param>
    static string? PositionProblem(bool floorShown, string? floorId, string? roomId, double[]? point) =>
        !floorShown ? "Choose a floor that the map shows." :
        roomId is not null && !roomId.StartsWith($"{floorId}/", StringComparison.Ordinal) ? "The room is not on the chosen floor." :
        point is not [var lng, var lat] || !double.IsFinite(lng) || !double.IsFinite(lat) || Math.Abs(lng) > 180 || Math.Abs(lat) > 90 ? "The location is not a valid point." :
        null;

    static async Task<IResult> RecentUpdates(string? building, HttpRequest http, TeamOptions team, OrionDb db, CancellationToken cancel)
    {
        if (!IsTeam(http, team)) return Unauthorized();
        if (string.IsNullOrEmpty(building)) return Error(StatusCodes.Status400BadRequest, "invalid", "Say which building.");

        var events = await db.FacilityEvents
            .Where(e => e.Facility.BuildingId == building)
            .OrderByDescending(e => e.Id)
            .Take(50)
            .Select(e => new { e.Id, e.FacilityId, e.Facility.Name, e.Kind, e.Actor, e.At, e.Before, e.After })
            .ToListAsync(cancel);
        return Results.Ok(events.Select(e => new FacilityUpdateResponse(
            e.Id.ToString(), e.FacilityId, e.Name, e.Kind, Values(e.Before), Values(e.After), e.Actor, e.At)));
    }

    static async Task<IResult> Undo(long id, HttpRequest http, TeamOptions team, OrionDb db, TimeProvider clock, CancellationToken cancel)
    {
        if (!IsTeam(http, team)) return Unauthorized();
        var target = await db.FacilityEvents.SingleOrDefaultAsync(e => e.Id == id, cancel);
        if (target is null) return Error(StatusCodes.Status404NotFound, "not-found", "That update does not exist.");

        await using var transaction = await db.Database.BeginTransactionAsync(cancel);
        var facility = (await LockFacility(db, target.FacilityId, cancel))!;
        // Undo works back through the updates still in effect: undos, and the
        // updates they undid, are skipped. So after undoing a state change the
        // team can undo the addition before it, and an undo is never undone.
        var latest = await db.FacilityEvents
            .Where(e => e.FacilityId == facility.Id && e.Kind != "undo" && !db.FacilityEvents.Any(u => u.UndoesEventId == e.Id))
            .MaxAsync(e => (long?)e.Id, cancel);
        if (latest != target.Id)
            return Error(StatusCodes.Status409Conflict, "conflict", "This facility has a newer update. Undo that one first.");

        var before = facility.Snapshot();
        facility.Restore(target.Before);
        db.FacilityEvents.Add(new FacilityEvent
        {
            FacilityId = facility.Id,
            Kind = "undo",
            Actor = "team",
            UndoesEventId = target.Id,
            At = Now(clock),
            Before = before,
            After = target.Before,
        });
        await db.SaveChangesAsync(cancel);
        await transaction.CommitAsync(cancel);
        return Results.NoContent();
    }

    /// <summary>The server's time, cut to whole microseconds as PostgreSQL keeps it, so a time restored by undo equals the one first sent.</summary>
    static DateTime Now(TimeProvider clock)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        return now.AddTicks(-(now.Ticks % 10));
    }

    /// <summary>Reads the facility and holds its row until the transaction ends, so two changes to one facility never interleave.</summary>
    static Task<Facility?> LockFacility(OrionDb db, Guid id, CancellationToken cancel) =>
        db.Facilities.FromSql($"""SELECT * FROM "Facilities" WHERE "Id" = {id} FOR UPDATE""").SingleOrDefaultAsync(cancel);

    static bool IsTeam(HttpRequest http, TeamOptions team)
    {
        // Hashing first makes both sides the same length, so the comparison
        // takes the same time whatever was sent.
        var given = SHA256.HashData(Encoding.UTF8.GetBytes(http.Headers[PassphraseHeader].ToString()));
        var expected = SHA256.HashData(Encoding.UTF8.GetBytes(team.Passphrase));
        return CryptographicOperations.FixedTimeEquals(given, expected);
    }

    static FacilityResponse ToResponse(Facility f) => new(
        f.Id, f.Type, f.FloorId, f.RoomId, [f.Lng, f.Lat], f.Name, f.Details,
        new StateResponse(f.Condition, f.Presence, f.UpdatedAt));

    static StateValues? Values(FacilitySnapshot snapshot) =>
        snapshot.Removed ? null : new StateValues(snapshot.Condition, snapshot.Presence);

    public static IResult Error(int status, string error, string message) =>
        Results.Json(new { error, message }, statusCode: status);

    /// <summary>Reads the optional request ID. False when one was sent but is not a UUID.</summary>
    static bool TryReadRequestId(HttpRequest http, out Guid? requestId)
    {
        requestId = null;
        if (!http.Headers.TryGetValue(RequestIdHeader, out var value)) return true;
        if (!Guid.TryParse(value.ToString(), out var parsed)) return false;
        requestId = parsed;
        return true;
    }

    /// <summary>A save's request ID, and what it asked for: the operation, its target and its values.</summary>
    record SaveRequest(Guid Id, string Fingerprint);

    static string Fingerprint(params object?[] parts) =>
        Convert.ToHexString(SHA256.HashData(JsonSerializer.SerializeToUtf8Bytes(parts)));

    /// <summary>
    /// What to answer when this request ID was already saved: the first
    /// save's result if this request asks for exactly the same thing, or a
    /// conflict if it asks for anything else. Null when the ID is new.
    /// </summary>
    static async Task<IResult?> Repeat(OrionDb db, SaveRequest save, CancellationToken cancel)
    {
        var earlier = await db.FacilityEvents.Include(e => e.Facility).SingleOrDefaultAsync(e => e.RequestId == save.Id, cancel);
        if (earlier is null) return null;
        if (earlier.RequestFingerprint != save.Fingerprint) return RequestIdUsedElsewhere();
        return earlier.Kind switch
        {
            "added" => Created(earlier.Facility),
            "removed" => Results.NoContent(),
            _ => Results.Ok(ToResponse(earlier.Facility)),
        };
    }

    static bool IsRequestIdTaken(DbUpdateException error) =>
        error.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation, ConstraintName: "IX_FacilityEvents_RequestId" };

    static IResult Created(Facility facility) => Results.Json(ToResponse(facility), statusCode: StatusCodes.Status201Created);
    static IResult InvalidRequestId() => Error(StatusCodes.Status400BadRequest, "invalid", $"{RequestIdHeader} must be a UUID.");
    static IResult RequestIdUsedElsewhere() => Error(StatusCodes.Status409Conflict, "conflict", "This request ID was already used for a different save.");

    static IResult NotFound() => Error(StatusCodes.Status404NotFound, "not-found", "That facility does not exist.");
    static IResult Unauthorized() => Error(StatusCodes.Status401Unauthorized, "unauthorized", "The team passphrase is wrong.");
}

/// <summary>The team's shared passphrase (#78), from the server's secrets only.</summary>
public record TeamOptions(string Passphrase);
