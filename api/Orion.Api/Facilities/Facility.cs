namespace Orion.Api.Facilities;

/// <summary>
/// A facility Orion keeps: a seed (#133) or one added on the map (#150). Its
/// current state is a copy of the latest event's result, so reads need no
/// history (ADR 0002).
/// </summary>
public class Facility
{
    public Guid Id { get; set; }
    public required string BuildingId { get; set; }
    public required string FloorId { get; set; }
    public string? RoomId { get; set; }
    public required string Type { get; set; }
    public required string Name { get; set; }
    public string? Details { get; set; }
    public double Lng { get; set; }
    public double Lat { get; set; }
    public required string Condition { get; set; }
    public required string Presence { get; set; }
    /// <summary>When the shown state was reported; null until someone reports it.</summary>
    public DateTime? UpdatedAt { get; set; }
    /// <summary>An undone addition. Removed facilities are not listed.</summary>
    public bool Removed { get; set; }

    public FacilitySnapshot Snapshot() => new(Condition, Presence, UpdatedAt, Removed);

    public void Restore(FacilitySnapshot snapshot)
    {
        Condition = snapshot.Condition;
        Presence = snapshot.Presence;
        UpdatedAt = snapshot.UpdatedAt;
        Removed = snapshot.Removed;
    }
}

/// <summary>What an event changed. Before an addition the facility counts as removed.</summary>
public record FacilitySnapshot(string Condition, string Presence, DateTime? UpdatedAt, bool Removed);

/// <summary>
/// One change to a facility. Rows are only ever added. An undo restores the
/// Before of the event it undoes, so undoing an addition removes the facility
/// and undoing an undo brings the change back.
/// </summary>
public class FacilityEvent
{
    public long Id { get; set; }
    public Guid FacilityId { get; set; }
    public Facility Facility { get; set; } = null!;
    /// <summary>added, state or undo.</summary>
    public required string Kind { get; set; }
    /// <summary>student or team. Nothing else about who made it is stored.</summary>
    public required string Actor { get; set; }
    public long? UndoesEventId { get; set; }
    /// <summary>
    /// The ID the app sends with a save and sends again on Retry, so a save
    /// whose answer was lost is not saved twice. Random, so it says nothing
    /// about who sent it.
    /// </summary>
    public Guid? RequestId { get; set; }
    /// <summary>
    /// A hash of what the request asked for: the operation, its target and its
    /// values. A repeat with the same ID is answered from this save only if it
    /// asks for exactly the same thing.
    /// </summary>
    public string? RequestFingerprint { get; set; }
    public DateTime At { get; set; }
    public required FacilitySnapshot Before { get; set; }
    public required FacilitySnapshot After { get; set; }
}
