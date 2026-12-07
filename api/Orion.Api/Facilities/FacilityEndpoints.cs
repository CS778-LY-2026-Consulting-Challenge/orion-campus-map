using System.Security.Cryptography;
using System.Text;
using Microsoft.EntityFrameworkCore;

namespace Orion.Api.Facilities;

// Shared saving (#104, #105). Requests are checked here, where they enter the
// API, with the same rules as web/src/shared/types.ts. The contract is on #104.

public record NewFacilityRequest(string? Type, string? FloorId, string? RoomId, double[]? Point, string? Name, string? Details);
public record StateChangeRequest(string? Condition, string? Presence);

public record StateResponse(string Condition, string Presence, DateTime? UpdatedAt);
public record FacilityResponse(Guid Id, string Type, string FloorId, string? RoomId, double[] Point, string Name, string? Details, StateResponse State);
public record StateValues(string Condition, string Presence);
public record FacilityUpdateResponse(string Id, Guid FacilityId, string FacilityName, string Kind, StateValues? Previous, StateValues? Next, string By, DateTime At);

/// <summary>The floors of each building that the app shows. Hidden floors (#77) are not listed, so nothing can be added on them.</summary>
public class ShownFloorsOptions : Dictionary<string, string[]>;

public static class FacilityEndpoints
{
    public const string PassphraseHeader = "X-Team-Passphrase";
    public const string WritePolicy = "writes";
    public const string TeamPolicy = "team";

    static readonly string[] Types = ["water", "microwave", "toilet", "study"];
    static readonly string[] Conditions = ["unknown", "working", "not-working"];
    static readonly string[] Presences = ["unknown", "present", "absent"];

    public static void MapFacilityEndpoints(this WebApplication app)
    {
        app.MapGet("/api/buildings/{buildingId}/facilities", ListFacilities);
        app.MapPost("/api/facilities", AddFacility).RequireRateLimiting(WritePolicy);
        app.MapPatch("/api/facilities/{id:guid}/state", UpdateState).RequireRateLimiting(WritePolicy);
        app.MapGet("/api/updates", RecentUpdates).RequireRateLimiting(TeamPolicy);
        app.MapPost("/api/updates/{id:long}/undo", Undo).RequireRateLimiting(TeamPolicy);
    }

    static async Task<IResult> ListFacilities(string buildingId, OrionDb db, CancellationToken cancel)
    {
        var facilities = await db.Facilities
            .Where(f => f.BuildingId == buildingId && !f.Removed)
            .OrderBy(f => f.FloorId).ThenBy(f => f.Name)
            .ToListAsync(cancel);
        return Results.Ok(facilities.Select(ToResponse));
    }

    static async Task<IResult> AddFacility(NewFacilityRequest request, ShownFloorsOptions shownFloors, OrionDb db, TimeProvider clock, CancellationToken cancel)
    {
        var buildingId = shownFloors.FirstOrDefault(b => b.Value.Contains(request.FloorId)).Key;
        var name = request.Name?.Trim() ?? "";
        var details = string.IsNullOrWhiteSpace(request.Details) ? null : request.Details.Trim();
        var problem =
            !Types.Contains(request.Type) ? "Choose one of the facility types." :
            buildingId is null ? "Choose a floor that the map shows." :
            request.RoomId is not null && !request.RoomId.StartsWith($"{request.FloorId}/", StringComparison.Ordinal) ? "The room is not on the chosen floor." :
            request.Point is not [var lng, var lat] || !double.IsFinite(lng) || !double.IsFinite(lat) || Math.Abs(lng) > 180 || Math.Abs(lat) > 90 ? "The location is not a valid point." :
            name.Length is < 1 or > 60 ? "Give the facility a name of 1 to 60 characters." :
            details?.Length > 200 ? "Keep the details to 200 characters." :
            null;
        if (problem is not null) return Error(StatusCodes.Status400BadRequest, "invalid", problem);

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
            At = Now(clock),
            Before = removed,
            After = facility.Snapshot(),
        });
        await db.SaveChangesAsync(cancel);
        return Results.Json(ToResponse(facility), statusCode: StatusCodes.Status201Created);
    }

    static async Task<IResult> UpdateState(Guid id, StateChangeRequest change, OrionDb db, TimeProvider clock, CancellationToken cancel)
    {
        var problem =
            change.Condition is null && change.Presence is null ? "Change the condition, the presence or both." :
            change.Condition is not null && !Conditions.Contains(change.Condition) ? "Unknown condition." :
            change.Presence is not null && !Presences.Contains(change.Presence) ? "Unknown presence." :
            null;
        if (problem is not null) return Error(StatusCodes.Status400BadRequest, "invalid", problem);

        await using var transaction = await db.Database.BeginTransactionAsync(cancel);
        var facility = await LockFacility(db, id, cancel);
        if (facility is null || facility.Removed) return NotFound();

        var before = facility.Snapshot();
        facility.Condition = change.Condition ?? facility.Condition;
        facility.Presence = change.Presence ?? facility.Presence;
        facility.UpdatedAt = Now(clock);
        db.FacilityEvents.Add(new FacilityEvent
        {
            FacilityId = id,
            Kind = "state",
            Actor = "student",
            At = facility.UpdatedAt.Value,
            Before = before,
            After = facility.Snapshot(),
        });
        await db.SaveChangesAsync(cancel);
        await transaction.CommitAsync(cancel);
        return Results.Ok(ToResponse(facility));
    }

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
        var latest = await db.FacilityEvents.Where(e => e.FacilityId == facility.Id).MaxAsync(e => e.Id, cancel);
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

    static IResult NotFound() => Error(StatusCodes.Status404NotFound, "not-found", "That facility does not exist.");
    static IResult Unauthorized() => Error(StatusCodes.Status401Unauthorized, "unauthorized", "The team passphrase is wrong.");
}

/// <summary>The team's shared passphrase (#78), from the server's secrets only.</summary>
public record TeamOptions(string Passphrase);
