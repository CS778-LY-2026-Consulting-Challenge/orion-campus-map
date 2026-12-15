namespace Orion.Api.Facilities;

/// <summary>
/// How one report helped (#297, #298): totals only, never who saw, thanked or
/// confirmed it, so there is no visit history (ADR 0002). A row is kept after
/// a newer report, so a contributor can still see what their report did.
/// Once per phone is kept in the browser, so the totals are not trusted for
/// rewards or analysis.
/// </summary>
public class ReportCount
{
    public Guid FacilityId { get; set; }
    /// <summary>The facility version at which the report was made.</summary>
    public int ReportVersion { get; set; }
    public int Seen { get; set; }
    public int Thanks { get; set; }
    /// <summary>Other phones that confirmed it (#296), kept after its confirmation rows are deleted.</summary>
    public int Confirmations { get; set; }
}
