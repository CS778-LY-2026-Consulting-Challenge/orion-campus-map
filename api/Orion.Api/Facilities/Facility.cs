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
    /// <summary>A removed facility, or an undone addition. Removed facilities are not listed.</summary>
    public bool Removed { get; set; }

    public FacilitySnapshot Snapshot() => new(Condition, Presence, UpdatedAt, Removed, FloorId, RoomId, Lng, Lat);

    public void Restore(FacilitySnapshot snapshot)
    {
        Condition = snapshot.Condition;
        Presence = snapshot.Presence;
        UpdatedAt = snapshot.UpdatedAt;
        Removed = snapshot.Removed;
        // Snapshots from before a facility could be moved hold no position;
        // nothing changed the position then, so it stays as it is.
        if (snapshot is { FloorId: { } floorId, Lng: { } lng, Lat: { } lat })
        {
            FloorId = floorId;
            RoomId = snapshot.RoomId;
            Lng = lng;
            Lat = lat;
        }
    }
}

/// <summary>
/// What an event changed. Before an addition the facility counts as removed
/// and has no position. The position lets an undo put a moved facility back
/// (#261).
/// </summary>
public record FacilitySnapshot(string Condition, string Presence, DateTime? UpdatedAt, bool Removed,
    string? FloorId = null, string? RoomId = null, double? Lng = null, double? Lat = null);

/// <summary>
/// One change to a facility. Rows are only ever added. An undo restores the
/// Before of the event it undoes, so undoing an addition removes the facility.
/// An undo itself cannot be undone.
/// </summary>
public class FacilityEvent
{
    public long Id { get; set; }
    public Guid FacilityId { get; set; }
    public Facility Facility { get; set; } = null!;
    /// <summary>added, state, moved, removed or undo.</summary>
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
