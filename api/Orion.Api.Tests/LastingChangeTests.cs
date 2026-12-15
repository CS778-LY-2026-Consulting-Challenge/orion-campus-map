using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;

namespace Orion.Api.Tests;

// Lasting changes wait for the team's check: additions, corrections and
// removals (#305), and the team's decisions on them (#306).
public partial class FacilityTests
{
    async Task<JsonElement[]> Waiting()
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, "/api/waiting-changes?building=315");
        request.Headers.Add("X-Team-Passphrase", ApiFactory.Passphrase);
        var response = await client.SendAsync(request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<JsonElement[]>())!;
    }

    /// <summary>The team's decision on a waiting change, made from the facility it was listed with.</summary>
    Task<HttpResponseMessage> Decide(JsonElement change, string decision, string passphrase = ApiFactory.Passphrase)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, $"/api/waiting-changes/{Text(change, "id")}/{decision}");
        request.Headers.Add("X-Team-Passphrase", passphrase);
        request.Headers.TryAddWithoutValidation("If-Match", $"\"{Number(change.GetProperty("facility"), "version")}\"");
        return client.SendAsync(request);
    }

    async Task Approve(JsonElement change) => Assert.Equal(HttpStatusCode.NoContent, (await Decide(change, "approve")).StatusCode);
    async Task Reject(JsonElement change) => Assert.Equal(HttpStatusCode.NoContent, (await Decide(change, "reject")).StatusCode);

    /// <summary>Sends a correction and has the team approve it.</summary>
    async Task EditApproved(string id, object values)
    {
        Assert.Equal(HttpStatusCode.Accepted, (await Edit(id, values)).StatusCode);
        await Approve((await Waiting())[^1]);
    }

    /// <summary>An addition the team has approved.</summary>
    async Task<string> AddApproved(object facility)
    {
        var id = Text(await Add(facility), "id");
        await Approve(Assert.Single(await Waiting()));
        return id;
    }

    static bool Unconfirmed(JsonElement facility) => facility.GetProperty("unconfirmed").GetBoolean();

    [Fact]
    public async Task An_addition_shows_to_everyone_as_unconfirmed_until_it_is_approved()
    {
        var added = await Add(NewOther());
        var id = Text(added, "id");
        Assert.True(Unconfirmed(added));
        Assert.True(Unconfirmed(Assert.Single(await List())));
        // A report applies at once and does not confirm it.
        Assert.True(Unconfirmed(await Body(await Report(id, NotWorking(1)))));

        var waiting = Assert.Single(await Waiting());
        Assert.Equal("added", Text(waiting, "kind"));
        Assert.Equal(id, Text(waiting.GetProperty("facility"), "id"));
        Assert.Equal(JsonValueKind.Null, waiting.GetProperty("proposed").ValueKind);
        await Approve(waiting);

        var listed = Assert.Single(await List());
        Assert.False(Unconfirmed(listed));
        Assert.Equal("not-working", Text(State(listed), "condition"));
        Assert.Empty(await Waiting());
        var decision = (await Updates())[0];
        Assert.Equal(("approved", "added", "team"), (Text(decision, "kind"), Text(decision, "change"), Text(decision, "by")));
    }

    [Fact]
    public async Task A_facility_from_before_changes_were_checked_stays_confirmed()
    {
        await Add(NewWater());
        using (var scope = factory.Services.CreateScope())
            await scope.ServiceProvider.GetRequiredService<OrionDb>().LastingChanges.ExecuteDeleteAsync();

        Assert.False(Unconfirmed(Assert.Single(await List())));
        Assert.Empty(await Waiting());
    }

    [Fact]
    public async Task A_rejected_addition_is_gone_for_everyone_and_what_the_student_typed_is_deleted()
    {
        var id = Text(await Add(NewOther("A person's name", "Typed details")), "id");
        await Report(id, NotWorking(1));
        await EditApproved(id, EditNaming("Another typed name", "More typed details"));
        await Edit(id, EditNaming("Waiting typed name", "Waiting typed details"));

        await Reject((await Waiting())[0]);

        Assert.Empty(await List());
        Assert.Empty(await Waiting());
        Assert.All(await Updates(), u => Assert.Equal("Other facility", Text(u, "facilityName")));
        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<OrionDb>();
        var kept = JsonSerializer.Serialize(new
        {
            facilities = await db.Facilities.AsNoTracking().ToListAsync(),
            events = await db.FacilityEvents.AsNoTracking().ToListAsync(),
            changes = await db.LastingChanges.AsNoTracking().ToListAsync(),
        });
        Assert.DoesNotContain("typed", kept, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("person", kept);
    }

    [Fact]
    public async Task Undoing_a_rejected_addition_lists_it_again_as_unconfirmed_without_its_text()
    {
        await Add(NewOther());
        await Reject(Assert.Single(await Waiting()));

        Assert.Equal(HttpStatusCode.NoContent, (await Undo(Text((await Updates())[0], "id"))).StatusCode);

        var listed = Assert.Single(await List());
        Assert.True(Unconfirmed(listed));
        Assert.Equal("Other facility", Text(listed, "name"));
        Assert.Null(Details(listed));
        Assert.Equal("added", Text(Assert.Single(await Waiting()), "kind"));
    }

    [Fact]
    public async Task Everyone_keeps_the_old_value_until_a_correction_is_approved()
    {
        var id = await AddApproved(NewOther());
        var before = await Listed(id);

        var response = await Edit(id, EditNaming("Charging point", "Next to the lifts", quantity: 3));

        Assert.Equal(HttpStatusCode.Accepted, response.StatusCode);
        Assert.Equal(1, Number(await Body(response), "waitingChanges"));
        var listed = await Listed(id);
        Assert.Equal(1, Number(listed, "waitingChanges"));
        Assert.False(Unconfirmed(listed));
        Assert.Equal("Charger", Text(listed, "name"));
        Assert.Equal(Number(before, "version"), Number(listed, "version"));
        var waiting = Assert.Single(await Waiting());
        Assert.Equal("edited", Text(waiting, "kind"));
        Assert.EndsWith("Z", Text(waiting, "at"));
        Assert.Equal("Charger", Text(waiting.GetProperty("facility"), "name"));
        var proposed = waiting.GetProperty("proposed");
        Assert.Equal("Charging point", Text(proposed, "name"));
        Assert.Equal("Next to the lifts", Text(proposed, "details"));
        Assert.Equal(3, Number(proposed, "quantity"));
        // The place was sent but not changed.
        Assert.Equal(JsonValueKind.Null, proposed.GetProperty("place").ValueKind);

        await Approve(waiting);

        listed = await Listed(id);
        Assert.Equal("Charging point", Text(listed, "name"));
        Assert.Equal(3, Number(listed, "quantity"));
        Assert.Equal(0, Number(listed, "waitingChanges"));
    }

    [Fact]
    public async Task Two_corrections_waiting_for_one_facility_are_both_kept()
    {
        var id = await AddApproved(NewOther());
        await Edit(id, EditNaming("Charging point", null));
        await Edit(id, EditValues(1, "315-2", null));
        var waiting = await Waiting();
        Assert.Equal(2, waiting.Length);
        Assert.Equal(2, Number(await Listed(id), "waitingChanges"));

        await Approve(waiting[0]);
        // The second was listed with the facility as it was before the first.
        var stale = await Decide(waiting[1], "approve");
        Assert.Equal(HttpStatusCode.PreconditionFailed, stale.StatusCode);
        await Approve(Assert.Single(await Waiting()));

        var listed = await Listed(id);
        Assert.Equal("Charging point", Text(listed, "name"));
        Assert.Equal("315-2", Text(listed, "floorId"));
    }

    [Fact]
    public async Task A_rejected_correction_keeps_the_old_value_and_deletes_its_text()
    {
        var id = await AddApproved(NewOther());
        await Edit(id, EditNaming("Typed name", null, quantity: 4));
        var version = await VersionOf(id);

        await Reject(Assert.Single(await Waiting()));

        var listed = await Listed(id);
        Assert.Equal("Charger", Text(listed, "name"));
        Assert.Equal(1, Number(listed, "quantity"));
        Assert.Equal(version, Number(listed, "version"));
        Assert.Equal(0, Number(listed, "waitingChanges"));
        var decision = (await Updates())[0];
        Assert.Equal(("rejected", "edited"), (Text(decision, "kind"), Text(decision, "change")));

        // Undone even after a newer report, as the rejection changed nothing on the map.
        await Report(id, NotWorking(1));
        Assert.Equal(HttpStatusCode.NoContent, (await Undo(Text(decision, "id"))).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await Undo(Text(decision, "id"))).StatusCode);
        var proposed = Assert.Single(await Waiting()).GetProperty("proposed");
        Assert.Equal(4, Number(proposed, "quantity"));
        Assert.Equal(JsonValueKind.Null, proposed.GetProperty("name").ValueKind);
        Assert.Equal("not-working", Text(State(await Listed(id)), "condition"));
    }

    [Fact]
    public async Task A_rejected_correction_of_only_text_cannot_be_brought_back_and_does_not_block_earlier_undos()
    {
        var id = await AddApproved(NewOther());
        await Report(id, NotWorking(1));
        var report = Text((await Updates())[0], "id");
        await Edit(id, EditNaming("Typed name", null));
        await Reject(Assert.Single(await Waiting()));

        var undo = await Undo(Text((await Updates())[0], "id"));

        Assert.Equal(HttpStatusCode.Conflict, undo.StatusCode);
        Assert.Equal("Its text was deleted when it was rejected, so it cannot be brought back.", Text(await Body(undo), "message"));
        Assert.Equal(HttpStatusCode.NoContent, (await Undo(report)).StatusCode);
    }

    [Fact]
    public async Task Rejecting_a_correction_after_its_approval_was_undone_deletes_its_text_from_the_history()
    {
        var id = await AddApproved(NewOther());
        await EditApproved(id, EditNaming("Typed name", "Typed details", quantity: 3));
        var approval = Text((await Updates())[0], "id");
        await Report(id, NotWorking(1));
        Assert.Equal(HttpStatusCode.NoContent, (await Undo(Text((await Updates())[0], "id"))).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await Undo(approval)).StatusCode);

        await Reject(Assert.Single(await Waiting()));

        using var scope = factory.Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<OrionDb>();
        var events = await db.FacilityEvents.AsNoTracking().ToListAsync();
        var kept = JsonSerializer.Serialize(new { events, changes = await db.LastingChanges.AsNoTracking().ToListAsync() });
        Assert.DoesNotContain("typed", kept, StringComparison.OrdinalIgnoreCase);
        // The other values and the decisions stay.
        var approved = events.Single(e => e.Id == long.Parse(approval));
        Assert.Equal(("Charger", "By the lifts", 3), (approved.After.Name, approved.After.Details, approved.After.Quantity));
        Assert.Equal(["added", "approved", "approved", "state", "undo", "undo", "rejected"], events.OrderBy(e => e.Id).Select(e => e.Kind));
    }

    [Fact]
    public async Task Undoing_an_approved_correction_restores_the_old_value_and_the_change_waits_again()
    {
        var id = await AddApproved(NewOther());
        await EditApproved(id, EditNaming("Charging point", null));

        Assert.Equal(HttpStatusCode.NoContent, (await Undo(Text((await Updates())[0], "id"))).StatusCode);

        Assert.Equal("Charger", Text(await Listed(id), "name"));
        Assert.Equal("Charging point", Text(Assert.Single(await Waiting()).GetProperty("proposed"), "name"));
    }

    [Fact]
    public async Task A_removal_waits_then_takes_the_group_off_the_map_and_undo_brings_it_back()
    {
        var id = await AddApproved(NewMicrowaves(8, "not-working", 2));
        var key = Guid.NewGuid();
        var version = await VersionOf(id);

        Assert.Equal(HttpStatusCode.Accepted, (await Remove(id, version, key)).StatusCode);
        Assert.Equal(HttpStatusCode.Accepted, (await Remove(id, version, key)).StatusCode);
        // Another student asking for the same removal gives the team nothing more to check.
        Assert.Equal(HttpStatusCode.Accepted, (await Remove(id, version)).StatusCode);
        Assert.Single(await List());
        var waiting = Assert.Single(await Waiting());
        Assert.Equal("removed", Text(waiting, "kind"));
        await Approve(waiting);

        Assert.Empty(await List());
        Assert.Equal(HttpStatusCode.NotFound, (await Report(id, Working, version: 3)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Remove(id, version: 3)).StatusCode);
        var removal = (await Updates())[0];
        Assert.Equal(("approved", "removed"), (Text(removal, "kind"), Text(removal, "change")));
        Assert.Equal(JsonValueKind.Null, removal.GetProperty("next").ValueKind);

        Assert.Equal(HttpStatusCode.NoContent, (await Undo(Text(removal, "id"))).StatusCode);
        var back = Assert.Single(await List());
        Assert.Equal(2, Faulty(back));
        Assert.Equal(8, Number(back, "quantity"));
        Assert.Equal("removed", Text(Assert.Single(await Waiting()), "kind"));
    }

    [Fact]
    public async Task A_retried_second_request_for_a_removal_does_not_ask_again_after_the_team_decides()
    {
        var id = await AddApproved(NewWater());
        var version = await VersionOf(id);
        Assert.Equal(HttpStatusCode.Accepted, (await Remove(id, version)).StatusCode);
        var second = Guid.NewGuid();
        Assert.Equal(HttpStatusCode.Accepted, (await Remove(id, version, second)).StatusCode);
        await Reject(Assert.Single(await Waiting()));

        // The answer to the second request was lost, so the app sends it again.
        var retry = await Remove(id, version, second);

        Assert.Equal(HttpStatusCode.Accepted, retry.StatusCode);
        Assert.Equal(0, Number(await Body(retry), "waitingChanges"));
        Assert.Empty(await Waiting());
        Assert.Single(await List());
    }

    [Fact]
    public async Task A_change_is_decided_once()
    {
        await Add(NewWater());
        var change = Assert.Single(await Waiting());

        var responses = await Task.WhenAll(Decide(change, "approve"), Decide(change, "reject"));

        Assert.Single(responses, r => r.StatusCode == HttpStatusCode.NoContent);
        Assert.Single(responses, r => r.StatusCode == HttpStatusCode.Conflict);
        Assert.Equal(2, (await Updates()).Length);
    }

    [Fact]
    public async Task Checking_changes_needs_the_passphrase()
    {
        await Add(NewWater());
        var change = Assert.Single(await Waiting());

        Assert.Equal(HttpStatusCode.Unauthorized, (await client.GetAsync("/api/waiting-changes?building=315")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await Decide(change, "approve", "wrong")).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await Decide(change, "reject", "wrong")).StatusCode);
        Assert.Single(await Waiting());
    }

    [Fact]
    public async Task A_page_from_before_changes_were_checked_is_asked_to_reload()
    {
        var id = Text(await Add(NewMicrowaves(1)), "id");

        Assert.Equal(HttpStatusCode.PreconditionRequired, (await Send(HttpMethod.Patch, $"/api/facilities/{id}", EditValues(8), id)).StatusCode);
        Assert.Equal(HttpStatusCode.PreconditionRequired, (await Send(HttpMethod.Delete, $"/api/facilities/{id}", null, id)).StatusCode);
        Assert.Equal("added", Text(Assert.Single(await Waiting()), "kind"));
    }
}
