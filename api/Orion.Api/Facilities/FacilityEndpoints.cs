using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Npgsql;

namespace Orion.Api.Facilities;

// Shared saving (#104, #105) and facility management (#261). Requests are
// checked here, where they enter the API, with the same rules as
// web/src/shared/types.ts. The contract is in docs/guides/shared-saving-api.md.

/// <summary>What was found when a facility was added: not checked, all working, or some not working.</summary>
public record InitialStateRequest(string? Condition, int? FaultyCount, int? WorkingCount = null);
/// <summary>A page from before groups sends no quantity or initial state: it adds one facility, not checked.</summary>
public record NewFacilityRequest(string? Type, string? FloorId, string? RoomId, double[]? Point, string? Name, string? Details,
    int? Quantity = null, InitialStateRequest? InitialState = null);
public record StateChangeRequest(string? Condition, string? Presence, int? FaultyCount, int? WorkingCount = null);
/// <summary>
/// A page from before names could be corrected sends no name or details, and
/// keeps them. Details sent as an empty string are cleared.
/// </summary>
public record FacilityEditRequest(int? Quantity, string? FloorId, string? RoomId, double[]? Point, string? Name = null, string? Details = null);
public record LocationChangeRequest(string? FloorId, string? RoomId, double[]? Point);

public record StateResponse(string Condition, string Presence, int? FaultyCount, DateTime? UpdatedAt, int? WorkingCount);
public record FacilityResponse(Guid Id, string Type, string FloorId, string? RoomId, double[] Point, string Name, string? Details,
    int Quantity, int Version, StateResponse State);
public record RemovalResponse(Guid Id, bool Removed, DateTime RemovedAt, int Version);
public record StateValues(string Condition, string Presence, int? FaultyCount, int? WorkingCount);
public record FacilityUpdateResponse(string Id, Guid FacilityId, string FacilityName, string Kind, StateValues? Previous, StateValues? Next, string By, DateTime At);

/// <summary>The floors of each building that the app shows. Hidden floors (#77) are not listed, so nothing can be added on them.</summary>
public class ShownFloorsOptions : Dictionary<string, string[]>;

public static class FacilityEndpoints
{
    public const string PassphraseHeader = "X-Team-Passphrase";
    /// <summary>A random ID the app sends with each save, and again on Retry, so one save makes one event.</summary>
    public const string RequestIdHeader = "Idempotency-Key";
    /// <summary>The facility version a change was made from. A change to a saved facility must send it.</summary>
    public const string VersionHeader = "If-Match";
    public const string WritePolicy = "writes";
    public const string TeamPolicy = "team";
    public const int MaxQuantity = 999;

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

    public static void MapFacilityEndpoints(this WebApplication app)
    {
        app.MapGet("/api/buildings/{buildingId}/facilities", ListFacilities);
        app.MapPost("/api/facilities", AddFacility).RequireRateLimiting(WritePolicy);
        app.MapPatch("/api/facilities/{id:guid}/state", UpdateState).RequireRateLimiting(WritePolicy);
        app.MapPatch("/api/facilities/{id:guid}/location", MoveFacility).RequireRateLimiting(WritePolicy);
        app.MapPatch("/api/facilities/{id:guid}", EditFacility).RequireRateLimiting(WritePolicy);
        app.MapDelete("/api/facilities/{id:guid}", RemoveFacility).RequireRateLimiting(WritePolicy);
        app.MapGet("/api/updates", RecentUpdates).RequireRateLimiting(TeamPolicy);
        app.MapPost("/api/updates/{id:long}/undo", Undo).RequireRateLimiting(TeamPolicy);
    }

    /// <param name="types">The types the page understands, comma-separated, so a page opened before a type existed is never sent one.</param>
    /// <param name="includeGroups">
    /// The page understands groups of more than one facility. A page from
    /// before groups is sent single facilities only, so it never shows eight
    /// microwaves as one.
    /// </param>
    static async Task<IResult> ListFacilities(string buildingId, string? types, bool? includeGroups, bool? includePartial, OrionDb db, CancellationToken cancel)
    {
        // Only current types: a team undo can make an older toilet or study row current again.
        var shown = Types.Intersect(types?.Split(',') ?? TypesForOlderPages).ToArray();
        var groups = includeGroups == true;
        var facilities = await db.Facilities
            .Where(f => f.BuildingId == buildingId && !f.Removed && shown.Contains(f.Type) && (groups || f.Quantity == 1) && (includePartial == true || f.Condition != "partial"))
            .OrderBy(f => f.FloorId).ThenBy(f => f.Name)
            .ToListAsync(cancel);
        return Results.Ok(facilities.Select(ToResponse));
    }

