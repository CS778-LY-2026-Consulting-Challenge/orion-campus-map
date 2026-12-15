using System.Net;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Orion.Api.Facilities;

namespace Orion.Api.Tests;

// Seen and thanks (#297): totals for the shown report, nothing about who sent
// them. Once per phone is kept in the browser, so the server adds every one.
public partial class FacilityTests
{
    Task<HttpResponseMessage> MarkSeen(string id, int reportVersion) =>
        client.PostAsync($"/api/facilities/{id}/reports/{reportVersion}/seen", null);

    Task<HttpResponseMessage> Thank(string id, int reportVersion) =>
        client.PostAsync($"/api/facilities/{id}/reports/{reportVersion}/thanks", null);

    static int SeenCount(JsonElement facility) => Number(State(facility), "seen");
    static int ThanksCount(JsonElement facility) => Number(State(facility), "thanks");

    async Task<(int Seen, int Thanks, int Confirmations)?> StoredCounts(string id, int reportVersion)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<OrionDb>();
        var counts = await db.ReportCounts.SingleOrDefaultAsync(c => c.FacilityId == Guid.Parse(id) && c.ReportVersion == reportVersion);
        return counts is null ? null : (counts.Seen, counts.Thanks, counts.Confirmations);
    }

    [Fact]
    public async Task Seen_and_thanks_add_to_the_shown_report_and_other_phones_see_them()
    {
        var (id, report) = await Reported(Working);

        Assert.Equal(HttpStatusCode.NoContent, (await MarkSeen(id, report)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await MarkSeen(id, report)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await Thank(id, report)).StatusCode);

        var listed = await Listed(id);
        Assert.Equal(2, SeenCount(listed));
        Assert.Equal(1, ThanksCount(listed));
    }

    [Fact]
    public async Task A_new_report_starts_its_counts_at_zero_and_keeps_the_old_totals()
    {
        var (id, first) = await Reported(Working);
        await MarkSeen(id, first);
        await Thank(id, first);
        await Confirm(id, first, NewKey());

        var second = ReportVersion(await Body(await ReportAs(id, NotWorking(1), NewKey())))!.Value;

        var listed = await Listed(id);
        Assert.Equal(0, SeenCount(listed));
        Assert.Equal(0, ThanksCount(listed));
        // The old report's totals stay, so its reporter can still see what it did (#298).
        Assert.Equal((1, 1, 1), await StoredCounts(id, first));
        Assert.Null(await StoredCounts(id, second));
    }

    [Fact]
    public async Task An_older_report_cannot_be_seen_or_thanked()
    {
        var (id, first) = await Reported(Working);
        await ReportAs(id, NotWorking(1), NewKey());

        Assert.Equal(HttpStatusCode.PreconditionFailed, (await MarkSeen(id, first)).StatusCode);
        Assert.Equal(HttpStatusCode.PreconditionFailed, (await Thank(id, first)).StatusCode);
        Assert.Null(await StoredCounts(id, first));
    }

    [Fact]
    public async Task A_facility_nobody_has_reported_cannot_be_thanked()
    {
        var id = Text(await Add(NewWater()), "id");

        Assert.Equal(HttpStatusCode.PreconditionFailed, (await Thank(id, 1)).StatusCode);
        Assert.Equal(HttpStatusCode.PreconditionFailed, (await MarkSeen(id, 1)).StatusCode);
    }

    [Fact]
    public async Task Counting_an_unknown_facility_answers_not_found()
    {
        Assert.Equal(HttpStatusCode.NotFound, (await Thank(Guid.NewGuid().ToString(), 1)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await MarkSeen("not-a-facility", 1)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.PostAsync($"/api/facilities/{Guid.NewGuid()}/reports/one/thanks", null)).StatusCode);
    }

    [Fact]
    public async Task Counting_does_not_change_the_facility_version()
    {
        var (id, report) = await Reported(Working);
        var version = await VersionOf(id);

        await MarkSeen(id, report);
        await Thank(id, report);

        Assert.Equal(version, await VersionOf(id));
    }

    [Fact]
    public async Task The_server_keeps_only_totals()
    {
        var (id, report) = await Reported(Working);
        await MarkSeen(id, report);
        await Thank(id, report);

        // The counts table has the report's key and three numbers, nothing about who sent them.
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<OrionDb>();
        var columns = db.Model.FindEntityType(typeof(ReportCount))!.GetProperties().Select(p => p.Name).Order();
        Assert.Equal(["Confirmations", "FacilityId", "ReportVersion", "Seen", "Thanks"], columns);
    }
}
