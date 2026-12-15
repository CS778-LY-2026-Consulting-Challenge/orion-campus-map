namespace Orion.Api.Facilities;

/// <summary>
/// A facility Orion keeps: a seed (#133) or one added on the map (#150). One
/// row is a group of one or more alike facilities in one place, such as eight
/// microwaves in a kitchen. Its current state is a copy of the latest event's
/// result, so reads need no history (ADR 0002).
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
    /// <summary>How many alike facilities the group holds, 1 to 999. Correctable with an edit.</summary>
    public int Quantity { get; set; } = 1;
    /// <summary>
    /// For a group, not-working means some were found not working, not all.
    /// </summary>
    public required string Condition { get; set; }
    public required string Presence { get; set; }
    /// <summary>
    /// How many were found not working: 0 when all work, 1 to Quantity when
    /// some do not, null when nobody counted.
    /// </summary>
    public int? FaultyCount { get; set; }
    /// <summary>Confirmed working units in a partial report; null for older reports.</summary>
    public int? WorkingCount { get; set; }
    /// <summary>When the shown state was reported; null until someone reports it. A move leaves it as it is.</summary>
    public DateTime? UpdatedAt { get; set; }
    /// <summary>A removed facility, or an undone addition. Removed facilities are not listed.</summary>
    public bool Removed { get; set; }
    /// <summary>When it was removed; null while it is listed.</summary>
    public DateTime? RemovedAt { get; set; }
    /// <summary>
    /// Goes up by one with every saved change and undo, never down. A change
    /// names the version it was made from (If-Match), so it cannot overwrite a
    /// change it has not seen.
    /// </summary>
    public int Version { get; set; } = 1;
    /// <summary>
    /// The version at which the shown report was made, so a confirmation names
    /// the report it agrees with (#296); null until someone reports.
    /// </summary>
    public int? ReportVersion { get; set; }
    /// <summary>How many other phones confirmed the shown report (#296). A new report starts it again at 0.</summary>
    public int Confirmations { get; set; }
    /// <summary>How many phones opened the card while the shown report was shown (#297). A new report starts it again at 0.</summary>
    public int Seen { get; set; }
    /// <summary>How many thanks the shown report got (#297). A new report starts it again at 0.</summary>
    public int Thanks { get; set; }
    /// <summary>Its lasting changes. Queries load only the waiting ones.</summary>
    public List<LastingChange> Changes { get; set; } = [];

    /// <summary>Makes an approved change for everyone. An addition is listed already.</summary>
    public void Apply(LastingChange change, DateTime at)
    {
        if (change.Kind == "removed")
        {
            Removed = true;
            RemovedAt = at;
        }
        // A report about the old total says nothing about the new one.
        if (change.Quantity is { } quantity && quantity != Quantity)
        {
            Quantity = quantity;
            Condition = "unknown";
            Presence = "unknown";
            FaultyCount = null;
            WorkingCount = null;
            UpdatedAt = null;
        }
        if (change is { FloorId: { } floorId, Lng: { } lng, Lat: { } lat })
        {
            FloorId = floorId;
            RoomId = change.RoomId;
            Lng = lng;
            Lat = lat;
        }
        Name = change.Name ?? Name;
        if (change.Details is { } details) Details = details.Length == 0 ? null : details;
    }

    /// <summary>
    /// Deletes what students typed for a rejected addition, here and in its
    /// history and changes, which must all be loaded.
    /// </summary>
    public void EraseText(IEnumerable<FacilityEvent> history, IEnumerable<LastingChange> changes)
    {
        Name = DefaultName;
        Details = null;
        // The snapshot before an addition holds no name.
        FacilitySnapshot Erased(FacilitySnapshot snapshot) => snapshot.Name is null ? snapshot : snapshot with { Name = DefaultName, Details = null };
        foreach (var e in history)
        {
            e.Before = Erased(e.Before);
            e.After = Erased(e.After);
        }
        foreach (var change in changes) change.EraseText();
    }

    /// <summary>The name the app gives each type, as in web/src/shared/placeLabels.ts.</summary>
    string DefaultName => Type switch
    {
        "microwave" => "Microwave",
        "printer" => "Printer",
        "vending" => "Vending machine",
        "water" => "Water",
        _ => "Other facility",
    };

    public FacilitySnapshot Snapshot() =>
        new(Condition, Presence, UpdatedAt, Removed, FloorId, RoomId, Lng, Lat, Quantity, FaultyCount, RemovedAt, WorkingCount, Name, Details);

    /// <param name="at">When the snapshot is restored: the removal time of an undone addition.</param>
    public void Restore(FacilitySnapshot snapshot, DateTime at)
    {
        Condition = snapshot.Condition;
        Presence = snapshot.Presence;
        UpdatedAt = snapshot.UpdatedAt;
        WorkingCount = snapshot.WorkingCount;
        Removed = snapshot.Removed;
        RemovedAt = snapshot.Removed ? snapshot.RemovedAt ?? at : null;
        // Snapshots from before a facility could be moved hold no position;
        // nothing changed the position then, so it stays as it is.
        if (snapshot is { FloorId: { } floorId, Lng: { } lng, Lat: { } lat })
        {
            FloorId = floorId;
            RoomId = snapshot.RoomId;
            Lng = lng;
            Lat = lat;
        }
        // Snapshots from before groups hold no count. Each facility was one
        // then, so a working one had none faulty and any other count is unknown.
        if (snapshot.Quantity is { } quantity)
        {
            Quantity = quantity;
            FaultyCount = snapshot.FaultyCount;
        }
        else FaultyCount = Condition == "working" ? 0 : null;
        // Snapshots from before names could be corrected hold no name; nothing
        // changed the name or details then, so they stay as they are.
        if (snapshot.Name is { } name)
        {
            Name = name;
            Details = snapshot.Details;
        }
    }

    /// <summary>A copy of this facility as it was right after an event, to answer a retried save as the first try was answered.</summary>
    public Facility AsAfter(FacilityEvent saved)
    {
        var copy = (Facility)MemberwiseClone();
        copy.Restore(saved.After, saved.At);
        copy.Version = saved.Version;
        // Right after a report, it was the shown report and nobody had confirmed it yet (#296).
        if (saved.Kind is "state" or "added")
        {
            copy.ReportVersion = saved.After.UpdatedAt is null ? null : saved.Version;
            copy.Confirmations = 0;
            copy.Seen = 0;
            copy.Thanks = 0;
        }
        return copy;
    }
}

