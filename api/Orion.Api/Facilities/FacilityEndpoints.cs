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
/// <param name="Id">
/// The new facility's ID, chosen by the app (#296), so the adding phone can
/// make its key for what it found before the answer comes. Optional: without
/// it the server chooses one.
/// </param>
public record NewFacilityRequest(string? Type, string? FloorId, string? RoomId, double[]? Point, string? Name, string? Details,
    int? Quantity = null, InitialStateRequest? InitialState = null, Guid? Id = null);
public record StateChangeRequest(string? Condition, string? Presence, int? FaultyCount, int? WorkingCount = null);
/// <summary>
/// A page from before names could be corrected sends no name or details, and
/// keeps them. Details sent as an empty string are cleared.
/// </summary>
public record FacilityEditRequest(int? Quantity, string? FloorId, string? RoomId, double[]? Point, string? Name = null, string? Details = null);

/// <summary>Asks to confirm the shown report (#296). The browser key is an HMAC of "{facility id}:{report version}".</summary>
public record ConfirmRequest(int? ReportVersion, string? BrowserKey);
/// <summary>How one report helped (#298): totals only, with no word of who made it or who counted it.</summary>
public record ReportCountResponse(Guid FacilityId, int ReportVersion, int Seen, int Confirmations, int Thanks);

/// <param name="ReportVersion">The version at which the shown report was made; a confirmation names it. Null until someone reports.</param>
/// <param name="Confirmations">How many other phones confirmed the shown report.</param>
/// <param name="Uncertain">Not working, or not there, with too few confirmations yet to be trusted (#296).</param>
/// <param name="Seen">How many phones opened the card while the shown report was shown (#297).</param>
/// <param name="Thanks">How many thanks the shown report got (#297).</param>
public record StateResponse(string Condition, string Presence, int? FaultyCount, DateTime? UpdatedAt, int? WorkingCount,
    int? ReportVersion = null, int Confirmations = 0, bool Uncertain = false, int Seen = 0, int Thanks = 0);
public record FacilityResponse(Guid Id, string Type, string FloorId, string? RoomId, double[] Point, string Name, string? Details,
    int Quantity, int Version, StateResponse State, bool Unconfirmed, int WaitingChanges);
public record StateValues(string Condition, string Presence, int? FaultyCount, int? WorkingCount);
public record FacilityUpdateResponse(string Id, Guid FacilityId, string FacilityName, string Kind, StateValues? Previous, StateValues? Next, string By, DateTime At,
    string? Change);

/// <summary>The floors of each building that the app shows. Hidden floors (#77) are not listed, so nothing can be added on them.</summary>
public class ShownFloorsOptions : Dictionary<string, string[]>;

