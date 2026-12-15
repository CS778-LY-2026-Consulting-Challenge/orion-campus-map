using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Orion.Api.Tests;

// "Still right?" (#296): other phones confirm a facility's shown report. One
// phone counts once, the reporter cannot confirm their own report, and Not
// working or Not there stays Uncertain until enough others agree.
public partial class FacilityTests
{
    /// <summary>A phone's key for one report. Random here; the app makes it with an HMAC.</summary>
    static string NewKey() => Convert.ToHexString(RandomNumberGenerator.GetBytes(32)).ToLowerInvariant();

    async Task<HttpResponseMessage> ReportAs(string id, object change, string reportKey)
    {
        using var request = new HttpRequestMessage(HttpMethod.Patch, $"/api/facilities/{id}/state");
        request.Content = JsonContent.Create(change);
        request.Headers.TryAddWithoutValidation("If-Match", $"\"{await VersionOf(id)}\"");
        request.Headers.Add("X-Report-Key", reportKey);
        return await client.SendAsync(request);
    }

    Task<HttpResponseMessage> Confirm(string id, int? reportVersion, string? key) =>
        client.PostAsJsonAsync($"/api/facilities/{id}/confirmations", new { reportVersion, browserKey = key });

    static int? ReportVersion(JsonElement facility) =>
        State(facility).GetProperty("reportVersion") is { ValueKind: JsonValueKind.Number } version ? version.GetInt32() : null;
    static int Confirmations(JsonElement facility) => Number(State(facility), "confirmations");
    static bool Uncertain(JsonElement facility) => State(facility).GetProperty("uncertain").GetBoolean();

    /// <summary>Adds water and reports it with the given phone key; returns its ID and the report's version.</summary>
    async Task<(string Id, int ReportVersion)> Reported(object change, string? reporterKey = null)
    {
        var id = Text(await Add(NewWater()), "id");
        var response = await ReportAs(id, change, reporterKey ?? NewKey());
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (id, ReportVersion(await Body(response))!.Value);
    }

    async Task<int> ConfirmationRows(string id)
    {
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<OrionDb>();
        return await db.Confirmations.CountAsync(c => c.FacilityId == Guid.Parse(id));
    }

    [Fact]
    public async Task A_second_phone_confirms_a_report_and_other_phones_see_the_count()
    {
        var (id, report) = await Reported(Working);

        var response = await Confirm(id, report, NewKey());

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(1, Confirmations(await Body(response)));
        Assert.Equal(1, Confirmations(await Listed(id)));
    }

    [Fact]
    public async Task One_phone_counts_once_however_often_it_confirms()
    {
        var (id, report) = await Reported(Working);
        var phone = NewKey();

        Assert.Equal(HttpStatusCode.OK, (await Confirm(id, report, phone)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await Confirm(id, report, phone)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await Confirm(id, report, phone.ToUpperInvariant())).StatusCode);

        Assert.Equal(1, Confirmations(await Listed(id)));
    }

    [Fact]
    public async Task The_reporting_phone_cannot_confirm_its_own_report()
    {
        var reporter = NewKey();
        var (id, report) = await Reported(NotWorking(1), reporter);

        var response = await Confirm(id, report, reporter);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("own-report", Text(await Body(response), "error"));
        Assert.Equal(0, Confirmations(await Listed(id)));
    }

    /// <summary>Adds eight microwaves, two not working, with the ID the app chose and, if given, the adding phone's key.</summary>
    async Task<HttpResponseMessage> AddAs(Guid? id, string? adderKey)
    {
        var body = new
        {
            id,
            type = "microwave",
            floorId = "315-1",
            roomId = "315-1/315-101",
            point = new[] { 174.77, -36.85 },
            name = "Microwave",
            details = (string?)null,
            quantity = 8,
            initialState = new { condition = "not-working", faultyCount = 2, workingCount = (int?)null },
        };
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/facilities") { Content = JsonContent.Create(body) };
        if (adderKey is not null) request.Headers.Add("X-Report-Key", adderKey);
        return await client.SendAsync(request);
    }

    [Fact]
    public async Task The_adding_phone_cannot_confirm_what_it_found_when_adding()
    {
        // The app chooses the ID, so the adding phone can make its key for "{id}:1" before it sends.
        var id = Guid.NewGuid();
        var adder = NewKey();
        var added = await Body(await AddAs(id, adder));
        Assert.Equal(id.ToString(), Text(added, "id"));
        Assert.Equal(1, ReportVersion(added));
        Assert.True(Uncertain(added));

        var response = await Confirm(id.ToString(), 1, adder);

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal("own-report", Text(await Body(response), "error"));
        Assert.Equal(HttpStatusCode.OK, (await Confirm(id.ToString(), 1, NewKey())).StatusCode);
    }

    [Fact]
    public async Task An_adding_phone_key_without_the_new_facility_id_is_refused()
    {
        var response = await AddAs(null, NewKey());

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Empty(await List());
    }

    [Fact]
    public async Task A_facility_id_already_used_is_refused()
    {
        var id = Guid.NewGuid();
        Assert.Equal(HttpStatusCode.Created, (await AddAs(id, null)).StatusCode);

        Assert.Equal(HttpStatusCode.Conflict, (await AddAs(id, null)).StatusCode);
    }