    /// <summary>
    /// Adds a facility, or a group of alike facilities, with what was found
    /// there, in one save: the facility and its added event are saved
    /// together or not at all.
    /// </summary>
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
        var quantity = request.Quantity ?? 1;
        var initial = request.InitialState ?? new InitialStateRequest("unknown", null);
        var problem =
            !Types.Contains(request.Type) ? "Choose one of the facility types." :
            PositionProblem(buildingId is not null, request.FloorId, request.RoomId, request.Point) ??
            (name.Length is < 1 or > 60 ? "Give the facility a name of 1 to 60 characters." :
            details?.Length > 200 ? "Keep the details to 200 characters." :
            quantity is < 1 or > MaxQuantity ? $"The quantity must be a whole number from 1 to {MaxQuantity}." :
            InitialStateProblem(initial, quantity));
        if (problem is not null) return Error(StatusCodes.Status400BadRequest, "invalid", problem);

        var save = requestId is { } key
            ? new SaveRequest(key, Fingerprint(["add", request.Type, request.FloorId, request.RoomId, request.Point![0], request.Point[1], name, details,
                quantity, initial.Condition, initial.FaultyCount, .. (initial.WorkingCount is { } working ? new object?[] { working } : [])]))
            : null;
        if (save is not null && await Repeat(db, save, cancel) is { } answer) return answer;

        var now = Now(clock);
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
            Quantity = quantity,
            // Whoever adds it is there, so it is present. Being there does not
            // say it works: unless they checked, its condition is unknown.
            Condition = initial.Condition!,
            Presence = "present",
            FaultyCount = initial.FaultyCount,
            WorkingCount = initial.Condition == "working" ? quantity : initial.WorkingCount,
            UpdatedAt = initial.Condition == "unknown" ? null : now,
            Version = 1,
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
            At = now,
            Version = facility.Version,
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

    /// <summary>
    /// Records what a student found (#146): all working, some not working, or
    /// none there. The latest report replaces the one before; counts are not
    /// added up.
    /// </summary>
    static async Task<IResult> UpdateState(Guid id, StateChangeRequest change, HttpRequest http, OrionDb db, TimeProvider clock, CancellationToken cancel)
    {
        if (!TryReadRequestId(http, out var requestId)) return InvalidRequestId();
        if (ReadExpectedVersion(http, out var expected) is { } refused) return refused;

        var save = requestId is { } key
            ? new SaveRequest(key, Fingerprint(["state", id, expected, change.Condition, change.Presence, change.FaultyCount, .. (change.WorkingCount is { } working ? new object?[] { working } : [])]))
            : null;

        await using var transaction = await db.Database.BeginTransactionAsync(cancel);
        var facility = await LockFacility(db, id, cancel);
        if (facility is null) return NotFound();
        // The facility's row is locked, so a retry of this save waits here
        // until the first try has committed, and then finds it.
        if (save is not null && await Repeat(db, save, cancel) is { } answer) return answer;
        if (facility.Removed) return NotFound();
        if (facility.Version != expected) return VersionConflict();
        if (StateProblem(change, facility.Quantity) is { } tooMany) return Error(StatusCodes.Status400BadRequest, "invalid", tooMany);

        var before = facility.Snapshot();
        facility.Condition = change.Condition!;
        facility.Presence = change.Presence!;
        facility.FaultyCount = change.FaultyCount;
        facility.WorkingCount = change.Condition == "working" ? facility.Quantity : change.WorkingCount;
        facility.UpdatedAt = Now(clock);
        return await SaveChange(db, transaction, facility, "state", before, facility.UpdatedAt.Value, save, cancel, () => Results.Ok(ToResponse(facility)));
    }

