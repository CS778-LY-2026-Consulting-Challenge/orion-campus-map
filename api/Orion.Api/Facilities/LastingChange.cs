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
}