    [Fact]
    public async Task An_approved_new_total_clears_the_report_and_its_confirmations()
    {
        var (id, report) = await Reported(Working);
        await Confirm(id, report, NewKey());

        await EditApproved(id, EditValues(2, roomId: null));

        var listed = await Listed(id);
        Assert.Null(ReportVersion(listed));
        Assert.Equal(0, Confirmations(listed));
        Assert.Equal(0, await ConfirmationRows(id));
        Assert.Equal(HttpStatusCode.Conflict, (await Confirm(id, report, NewKey())).StatusCode);
    }

    [Fact]
    public async Task A_rejected_addition_takes_its_confirmations_with_it()
    {
        var (id, report) = await Reported(Working);
        await Confirm(id, report, NewKey());

        await Reject((await Waiting()).Single(c => Text(c, "kind") == "added"));

        Assert.Equal(0, await ConfirmationRows(id));
    }

    [Fact]
    public async Task Not_working_is_uncertain_until_two_other_phones_confirm()
    {
        var (id, report) = await Reported(NotWorking(1));
        Assert.True(Uncertain(await Listed(id)));

        await Confirm(id, report, NewKey());
        Assert.True(Uncertain(await Listed(id)));

        await Confirm(id, report, NewKey());
        var listed = await Listed(id);
        Assert.Equal(2, Confirmations(listed));
        Assert.False(Uncertain(listed));
    }

    [Fact]
    public async Task Not_there_is_uncertain_until_three_other_phones_confirm()
    {
        var (id, report) = await Reported(NotThere);

        for (var i = 0; i < 2; i++) await Confirm(id, report, NewKey());
        Assert.True(Uncertain(await Listed(id)));

        await Confirm(id, report, NewKey());
        Assert.False(Uncertain(await Listed(id)));
    }

    [Fact]
    public async Task Working_and_unchecked_are_never_uncertain()
    {
        var (working, _) = await Reported(Working);
        var notChecked = Text(await Add(NewWater(name: "Unchecked water")), "id");

        Assert.False(Uncertain(await Listed(working)));
        var listed = await Listed(notChecked);
        Assert.False(Uncertain(listed));
        Assert.Null(ReportVersion(listed));
    }

    [Fact]
    public async Task A_new_report_starts_again_and_deletes_the_confirmations_of_the_one_before()
    {
        var (id, first) = await Reported(Working);
        await Confirm(id, first, NewKey());
        await Confirm(id, first, NewKey());

        var second = ReportVersion(await Body(await ReportAs(id, NotWorking(1), NewKey())))!.Value;

        var listed = await Listed(id);
        Assert.NotEqual(first, second);
        Assert.Equal(0, Confirmations(listed));
        Assert.True(Uncertain(listed));
        // Only the new reporter's row is left; the old confirmations are gone.
        Assert.Equal(1, await ConfirmationRows(id));
        // A confirmation of the old report is refused, so the app reloads and shows the new one.
        Assert.Equal(HttpStatusCode.PreconditionFailed, (await Confirm(id, first, NewKey())).StatusCode);
    }

    [Fact]
    public async Task Confirming_does_not_change_the_facility_version()
    {
        var (id, report) = await Reported(Working);
        var version = await VersionOf(id);

        await Confirm(id, report, NewKey());

        Assert.Equal(version, await VersionOf(id));
    }

    [Fact]
    public async Task A_facility_nobody_has_reported_has_nothing_to_confirm()
    {
        var id = Text(await Add(NewWater()), "id");

        var response = await Confirm(id, 1, NewKey());

        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
    }

    [Theory]
    [InlineData(null)]
    [InlineData("not-a-key")]
    [InlineData("zz00000000000000000000000000000000000000000000000000000000000000")]
    public async Task A_confirmation_without_a_valid_key_is_refused(string? key)
    {
        var (id, report) = await Reported(Working);

        var response = await Confirm(id, report, key);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(0, Confirmations(await Listed(id)));
    }

    [Fact]
    public async Task A_report_with_an_invalid_reporter_key_is_refused_and_not_saved()
    {
        var id = Text(await Add(NewWater()), "id");

        var response = await ReportAs(id, Working, "not-a-key");

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("unknown", Text(State(await Listed(id)), "condition"));
    }

    [Fact]
    public async Task A_report_brought_back_by_undoing_a_removal_can_be_confirmed()
    {
        var (id, _) = await Reported(NotWorking(1));
        Assert.Equal(HttpStatusCode.Accepted, (await Remove(id, await VersionOf(id))).StatusCode);
        await Approve(Assert.Single(await Waiting(), c => Text(c, "kind") == "removed"));
        Assert.Equal(HttpStatusCode.NoContent, (await Undo(Text((await Updates())[0], "id"))).StatusCode);

        var back = await Listed(id);
        Assert.NotNull(ReportVersion(back));
        Assert.Equal(0, Confirmations(back));
        Assert.Equal(HttpStatusCode.OK, (await Confirm(id, ReportVersion(back), NewKey())).StatusCode);
    }
}