    /// <summary>
    /// Corrects where a facility is recorded, within its building (#261). This
    /// is not a new report, so its state and report time stay as they are.
    /// </summary>
    static async Task<IResult> MoveFacility(Guid id, LocationChangeRequest request, HttpRequest http, ShownFloorsOptions shownFloors, OrionDb db, TimeProvider clock, CancellationToken cancel)
    {
        if (!TryReadRequestId(http, out var requestId)) return InvalidRequestId();
        if (ReadExpectedVersion(http, out var expected) is { } refused) return refused;
        var save = requestId is { } key
            ? new SaveRequest(key, Fingerprint("move", id, expected, request.FloorId, request.RoomId, request.Point))
            : null;

        await using var transaction = await db.Database.BeginTransactionAsync(cancel);
        var facility = await LockFacility(db, id, cancel);
        if (facility is null) return NotFound();
        if (save is not null && await Repeat(db, save, cancel) is { } answer) return answer;
        if (facility.Removed) return NotFound();
        if (facility.Version != expected) return VersionConflict();

        var floorShown = shownFloors.TryGetValue(facility.BuildingId, out var floors) && floors.Contains(request.FloorId);
        if (PositionProblem(floorShown, request.FloorId, request.RoomId, request.Point) is { } problem)
            return Error(StatusCodes.Status400BadRequest, "invalid", problem);

        // Saving the place it already has changes nothing, so nothing is recorded.
        if (facility.FloorId == request.FloorId && facility.RoomId == request.RoomId && facility.Lng == request.Point![0] && facility.Lat == request.Point[1])
            return Results.Ok(ToResponse(facility));

        var before = facility.Snapshot();
        facility.FloorId = request.FloorId!;
        facility.RoomId = request.RoomId;
        facility.Lng = request.Point![0];
        facility.Lat = request.Point[1];
        return await SaveChange(db, transaction, facility, "moved", before, Now(clock), save, cancel, () => Results.Ok(ToResponse(facility)));
    }

    /// <summary>
    /// Corrects the total, location, name (Other only) and details in one
    /// save (#261). A changed total invalidates the current report, not its
    /// history; the other corrections leave the report as it is.
    /// </summary>
    static async Task<IResult> EditFacility(Guid id, FacilityEditRequest request, HttpRequest http, ShownFloorsOptions shownFloors, OrionDb db, TimeProvider clock, CancellationToken cancel)
    {
        if (!TryReadRequestId(http, out var requestId)) return InvalidRequestId();
        if (ReadExpectedVersion(http, out var expected) is { } refused) return refused;
        if (request.Quantity is not { } quantity || quantity is < 1 or > MaxQuantity)
            return Error(StatusCodes.Status400BadRequest, "invalid", $"The quantity must be a whole number from 1 to {MaxQuantity}.");
        var name = request.Name?.Trim();
        var details = request.Details is null ? null : request.Details.Trim();
        if (name?.Length is < 1 or > 60) return Error(StatusCodes.Status400BadRequest, "invalid", "Give the facility a name of 1 to 60 characters.");
        if (details?.Length > 200) return Error(StatusCodes.Status400BadRequest, "invalid", "Keep the details to 200 characters.");
        var save = requestId is { } key
            ? new SaveRequest(key, Fingerprint(["edit", id, expected, quantity, request.FloorId, request.RoomId, request.Point,
                .. (name is not null || details is not null ? new object?[] { name, details } : [])]))
            : null;

        await using var transaction = await db.Database.BeginTransactionAsync(cancel);
        var facility = await LockFacility(db, id, cancel);
        if (facility is null) return NotFound();
        if (save is not null && await Repeat(db, save, cancel) is { } answer) return answer;
        if (facility.Removed) return NotFound();
        if (facility.Version != expected) return VersionConflict();
        var floorShown = shownFloors.TryGetValue(facility.BuildingId, out var floors) && floors.Contains(request.FloorId);
        if (PositionProblem(floorShown, request.FloorId, request.RoomId, request.Point) is { } problem)
            return Error(StatusCodes.Status400BadRequest, "invalid", problem);
        name ??= facility.Name;
        // The other types are named after their type, so only Other has a name to correct.
        if (name != facility.Name && facility.Type != "other")
            return Error(StatusCodes.Status400BadRequest, "invalid", "Only an Other facility's name can be changed.");
        var newDetails = details is null ? facility.Details : details.Length == 0 ? null : details;
        if (facility.Quantity == quantity && facility.FloorId == request.FloorId && facility.RoomId == request.RoomId
            && facility.Lng == request.Point![0] && facility.Lat == request.Point[1] && facility.Name == name && facility.Details == newDetails)
            return Results.Ok(ToResponse(facility));

        var before = facility.Snapshot();
        if (facility.Quantity != quantity)
        {
            facility.Quantity = quantity;
            facility.Condition = "unknown";
            facility.Presence = "unknown";
            facility.FaultyCount = null;
            facility.WorkingCount = null;
            facility.UpdatedAt = null;
        }
        facility.FloorId = request.FloorId!;
        facility.RoomId = request.RoomId;
        facility.Lng = request.Point![0];
        facility.Lat = request.Point[1];
        facility.Name = name;
        facility.Details = newDetails;
        return await SaveChange(db, transaction, facility, "edited", before, Now(clock), save, cancel, () => Results.Ok(ToResponse(facility)));
    }