public static partial class FacilityEndpoints
{
    public const string PassphraseHeader = "X-Team-Passphrase";
    /// <summary>A random ID the app sends with each save, and again on Retry, so one save makes one event.</summary>
    public const string RequestIdHeader = "Idempotency-Key";
    /// <summary>The facility version a change was made from. A change to a saved facility must send it.</summary>
    public const string VersionHeader = "If-Match";
    public const string WritePolicy = "writes";
    public const string TeamPolicy = "team";
    /// <summary>Seen and thanks (#297): a limit of their own, so opening cards never uses up the writes.</summary>
    public const string CountsPolicy = "counts";
    public const int MaxQuantity = 999;
    /// <summary>
    /// The reporting phone's key for the report it is making (#296), so it
    /// cannot confirm that report later. Optional: an older page sends none.
    /// </summary>
    public const string ReportKeyHeader = "X-Report-Key";
    /// <summary>Other phones that must confirm a Not working report before it is trusted (#296). The reporter does not count.</summary>
    public const int NotWorkingConfirmationsNeeded = 2;
    /// <summary>Other phones that must confirm a Not there report before it is trusted (#296). The reporter does not count.</summary>
    public const int AbsentConfirmationsNeeded = 3;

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
        app.MapGet("/api/buildings/{buildingId}/report-counts", ListReportCounts);
        app.MapPost("/api/facilities", AddFacility).RequireRateLimiting(WritePolicy);
        app.MapPatch("/api/facilities/{id:guid}/state", UpdateState).RequireRateLimiting(WritePolicy);
        app.MapPost("/api/facilities/{id:guid}/confirmations", Confirm).RequireRateLimiting(WritePolicy);
        app.MapPost("/api/facilities/{id:guid}/reports/{reportVersion:int}/seen", Seen).RequireRateLimiting(CountsPolicy);
        app.MapPost("/api/facilities/{id:guid}/reports/{reportVersion:int}/thanks", Thank).RequireRateLimiting(CountsPolicy);
        app.MapPatch("/api/facilities/{id:guid}", EditFacility).RequireRateLimiting(WritePolicy);
        app.MapDelete("/api/facilities/{id:guid}", RemoveFacility).RequireRateLimiting(WritePolicy);
        app.MapGet("/api/updates", RecentUpdates).RequireRateLimiting(TeamPolicy);
        app.MapPost("/api/updates/{id:long}/undo", Undo).RequireRateLimiting(TeamPolicy);
        app.MapGet("/api/waiting-changes", WaitingChanges).RequireRateLimiting(TeamPolicy);
        app.MapPost("/api/waiting-changes/{id:long}/approve", ApproveChange).RequireRateLimiting(TeamPolicy);
        app.MapPost("/api/waiting-changes/{id:long}/reject", RejectChange).RequireRateLimiting(TeamPolicy);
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
            .Include(f => f.Changes.Where(c => c.Status == LastingChange.Waiting))
            .Where(f => f.BuildingId == buildingId && !f.Removed && shown.Contains(f.Type) && (groups || f.Quantity == 1) && (includePartial == true || f.Condition != "partial"))
            .OrderBy(f => f.FloorId).ThenBy(f => f.Name)
            .ToListAsync(cancel);
        return Results.Ok(facilities.Select(ToResponse));
    }

    /// <summary>
    /// "My updates" (#298): the totals of every report in a building that was
    /// seen, confirmed or thanked, current or replaced. The browser asks for a
    /// whole building and picks out the reports it made, so the request never
    /// says which reports are whose (ADR 0002). A report nobody counted has no
    /// row, and reads as zero.
    /// </summary>
    static async Task<IResult> ListReportCounts(string buildingId, OrionDb db, CancellationToken cancel)
    {
        var counts = await db.ReportCounts
            .Where(c => db.Facilities.Any(f => f.Id == c.FacilityId && f.BuildingId == buildingId && !f.Removed))
            .OrderBy(c => c.FacilityId).ThenBy(c => c.ReportVersion)
            .Select(c => new ReportCountResponse(c.FacilityId, c.ReportVersion, c.Seen, c.Confirmations, c.Thanks))
            .ToListAsync(cancel);
        return Results.Ok(counts);
    }

    /// <summary>
    /// Adds a facility, or a group of alike facilities, with what was found
    /// there, in one save: the facility and its added event are saved
    /// together or not at all. Everyone sees it at once, as Unconfirmed until
    /// the team approves it (#305).
    /// </summary>
    static async Task<IResult> AddFacility(NewFacilityRequest request, HttpRequest http, ShownFloorsOptions shownFloors, OrionDb db, TimeProvider clock, CancellationToken cancel)
    {
        if (!TryReadRequestId(http, out var requestId)) return InvalidRequestId();
        if (!TryReadReportKey(http, out var reportKey)) return InvalidReportKey();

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
        // The adding phone's key is for "{id}:1", so it needs the ID the app chose.
        if (reportKey is not null && request.Id is null)
            return Error(StatusCodes.Status400BadRequest, "invalid", "Send the new facility's ID with the reporting phone's key.");

        var save = requestId is { } key
            ? new SaveRequest(key, Fingerprint(["add", request.Id, request.Type, request.FloorId, request.RoomId, request.Point![0], request.Point[1], name, details,
                quantity, initial.Condition, initial.FaultyCount, .. (initial.WorkingCount is { } working ? new object?[] { working } : [])]))
            : null;
        if (save is not null && await Repeat(db, save, cancel) is { } answer) return answer;
        if (request.Id is { } chosen && await db.Facilities.AnyAsync(f => f.Id == chosen, cancel))
            return Error(StatusCodes.Status409Conflict, "conflict", "That facility ID is already used.");

        var now = Now(clock);
        var facility = new Facility
        {
            Id = request.Id ?? Guid.NewGuid(),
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
            // What the adder found is a report others can confirm.
            ReportVersion = initial.Condition == "unknown" ? null : 1,
            Changes = [new LastingChange { Kind = "added", At = now }],
        };
        var removed = new FacilitySnapshot("unknown", "unknown", null, Removed: true);
        db.Facilities.Add(facility);
        if (facility.ReportVersion is { } reported && reportKey is not null)
            db.Confirmations.Add(new Confirmation { FacilityId = facility.Id, ReportVersion = reported, BrowserKey = reportKey, IsReporter = true });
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
        if (!TryReadReportKey(http, out var reportKey)) return InvalidReportKey();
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
        // A new report: the confirmations of the one before no longer apply (ADR 0002).
        // SaveChange moves the version on by one, to the version of this report.
        await StartNewReport(db, facility, facility.Version + 1, reportKey, cancel);
        return await SaveChange(db, transaction, facility, "state", before, facility.UpdatedAt.Value, save, cancel, () => Results.Ok(ToResponse(facility)));
    }

    /// <summary>
    /// Asks for a correction of the total, location, name (Other only) and
    /// details (#261). It waits for the team's check, and the facility stays
    /// as it is until then (#305).
    /// </summary>
    static async Task<IResult> EditFacility(Guid id, FacilityEditRequest request, bool? waits, HttpRequest http, ShownFloorsOptions shownFloors, OrionDb db, TimeProvider clock, CancellationToken cancel)
    {
        if (!TryReadRequestId(http, out var requestId)) return InvalidRequestId();
        if (waits != true) return OutOfDatePage();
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
        var moved = facility.FloorId != request.FloorId || facility.RoomId != request.RoomId
            || facility.Lng != request.Point![0] || facility.Lat != request.Point[1];
        var change = new LastingChange
        {
            Kind = "edited",
            Quantity = quantity == facility.Quantity ? null : quantity,
            FloorId = moved ? request.FloorId : null,
            RoomId = moved ? request.RoomId : null,
            Lng = moved ? request.Point![0] : null,
            Lat = moved ? request.Point![1] : null,
            Name = name == facility.Name ? null : name,
            Details = details is null || details == (facility.Details ?? "") ? null : details,
        };
        if (change.IsEmpty) return Results.Ok(ToResponse(facility));
        return await SaveWaiting(db, transaction, facility, change, Now(clock), save, cancel);
    }

    /// <summary>
    /// Asks for a whole group to be taken off the map, such as one added by
    /// mistake. It stays listed until the team approves (#305). A facility only
    /// missing today is reported as not there instead.
    /// </summary>
    static async Task<IResult> RemoveFacility(Guid id, bool? waits, HttpRequest http, OrionDb db, TimeProvider clock, CancellationToken cancel)
    {
        if (!TryReadRequestId(http, out var requestId)) return InvalidRequestId();
        if (waits != true) return OutOfDatePage();
        if (ReadExpectedVersion(http, out var expected) is { } refused) return refused;
        var save = requestId is { } key ? new SaveRequest(key, Fingerprint("remove", id, expected)) : null;

        await using var transaction = await db.Database.BeginTransactionAsync(cancel);
        var facility = await LockFacility(db, id, cancel);
        if (facility is null) return NotFound();
        if (save is not null && await Repeat(db, save, cancel) is { } answer) return answer;
        if (facility.Removed) return NotFound();
        if (facility.Version != expected) return VersionConflict();

        // Asking twice for one removal gives the team one to check. The second
        // request is kept, so a retry of it after the team's decision does not
        // ask again.
        var asked = facility.Changes.Any(c => c.Kind == "removed");
        if (asked && save is null) return Accepted(facility);
        var removal = new LastingChange { Kind = "removed", Status = asked ? LastingChange.Duplicate : LastingChange.Waiting };
        return await SaveWaiting(db, transaction, facility, removal, Now(clock), save, cancel);
    }

    /// <summary>Keeps a correction or removal of a locked facility for the team to check. What everyone sees, and its version, stay as they are.</summary>
    static async Task<IResult> SaveWaiting(OrionDb db, IDbContextTransaction transaction, Facility facility, LastingChange change, DateTime at,
        SaveRequest? save, CancellationToken cancel)
    {
        change.At = at;
        change.RequestId = save?.Id;
        change.RequestFingerprint = save?.Fingerprint;
        facility.Changes.Add(change);
        return await Commit(db, transaction, save, cancel, () => Accepted(facility));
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
        return await Commit(db, transaction, save, cancel, answer);
    }

    static async Task<IResult> Commit(OrionDb db, IDbContextTransaction transaction, SaveRequest? save, CancellationToken cancel, Func<IResult> answer)
    {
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
            .Select(e => new { e.Id, e.FacilityId, e.Facility.Name, e.Kind, e.Actor, e.At, e.Before, e.After, Change = e.LastingChange!.Kind })
            .ToListAsync(cancel);
        return Results.Ok(events.Select(e => new FacilityUpdateResponse(
            e.Id.ToString(), e.FacilityId, e.Name, e.Kind, Values(e.Before), Values(e.After), e.Actor, e.At, e.Change)));
    }

    static async Task<IResult> Undo(long id, HttpRequest http, TeamOptions team, OrionDb db, TimeProvider clock, CancellationToken cancel)
    {
        if (!IsTeam(http, team)) return Unauthorized();
        var facilityId = await db.FacilityEvents.Where(e => e.Id == id).Select(e => (Guid?)e.FacilityId).SingleOrDefaultAsync(cancel);
        if (facilityId is null) return Error(StatusCodes.Status404NotFound, "not-found", "That update does not exist.");

        await using var transaction = await db.Database.BeginTransactionAsync(cancel);
        var facility = (await LockFacility(db, facilityId.Value, cancel))!;
        // Read once the facility is locked: rejecting an addition deletes the text of its updates.
        var target = await db.FacilityEvents.Include(e => e.LastingChange).SingleAsync(e => e.Id == id, cancel);
        var before = facility.Snapshot();
        var now = Now(clock);
        if (target is { Kind: "rejected", LastingChange: { Kind: not "added" } rejected })
        {
            // The facility did not change, so newer updates do not matter and its version stays.
            if (await db.FacilityEvents.AnyAsync(e => e.UndoesEventId == target.Id, cancel))
                return Error(StatusCodes.Status409Conflict, "conflict", "This update was already undone.");
            if (rejected.IsEmpty)
                return Error(StatusCodes.Status409Conflict, "conflict", "Its text was deleted when it was rejected, so it cannot be brought back.");
        }
        else
        {
            // Undo works back through the updates still in effect: undos, and the
            // updates they undid, are skipped. So after undoing a state change the
            // team can undo the addition before it, and an undo is never undone.
            var latest = await db.FacilityEvents
                .Where(e => e.FacilityId == facility.Id && e.Kind != "undo" && !db.FacilityEvents.Any(u => u.UndoesEventId == e.Id)
                    && !(e.Kind == "rejected" && e.LastingChange!.Kind != "added"))
                .MaxAsync(e => (long?)e.Id, cancel);
            if (latest != target.Id)
                return Error(StatusCodes.Status409Conflict, "conflict", "This facility has a newer update. Undo that one first.");
            facility.Restore(target.Before, now);
            // An undo is a change too: the version goes on up, never back.
            facility.Version += 1;
            // A report shown again starts with no confirmations: they were deleted when it was replaced,
            // or when the facility left the map.
            if ((before.Condition, before.Presence, before.UpdatedAt, before.Removed) != (facility.Condition, facility.Presence, facility.UpdatedAt, facility.Removed))
                await StartNewReport(db, facility, facility.UpdatedAt is null ? null : facility.Version, null, cancel);
        }
        // Undoing a decision puts the change back in the list to check.
        if (target.LastingChange is { IsEmpty: false } change) change.Status = LastingChange.Waiting;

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

    /// <summary>
    /// "Still right?" (#296): a phone agrees with the facility's shown report.
    /// One phone counts once, and the phone that made the report is not
    /// counted. Sending the same confirmation again changes nothing, so a
    /// Retry is safe. The facility's version stays: nothing about it changed.
    /// </summary>
    static async Task<IResult> Confirm(Guid id, ConfirmRequest request, OrionDb db, CancellationToken cancel)
    {
        if (request.ReportVersion is not { } reportVersion)
            return Error(StatusCodes.Status400BadRequest, "invalid", "Say which report you are confirming.");
        if (!IsBrowserKey(request.BrowserKey)) return InvalidReportKey();
        var key = request.BrowserKey!.ToLowerInvariant();

        await using var transaction = await db.Database.BeginTransactionAsync(cancel);
        var facility = await LockFacility(db, id, cancel);
        if (facility is null || facility.Removed) return NotFound();
        // An approved new total clears the report (#305), so then there is nothing to confirm either.
        if (facility.ReportVersion is null || facility.UpdatedAt is null)
            return Error(StatusCodes.Status409Conflict, "conflict", "Nobody has reported this facility yet, so there is nothing to confirm.");
        // Someone reported since: the app loads the list again and the student checks the new report.
        if (facility.ReportVersion != reportVersion) return VersionConflict();

        var earlier = await db.Confirmations.SingleOrDefaultAsync(
            c => c.FacilityId == id && c.ReportVersion == reportVersion && c.BrowserKey == key, cancel);
        if (earlier is { IsReporter: true })
            return Error(StatusCodes.Status409Conflict, "own-report", "You made this report, so you cannot confirm it.");
        if (earlier is null)
        {
            db.Confirmations.Add(new Confirmation { FacilityId = id, ReportVersion = reportVersion, BrowserKey = key });
            facility.Confirmations += 1;
            (await CountsFor(db, id, reportVersion, cancel)).Confirmations += 1;
            await db.SaveChangesAsync(cancel);
        }
        await transaction.CommitAsync(cancel);
        return Results.Ok(ToResponse(facility));
    }

    /// <summary>
    /// A phone opened the card of the shown report (#297). The app sends it at
    /// most once per phone for each report; the server keeps only the total.
    /// Answers 204, or 404, or 412 when the card shows an older report: the
    /// app ignores a failure, so a count never blocks the card.
    /// </summary>
    static Task<IResult> Seen(Guid id, int reportVersion, OrionDb db, CancellationToken cancel) => Count(id, reportVersion, thanks: false, db, cancel);

    /// <summary>"Say thanks" for the shown report (#297). Same rules and answers as Seen.</summary>
    static Task<IResult> Thank(Guid id, int reportVersion, OrionDb db, CancellationToken cancel) => Count(id, reportVersion, thanks: true, db, cancel);

    static async Task<IResult> Count(Guid id, int reportVersion, bool thanks, OrionDb db, CancellationToken cancel)
    {
        await using var transaction = await db.Database.BeginTransactionAsync(cancel);
        var facility = await LockFacility(db, id, cancel);
        if (facility is null || facility.Removed) return NotFound();
        // Only the shown report can be seen or thanked; a card showing an older one gets 412.
        if (facility.ReportVersion != reportVersion || facility.UpdatedAt is null) return VersionConflict();

        var counts = await CountsFor(db, id, reportVersion, cancel);
        if (thanks)
        {
            facility.Thanks += 1;
            counts.Thanks += 1;
        }
        else
        {
            facility.Seen += 1;
            counts.Seen += 1;
        }
        await db.SaveChangesAsync(cancel);
        await transaction.CommitAsync(cancel);
        return Results.NoContent();
    }

    /// <summary>The totals of one report, added the first time something counts for it. Call with the facility locked.</summary>
    static async Task<ReportCount> CountsFor(OrionDb db, Guid facilityId, int reportVersion, CancellationToken cancel)
    {
        var counts = await db.ReportCounts.FindAsync([facilityId, reportVersion], cancel);
        if (counts is null)
        {
            counts = new ReportCount { FacilityId = facilityId, ReportVersion = reportVersion };
            db.ReportCounts.Add(counts);
        }
        return counts;
    }

    /// <summary>
    /// Makes the facility's shown report a new one: its confirmations start
    /// again at 0, the rows of earlier reports are deleted (ADR 0002), and the
    /// reporting phone's key, if sent, is kept so it cannot confirm its own report.
    /// </summary>
    static async Task StartNewReport(OrionDb db, Facility facility, int? reportVersion, string? reportKey, CancellationToken cancel)
    {
        await db.Confirmations.Where(c => c.FacilityId == facility.Id).ExecuteDeleteAsync(cancel);
        facility.ReportVersion = reportVersion;
        facility.Confirmations = 0;
        facility.Seen = 0;
        facility.Thanks = 0;
        if (reportVersion is { } version && reportKey is not null)
            db.Confirmations.Add(new Confirmation { FacilityId = facility.Id, ReportVersion = version, BrowserKey = reportKey, IsReporter = true });
    }

    /// <summary>Not working, or not there, until enough other phones confirm it (#296). Other reports are trusted at once.</summary>
    static bool IsUncertain(Facility f) =>
        f.Presence == "absent" ? f.Confirmations < AbsentConfirmationsNeeded :
        f.Condition == "not-working" && f.Confirmations < NotWorkingConfirmationsNeeded;

    /// <summary>A browser key is 64 hex characters: an HMAC-SHA-256.</summary>
    static bool IsBrowserKey(string? key) => key is { Length: 64 } && key.All(Uri.IsHexDigit);

    /// <summary>Reads the optional reporting phone's key. False when one was sent but is not a browser key.</summary>
    static bool TryReadReportKey(HttpRequest http, out string? reportKey)
    {
        reportKey = null;
        if (!http.Headers.TryGetValue(ReportKeyHeader, out var value)) return true;
        if (!IsBrowserKey(value.ToString())) return false;
        reportKey = value.ToString().ToLowerInvariant();
        return true;
    }

    static IResult InvalidReportKey() => Error(StatusCodes.Status400BadRequest, "invalid", "The confirmation key is not valid.");

    /// <summary>The server's time, cut to whole microseconds as PostgreSQL keeps it, so a time restored by undo equals the one first sent.</summary>
    static DateTime Now(TimeProvider clock)
    {
        var now = clock.GetUtcNow().UtcDateTime;
        return now.AddTicks(-(now.Ticks % 10));
    }

    /// <summary>Reads the facility and holds its row until the transaction ends, so two changes to one facility never interleave.</summary>
    static async Task<Facility?> LockFacility(OrionDb db, Guid id, CancellationToken cancel)
    {
        var facility = await db.Facilities.FromSql($"""SELECT * FROM "Facilities" WHERE "Id" = {id} FOR UPDATE""").SingleOrDefaultAsync(cancel);
        // Read after the lock, so a change another request just saved or checked is seen.
        if (facility is not null)
            await db.Entry(facility).Collection(f => f.Changes).Query().Where(c => c.Status == LastingChange.Waiting).LoadAsync(cancel);
        return facility;
    }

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
        new StateResponse(f.Condition, f.Presence, f.FaultyCount, f.UpdatedAt, f.WorkingCount, f.UpdatedAt is null ? null : f.ReportVersion, f.Confirmations, IsUncertain(f), f.Seen, f.Thanks),
        f.Changes.Any(c => c is { Kind: "added", Status: LastingChange.Waiting }),
        f.Changes.Count(c => c is { Kind: not "added", Status: LastingChange.Waiting }));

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
            return OutOfDatePage();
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
        var asked = await db.LastingChanges
            .Include(c => c.Facility.Changes.Where(w => w.Status == LastingChange.Waiting))
            .SingleOrDefaultAsync(c => c.RequestId == save.Id, cancel);
        // Asking for a correction or removal changed nothing, so the facility as it is now is the answer.
        if (asked is not null) return asked.RequestFingerprint == save.Fingerprint ? Accepted(asked.Facility) : RequestIdUsedElsewhere();

        var earlier = await db.FacilityEvents
            .Include(e => e.Facility.Changes.Where(c => c.Status == LastingChange.Waiting))
            .SingleOrDefaultAsync(e => e.RequestId == save.Id, cancel);
        if (earlier is null) return null;
        if (earlier.RequestFingerprint != save.Fingerprint) return RequestIdUsedElsewhere();
        var then = earlier.Facility.AsAfter(earlier);
        return earlier.Kind == "added" ? Created(then) : Results.Ok(ToResponse(then));
    }

    static bool IsRequestIdTaken(DbUpdateException error) =>
        error.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation, ConstraintName: "IX_FacilityEvents_RequestId" or "IX_LastingChanges_RequestId" };

    static IResult Created(Facility facility) => Results.Json(ToResponse(facility), statusCode: StatusCodes.Status201Created);
    /// <summary>Kept for the team's check; the facility itself has not changed.</summary>
    static IResult Accepted(Facility facility) => Results.Json(ToResponse(facility), statusCode: StatusCodes.Status202Accepted);
    static IResult InvalidRequestId() => Error(StatusCodes.Status400BadRequest, "invalid", $"{RequestIdHeader} must be a UUID.");
    static IResult RequestIdUsedElsewhere() => Error(StatusCodes.Status409Conflict, "conflict", "This request ID was already used for a different save.");
    static IResult VersionConflict() => Error(StatusCodes.Status412PreconditionFailed, "version-conflict",
        "Someone else changed this facility just now. Check what it shows now, then save again.");

    /// <summary>
    /// A page from before changes waited for a check does not send waits=true.
    /// It would tell the student that their change was made.
    /// </summary>
    static IResult OutOfDatePage() =>
        Error(StatusCodes.Status428PreconditionRequired, "precondition-required", "This page is out of date. Reload the page and try again.");

    static IResult NotFound() => Error(StatusCodes.Status404NotFound, "not-found", "That facility does not exist.");
    static IResult Unauthorized() => Error(StatusCodes.Status401Unauthorized, "unauthorized", "The team passphrase is wrong.");
}

/// <summary>The team's shared passphrase (#78), from the server's secrets only.</summary>
public record TeamOptions(string Passphrase);
