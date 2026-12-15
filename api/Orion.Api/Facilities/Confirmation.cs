namespace Orion.Api.Facilities;

/// <summary>
/// One phone agreeing with a facility's shown report: "Still right?" (#296,
/// ADR 0002). The browser key is an HMAC of the report, made with a secret
/// that never leaves the browser, so a phone's key differs for every report
/// and two rows cannot be linked to one phone. The reporter's own key is kept
/// too, marked, so that phone cannot confirm its own report. A newer report
/// deletes the rows of the one before.
/// </summary>
public class Confirmation
{
    public Guid FacilityId { get; set; }
    /// <summary>The facility version at which the confirmed report was made.</summary>
    public int ReportVersion { get; set; }
    /// <summary>64 hex characters: HMAC-SHA-256 of "{facility id}:{report version}" with the browser's secret.</summary>
    public required string BrowserKey { get; set; }
    /// <summary>The phone that made the report. It is never counted as a confirmation.</summary>
    public bool IsReporter { get; set; }
}