/// <summary>
/// What an event changed. Before an addition the facility counts as removed
/// and has no position. The position, name and details let an undo put a
/// corrected facility back (#261). Snapshots saved before a field existed hold
/// null for it.
/// </summary>
public record FacilitySnapshot(string Condition, string Presence, DateTime? UpdatedAt, bool Removed,
    string? FloorId = null, string? RoomId = null, double? Lng = null, double? Lat = null,
    int? Quantity = null, int? FaultyCount = null, DateTime? RemovedAt = null, int? WorkingCount = null,
    string? Name = null, string? Details = null);

/// <summary>
/// One change to a facility. Rows are only ever added; only the text of a
/// rejected change is deleted from them. An undo restores the Before of the
/// event it undoes, so undoing an addition removes the facility. An undo
/// itself cannot be undone.
/// </summary>
public class FacilityEvent
{
    public long Id { get; set; }
    public Guid FacilityId { get; set; }
    public Facility Facility { get; set; } = null!;
    /// <summary>
    /// added, state, approved, rejected or undo. Corrections and removals from
    /// before the team checked them (#305) are moved, edited or removed.
    /// </summary>
    public required string Kind { get; set; }
    /// <summary>The change that the team approved or rejected; null for other kinds.</summary>
    public long? LastingChangeId { get; set; }
    public LastingChange? LastingChange { get; set; }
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
    /// <summary>The facility's version after this event.</summary>
    public int Version { get; set; }
    public required FacilitySnapshot Before { get; set; }
    public required FacilitySnapshot After { get; set; }
}
