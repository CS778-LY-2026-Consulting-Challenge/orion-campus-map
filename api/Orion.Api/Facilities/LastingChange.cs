namespace Orion.Api.Facilities;

/// <summary>
/// A change that stays until someone changes it again: an addition, a
/// correction or a removal. It waits until the team approves or rejects it
/// (#305, #306). An added facility is listed meanwhile, as Unconfirmed; for a
/// correction or a removal, everyone keeps seeing the facility as it was.
/// </summary>
public class LastingChange
{
    public const string Waiting = "waiting";
    public const string Approved = "approved";
    public const string Rejected = "rejected";
    /// <summary>
    /// Asked for while the same removal was waiting. The team has nothing more
    /// to check; it is kept so a retry of the request is answered the same.
    /// </summary>
    public const string Duplicate = "duplicate";

    public long Id { get; set; }
    public Guid FacilityId { get; set; }
    public Facility Facility { get; set; } = null!;
    /// <summary>added, edited or removed.</summary>
    public required string Kind { get; set; }
    public string Status { get; set; } = Waiting;
    /// <summary>When it was sent.</summary>
    public DateTime At { get; set; }
    /// <summary>The request ID and fingerprint of the correction or removal, as on an event. An addition has them on its event.</summary>
    public Guid? RequestId { get; set; }
    public string? RequestFingerprint { get; set; }
    /// <summary>
    /// The signed-in account that sent it, if any. Recorded from #326; null
    /// once that account is deleted, and the change keeps waiting.
    /// </summary>
    public Guid? AuthorAccountId { get; set; }

    // Only what a correction changes is kept, and null means no change. So of
    // two corrections waiting for one facility, approving both keeps both,
    // unless they change the same thing; the team then sees the first one's
    // value as the old value of the second.
    public int? Quantity { get; set; }
    /// <summary>The floor, room and point change together: without a floor, the place stays.</summary>
    public string? FloorId { get; set; }
    public string? RoomId { get; set; }
    public double? Lng { get; set; }
    public double? Lat { get; set; }
    public string? Name { get; set; }
    /// <summary>Empty clears the details.</summary>
    public string? Details { get; set; }

    /// <summary>A correction with nothing left to correct, such as one whose text was deleted.</summary>
    public bool IsEmpty => Kind == "edited" && this is { Quantity: null, FloorId: null, Name: null, Details: null };

    /// <summary>Deletes what the student typed: a rejected change could hold personal information.</summary>
    public void EraseText()
    {
        Name = null;
        Details = null;
    }

    /// <summary>
    /// Deletes this change's text from the history of each time it was
    /// approved and then undone: every event from the approval up to its undo
    /// gets back the name and details from before the approval. Other values
    /// stay. Call it before <see cref="EraseText"/>, on the facility's whole
    /// history.
    /// </summary>
    public void EraseFromHistory(IReadOnlyList<FacilityEvent> history)
    {
        foreach (var approval in history.Where(e => e.LastingChangeId == Id && e.Kind == "approved"))
        {
            // The change waits again, so each approval of it was undone.
            var undo = history.Single(e => e.UndoesEventId == approval.Id);
            FacilitySnapshot Erased(FacilitySnapshot snapshot) => snapshot with
            {
                Name = Name is not null && snapshot.Name == Name ? approval.Before.Name : snapshot.Name,
                Details = Details is { Length: > 0 } && snapshot.Details == Details ? approval.Before.Details : snapshot.Details,
            };
            foreach (var e in history.Where(e => e.Id >= approval.Id && e.Id <= undo.Id))
            {
                e.Before = Erased(e.Before);
                e.After = Erased(e.After);
            }
        }
    }
}