    /// <summary>
    /// Takes a whole group off the map for everyone, such as one added by
    /// mistake. It is kept with its history, so the team can undo the removal
    /// (#148). A facility only missing today is reported as not there instead.
    /// </summary>
    static async Task<IResult> RemoveFacility(Guid id, HttpRequest http, OrionDb db, TimeProvider clock, CancellationToken cancel)
    {
        if (!TryReadRequestId(http, out var requestId)) return InvalidRequestId();
        if (ReadExpectedVersion(http, out var expected) is { } refused) return refused;
        var save = requestId is { } key ? new SaveRequest(key, Fingerprint("remove", id, expected)) : null;

        await using var transaction = await db.Database.BeginTransactionAsync(cancel);
        var facility = await LockFacility(db, id, cancel);
        if (facility is null) return NotFound();
        // A retry of a removal that was saved finds the facility removed, and is answered as the first try was.
        if (save is not null && await Repeat(db, save, cancel) is { } answer) return answer;
        if (facility.Removed) return NotFound();
        if (facility.Version != expected) return VersionConflict();

        var before = facility.Snapshot();
        var now = Now(clock);
        facility.Removed = true;
        facility.RemovedAt = now;
        return await SaveChange(db, transaction, facility, "removed", before, now, save, cancel, () => Results.Ok(Receipt(facility)));
    }

