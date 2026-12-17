using System.Net;
using System.Text.Json;
using System.Net.Http.Json;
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

// My updates (#298): a building's report totals, current and replaced, with
// nothing that says whose reports they are.
public partial class FacilityTests
{
    async Task<JsonElement[]> ReportCounts(string building = "315") =>
        (await client.GetFromJsonAsync<JsonElement[]>($"/api/buildings/{building}/report-counts"))!;

    static JsonElement CountsOf(JsonElement[] counts, string id, int reportVersion) =>
        counts.Single(c => Text(c, "facilityId") == id && Number(c, "reportVersion") == reportVersion);

    [Fact]
    public async Task A_building_lists_the_totals_of_current_and_replaced_reports()
    {
        var (id, first) = await Reported(Working);
        await MarkSeen(id, first);
        await Thank(id, first);
        await Confirm(id, first, NewKey());
        var second = ReportVersion(await Body(await ReportAs(id, NotWorking(1), NewKey())))!.Value;
        await MarkSeen(id, second);

        var counts = await ReportCounts();

        var old = CountsOf(counts, id, first);
        Assert.Equal((1, 1, 1), (Number(old, "seen"), Number(old, "confirmations"), Number(old, "thanks")));
        var current = CountsOf(counts, id, second);
        Assert.Equal((1, 0, 0), (Number(current, "seen"), Number(current, "confirmations"), Number(current, "thanks")));
    }

    [Fact]
    public async Task Report_totals_say_nothing_about_who_made_or_counted_a_report()
    {
        var (id, report) = await Reported(Working);
        await Thank(id, report);

        var row = CountsOf(await ReportCounts(), id, report);

        Assert.Equal(new[] { "facilityId", "reportVersion", "seen", "confirmations", "thanks" }, row.EnumerateObject().Select(p => p.Name));
    }

    [Fact]
    public async Task Report_totals_leave_out_other_buildings_and_removed_facilities()
    {
        var (id, report) = await Reported(Working);
        await Thank(id, report);

        Assert.Empty(await ReportCounts("not-a-building"));
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<OrionDb>();
            await db.Facilities.Where(f => f.Id == Guid.Parse(id)).ExecuteUpdateAsync(f => f.SetProperty(x => x.Removed, true));
        }
        Assert.DoesNotContain(await ReportCounts(), c => Text(c, "facilityId") == id);
    }
}
