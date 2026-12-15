using Microsoft.EntityFrameworkCore;

namespace Orion.Api.Facilities;

/// <summary>A new place for a facility.</summary>
public record PlaceValues(string FloorId, string? RoomId, double[] Point);
/// <summary>What a correction would change; null means it stays, and empty details clear them.</summary>
public record ProposedValues(int? Quantity, PlaceValues? Place, string? Name, string? Details);
/// <summary>A change waiting for a check, with the facility as everyone sees it now.</summary>
public record WaitingChangeResponse(string Id, string Kind, DateTime At, FacilityResponse Facility, ProposedValues? Proposed);

// The team's check of lasting changes (#306).
public static partial class FacilityEndpoints
{
    /// <summary>The building's changes waiting for a check, the longest waiting first. A removed facility's changes have nothing left to check.</summary>
    static async Task<IResult> WaitingChanges(string? building, HttpRequest http, TeamOptions team, OrionDb db, CancellationToken cancel)
    {
        if (!IsTeam(http, team)) return Unauthorized();
        if (string.IsNullOrEmpty(building)) return Error(StatusCodes.Status400BadRequest, "invalid", "Say which building.");

        var changes = await db.LastingChanges
            .Include(c => c.Facility)
            .Where(c => c.Status == LastingChange.Waiting && c.Facility.BuildingId == building && !c.Facility.Removed && Types.Contains(c.Facility.Type))
            .OrderBy(c => c.Id)
            .ToListAsync(cancel);
        return Results.Ok(changes.Select(c => new WaitingChangeResponse(c.Id.ToString(), c.Kind, c.At, ToResponse(c.Facility),
            c.Kind != "edited" ? null : new ProposedValues(c.Quantity,
                c.FloorId is null ? null : new PlaceValues(c.FloorId, c.RoomId, [c.Lng!.Value, c.Lat!.Value]), c.Name, c.Details))));
    }

    static Task<IResult> ApproveChange(long id, HttpRequest http, TeamOptions team, OrionDb db, TimeProvider clock, CancellationToken cancel) =>
        Decide(id, approve: true, http, team, db, clock, cancel);

    static Task<IResult> RejectChange(long id, HttpRequest http, TeamOptions team, OrionDb db, TimeProvider clock, CancellationToken cancel) =>
        Decide(id, approve: false, http, team, db, clock, cancel);

    /// <summary>
    /// Records the team's decision on a waiting change. It must name the
    /// version of the facility the team saw, so nobody approves a change to a
    /// value they have not seen.
    /// </summary>
    static async Task<IResult> Decide(long id, bool approve, HttpRequest http, TeamOptions team, OrionDb db, TimeProvider clock, CancellationToken cancel)
    {
        if (!IsTeam(http, team)) return Unauthorized();
        if (ReadExpectedVersion(http, out var expected) is { } refused) return refused;
        var facilityId = await db.LastingChanges.Where(c => c.Id == id).Select(c => (Guid?)c.FacilityId).SingleOrDefaultAsync(cancel);
        if (facilityId is null) return Error(StatusCodes.Status404NotFound, "not-found", "That change does not exist.");

        await using var transaction = await db.Database.BeginTransactionAsync(cancel);
        var facility = (await LockFacility(db, facilityId.Value, cancel))!;
        var change = facility.Changes.SingleOrDefault(c => c.Id == id);
        if (change is null) return Error(StatusCodes.Status409Conflict, "conflict", "This change was already checked.");
        if (facility.Removed) return Error(StatusCodes.Status409Conflict, "conflict", "This facility is no longer on the map.");
        if (facility.Version != expected)
            return Error(StatusCodes.Status412PreconditionFailed, "version-conflict", "This facility changed just now. Check what it shows now, then decide again.");

        var now = Now(clock);
        FacilitySnapshot before;
        if (approve)
        {
            before = facility.Snapshot();
            facility.Apply(change, now);
            change.Status = LastingChange.Approved;
        }
        else if (change.Kind == "added")
        {
            var history = await db.FacilityEvents.Where(e => e.FacilityId == facility.Id).ToListAsync(cancel);
            var changes = await db.LastingChanges.Where(c => c.FacilityId == facility.Id).ToListAsync(cancel);
            facility.EraseText(history, changes);
            // Corrections to a facility that should not exist go with it.
            foreach (var waiting in facility.Changes.Where(c => c.Status == LastingChange.Waiting)) waiting.Status = LastingChange.Rejected;
            before = facility.Snapshot();
            facility.Removed = true;
            facility.RemovedAt = now;
        }
        else
        {
            before = facility.Snapshot();
            change.EraseFromHistory(await db.FacilityEvents.Where(e => e.FacilityId == facility.Id).ToListAsync(cancel));
            change.EraseText();
            change.Status = LastingChange.Rejected;
        }
        // Rejecting a correction or a removal leaves the facility as everyone sees it.
        if (approve || change.Kind == "added") facility.Version += 1;
        // A new total clears the report, and a facility that leaves the map has
        // none: either way its confirmations no longer apply (ADR 0002, #296).
        if (before.UpdatedAt is not null && (facility.Removed || facility.UpdatedAt is null))
            await StartNewReport(db, facility, null, null, cancel);
        db.FacilityEvents.Add(new FacilityEvent
        {
            FacilityId = facility.Id,
            Kind = approve ? "approved" : "rejected",
            LastingChange = change,
            Actor = "team",
            At = now,
            Version = facility.Version,
            Before = before,
            After = facility.Snapshot(),
        });
        await db.SaveChangesAsync(cancel);
        await transaction.CommitAsync(cancel);
        return Results.NoContent();
    }
}