    /// <summary>Records a change a student made to a locked facility, raises its version, and commits it.</summary>
    static async Task<IResult> SaveChange(OrionDb db, IDbContextTransaction transaction, Facility facility, string kind,
        FacilitySnapshot before, DateTime at, SaveRequest? save, CancellationToken cancel, Func<IResult> answer)
    {
        facility.Version += 1;
        db.FacilityEvents.Add(new FacilityEvent
        {
            FacilityId = facility.Id,
            Kind = kind,
            Actor = "student",
            RequestId = save?.Id,
            RequestFingerprint = save?.Fingerprint,
            At = at,
            Version = facility.Version,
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

    /// <summary>Why a new facility's initial state is not one of not checked, all working, or 1 to its quantity not working.</summary>
    static string? InitialStateProblem(InitialStateRequest initial, int quantity) => (initial.Condition, initial.FaultyCount, initial.WorkingCount) switch
    {
        ("unknown", null, null) or ("working", 0, null) => null,
        ("partial", { } faulty, { } working) when working >= 1 && working < quantity && faulty >= 0 && faulty <= quantity - working => null,
        ("not-working", { } faulty, null) when faulty >= 1 && faulty <= quantity => null,
        ("not-working", { } faulty, null) when faulty > quantity => "More cannot be not working than the quantity.",
        _ => "Choose not checked, all working, partly available with checked counts, or not working. Counts must fit the total.",
    };

    /// <summary>A partial report records checked working units; unchecked units never become working by subtraction.</summary>
    static string? StateProblem(StateChangeRequest change, int quantity) =>
        change.Presence == "present" ? InitialStateProblem(new InitialStateRequest(change.Condition, change.FaultyCount, change.WorkingCount), quantity)
            ?? (change.Condition == "unknown" ? "Choose what you checked, or cancel without changing the report." : null)
        : change is { Condition: "unknown", Presence: "absent", FaultyCount: null, WorkingCount: null } ? null
        : "Report working, partly available, not working, or not there, with counts that fit the total.";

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
        var now = Now(clock);
        facility.Restore(target.Before, now);
        // An undo is a change too: the version goes on up, never back.
        facility.Version += 1;
        db.FacilityEvents.Add(new FacilityEvent
        {
            FacilityId = facility.Id,
            Kind = "undo",
            Actor = "team",
            UndoesEventId = target.Id,
            At = now,
            Version = facility.Version,
            Before = before,
            After = facility.Snapshot(),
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
        f.Id, f.Type, f.FloorId, f.RoomId, [f.Lng, f.Lat], f.Name, f.Details, f.Quantity, f.Version,
        new StateResponse(f.Condition, f.Presence, f.FaultyCount, f.UpdatedAt, f.WorkingCount));

    static RemovalResponse Receipt(Facility f) => new(f.Id, true, f.RemovedAt!.Value, f.Version);

    static StateValues? Values(FacilitySnapshot snapshot) =>
        snapshot.Removed ? null : new StateValues(snapshot.Condition, snapshot.Presence, snapshot.FaultyCount, snapshot.WorkingCount);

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

    /// <summary>
    /// Reads the version a change was made from, sent as If-Match: "3". A page
    /// from before versions sends none, and is asked to reload rather than
    /// overwrite a change it has not seen.
    /// </summary>
    static IResult? ReadExpectedVersion(HttpRequest http, out int version)
    {
        version = 0;
        if (!http.Headers.TryGetValue(VersionHeader, out var value))
            return Error(StatusCodes.Status428PreconditionRequired, "precondition-required", "This page is out of date. Reload the page and try again.");
        return int.TryParse(value.ToString().Trim().Trim('"'), out version) && version >= 1
            ? null
            : Error(StatusCodes.Status400BadRequest, "invalid", $"{VersionHeader} must be the facility's version, such as \"3\".");
    }

    /// <summary>A save's request ID, and what it asked for: the operation, its target and its values.</summary>
    record SaveRequest(Guid Id, string Fingerprint);

    static string Fingerprint(params object?[] parts) =>
        Convert.ToHexString(SHA256.HashData(JsonSerializer.SerializeToUtf8Bytes(parts)));

    /// <summary>
    /// What to answer when this request ID was already saved: the first
    /// save's answer, rebuilt from its event, if this request asks for exactly
    /// the same thing, or a conflict if it asks for anything else. Null when
    /// the ID is new. This comes before any check of removal or version, as
    /// the first save has changed both.
    /// </summary>
    static async Task<IResult?> Repeat(OrionDb db, SaveRequest save, CancellationToken cancel)
    {
        var earlier = await db.FacilityEvents.Include(e => e.Facility).SingleOrDefaultAsync(e => e.RequestId == save.Id, cancel);
        if (earlier is null) return null;
        if (earlier.RequestFingerprint != save.Fingerprint) return RequestIdUsedElsewhere();
        var then = earlier.Facility.AsAfter(earlier);
        return earlier.Kind switch
        {
            "added" => Created(then),
            "removed" => Results.Ok(Receipt(then)),
            _ => Results.Ok(ToResponse(then)),
        };
    }

    static bool IsRequestIdTaken(DbUpdateException error) =>
        error.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation, ConstraintName: "IX_FacilityEvents_RequestId" };

    static IResult Created(Facility facility) => Results.Json(ToResponse(facility), statusCode: StatusCodes.Status201Created);
    static IResult InvalidRequestId() => Error(StatusCodes.Status400BadRequest, "invalid", $"{RequestIdHeader} must be a UUID.");
    static IResult RequestIdUsedElsewhere() => Error(StatusCodes.Status409Conflict, "conflict", "This request ID was already used for a different save.");
    static IResult VersionConflict() => Error(StatusCodes.Status412PreconditionFailed, "version-conflict",
        "Someone else changed this facility just now. Check what it shows now, then save again.");

    static IResult NotFound() => Error(StatusCodes.Status404NotFound, "not-found", "That facility does not exist.");
    static IResult Unauthorized() => Error(StatusCodes.Status401Unauthorized, "unauthorized", "The team passphrase is wrong.");
}

/// <summary>The team's shared passphrase (#78), from the server's secrets only.</summary>
public record TeamOptions(string Passphrase);
