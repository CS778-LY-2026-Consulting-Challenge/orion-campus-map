using Microsoft.AspNetCore.Hosting;
using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using Orion.Api.Facilities;

namespace Orion.Api.Tests;

// The API as the app uses it (#104 contract): add, update, read back, team
// undo. Made-up facilities only; the floor IDs follow the configured pilot.
public class FacilityTests(ApiFactory factory) : IClassFixture<ApiFactory>, IAsyncLifetime
{
    readonly HttpClient client = factory.CreateClient();

    public Task InitializeAsync() => factory.EmptyDatabase();
    public Task DisposeAsync() => Task.CompletedTask;

    static object NewWater(string floorId = "315-1", string? roomId = null, string name = "Drinking water") =>
        new { type = "water", floorId, roomId, point = new[] { 174.77, -36.85 }, name, details = (string?)null };

    async Task<JsonElement> Add(object facility)
    {
        var response = await client.PostAsJsonAsync("/api/facilities", facility);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return await response.Content.ReadFromJsonAsync<JsonElement>();
    }

    const string AllTypes = "microwave,printer,vending,water,other";

    async Task<JsonElement[]> List(string? types = AllTypes) =>
        (await client.GetFromJsonAsync<JsonElement[]>(
            types is null ? "/api/buildings/315/facilities" : $"/api/buildings/315/facilities?types={types}"))!;

    Task<HttpResponseMessage> Patch(string id, object change) =>
        client.PatchAsJsonAsync($"/api/facilities/{id}/state", change);

    async Task<JsonElement[]> Updates(string passphrase = ApiFactory.Passphrase)
    {
        using var request = new HttpRequestMessage(HttpMethod.Get, "/api/updates?building=315");
        request.Headers.Add("X-Team-Passphrase", passphrase);
        var response = await client.SendAsync(request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<JsonElement[]>())!;
    }

    Task<HttpResponseMessage> Undo(string updateId, string passphrase = ApiFactory.Passphrase)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, $"/api/updates/{updateId}/undo");
        request.Headers.Add("X-Team-Passphrase", passphrase);
        return client.SendAsync(request);
    }

    static string Text(JsonElement e, string property) => e.GetProperty(property).GetString()!;

    [Fact]
    public async Task A_new_facility_is_shown_to_everyone_as_unknown()
    {
        var added = await Add(NewWater(roomId: "315-1/315-101"));

        var listed = Assert.Single(await List());
        Assert.Equal(Text(added, "id"), Text(listed, "id"));
        Assert.Equal("315-1/315-101", Text(listed, "roomId"));
        Assert.Equal([174.77, -36.85], listed.GetProperty("point").EnumerateArray().Select(p => p.GetDouble()));
        var state = listed.GetProperty("state");
        Assert.Equal("unknown", Text(state, "condition"));
        Assert.Equal("unknown", Text(state, "presence"));
        Assert.Equal(JsonValueKind.Null, state.GetProperty("updatedAt").ValueKind);
    }

    [Fact]
    public async Task An_other_facility_keeps_its_custom_name_and_starts_unknown()
    {
        var added = await Add(new
        {
            type = "other",
            floorId = "315-1",
            roomId = (string?)null,
            point = new[] { 174.77, -36.85 },
            name = "  Binding machine  ",
            details = (string?)null
        });

        Assert.Equal("other", Text(added, "type"));
        var listed = Assert.Single(await List());
        Assert.Equal("Binding machine", Text(listed, "name"));
        Assert.Equal("unknown", Text(listed.GetProperty("state"), "condition"));
        Assert.Equal("unknown", Text(listed.GetProperty("state"), "presence"));
    }

    [Theory]
    [InlineData("microwave", "Microwave")]
    [InlineData("printer", "Printer")]
    [InlineData("vending", "Vending machine")]
    [InlineData("water", "Drinking water")]
    [InlineData("other", "Binding machine")]
    public async Task Each_added_facility_type_is_saved(string type, string name)
    {
        await Add(new { type, floorId = "315-1", roomId = (string?)null, point = new[] { 174.77, -36.85 }, name, details = (string?)null });

        Assert.Equal(type, Text(Assert.Single(await List()), "type"));
    }

    [Theory]
    [InlineData("Printer", "printer")]
    [InlineData(" Vending machine ", "vending")]
    [InlineData("Printer supplies cupboard", "other")]
    public async Task Former_default_names_use_dedicated_types(string name, string expected)
    {
        await Add(new { type = "other", floorId = "315-1", roomId = (string?)null, point = new[] { 174.77, -36.85 }, name, details = (string?)null });
        Assert.Equal(expected, Text(Assert.Single(await List()), "type"));
    }

    [Fact]
    public async Task A_page_lists_only_the_types_it_says_it_understands()
    {
        await Add(NewWater());
        await Add(new { type = "printer", floorId = "315-1", roomId = (string?)null, point = new[] { 174.77, -36.85 }, name = "Printer", details = (string?)null });

        Assert.Equal(["printer", "water"], (await List()).Select(f => Text(f, "type")).Order());
        Assert.Equal(["water"], (await List("water,microwave")).Select(f => Text(f, "type")));
        // A page opened before printers and vending machines sends no list, and
        // would reject the whole list if it held a type it does not know.
        Assert.Equal(["water"], (await List(types: null)).Select(f => Text(f, "type")));
    }

    [Fact]
    public async Task Toilets_and_study_spaces_from_before_the_type_change_are_not_listed()
    {
        // The University's map data has toilets and study spaces, so students
        // no longer add them. Older rows stay in the database, unlisted, even
        // if a team undo makes one current again.
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<OrionDb>();
            foreach (var type in new[] { "toilet", "study" })
                db.Facilities.Add(new Facility
                {
                    BuildingId = "315",
                    FloorId = "315-1",
                    Type = type,
                    Name = type,
                    Condition = "unknown",
                    Presence = "unknown",
                });
            await db.SaveChangesAsync();
        }
        await Add(NewWater());

        Assert.Equal("water", Text(Assert.Single(await List()), "type"));
    }

    [Theory]
    [InlineData("water", "315-9", null, "Drinking water", "Choose a floor that the map shows.")]
    [InlineData("toilet", "315-1", null, "Toilet", "Choose one of the facility types.")]
    [InlineData("study", "315-1", null, "Study space", "Choose one of the facility types.")]
    [InlineData("water", "315-1", "315-2/315-201", "Drinking water", "The room is not on the chosen floor.")]
    [InlineData("water", "315-1", null, "   ", "Give the facility a name of 1 to 60 characters.")]
    public async Task An_invalid_new_facility_is_refused_with_a_reason(string type, string floorId, string? roomId, string name, string message)
    {
        var response = await client.PostAsJsonAsync("/api/facilities",
            new { type, floorId, roomId, point = new[] { 174.77, -36.85 }, name, details = (string?)null });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(message, Text(await response.Content.ReadFromJsonAsync<JsonElement>(), "message"));
        Assert.Empty(await List());
    }

    [Fact]
    public async Task A_state_change_updates_only_the_values_sent_and_the_time()
    {
        var id = Text(await Add(NewWater()), "id");
        (await Patch(id, new { presence = "present" })).EnsureSuccessStatusCode();

        var response = await Patch(id, new { condition = "not-working" });

        response.EnsureSuccessStatusCode();
        var state = Assert.Single(await List()).GetProperty("state");
        Assert.Equal("not-working", Text(state, "condition"));
        Assert.Equal("present", Text(state, "presence"));
        // The app's schema accepts UTC times written with Z only.
        Assert.EndsWith("Z", Text(state, "updatedAt"));
    }

    [Fact]
    public async Task An_empty_or_unknown_state_change_is_refused()
    {
        var id = Text(await Add(NewWater()), "id");

        Assert.Equal(HttpStatusCode.BadRequest, (await Patch(id, new { })).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Patch(id, new { condition = "broken" })).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Patch(Guid.NewGuid().ToString(), new { condition = "working" })).StatusCode);
    }

    [Fact]
    public async Task Team_undo_restores_the_previous_state_and_its_time_for_everyone()
    {
        var id = Text(await Add(NewWater()), "id");
        await Patch(id, new { condition = "working" });
        var firstTime = Text(Assert.Single(await List()).GetProperty("state"), "updatedAt");
        await Patch(id, new { condition = "not-working" });
        var latest = (await Updates())[0];
        Assert.Equal("state", Text(latest, "kind"));

        var response = await Undo(Text(latest, "id"));

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        var state = Assert.Single(await List()).GetProperty("state");
        Assert.Equal("working", Text(state, "condition"));
        Assert.Equal(firstTime, Text(state, "updatedAt"));
        var undo = (await Updates())[0];
        Assert.Equal("undo", Text(undo, "kind"));
        Assert.Equal("team", Text(undo, "by"));
    }

    [Fact]
    public async Task Undo_is_refused_when_a_newer_update_exists_or_it_was_already_undone()
    {
        var id = Text(await Add(NewWater()), "id");
        await Patch(id, new { condition = "working" });
        var older = Text((await Updates())[0], "id");
        await Patch(id, new { condition = "not-working" });

        Assert.Equal(HttpStatusCode.Conflict, (await Undo(older)).StatusCode);

        var newer = Text((await Updates())[0], "id");
        Assert.Equal(HttpStatusCode.NoContent, (await Undo(newer)).StatusCode);
        Assert.Equal(HttpStatusCode.Conflict, (await Undo(newer)).StatusCode);
    }

    static HttpRequestMessage Save(HttpMethod method, string path, object body, Guid requestId)
    {
        var request = new HttpRequestMessage(method, path) { Content = JsonContent.Create(body) };
        request.Headers.Add("Idempotency-Key", requestId.ToString());
        return request;
    }

    [Fact]
    public async Task A_retried_addition_is_saved_once()
    {
        var requestId = Guid.NewGuid();

        var first = await client.SendAsync(Save(HttpMethod.Post, "/api/facilities", NewWater(), requestId));
        var retry = await client.SendAsync(Save(HttpMethod.Post, "/api/facilities", NewWater(), requestId));

        Assert.Equal(HttpStatusCode.Created, first.StatusCode);
        Assert.Equal(HttpStatusCode.Created, retry.StatusCode);
        Assert.Equal(
            Text(await first.Content.ReadFromJsonAsync<JsonElement>(), "id"),
            Text(await retry.Content.ReadFromJsonAsync<JsonElement>(), "id"));
        Assert.Single(await List());
        Assert.Single(await Updates());
    }

    [Fact]
    public async Task A_retried_state_change_is_saved_once()
    {
        var id = Text(await Add(NewWater()), "id");
        var requestId = Guid.NewGuid();
        var change = new { condition = "working" };

        var first = await client.SendAsync(Save(HttpMethod.Patch, $"/api/facilities/{id}/state", change, requestId));
        var retry = await client.SendAsync(Save(HttpMethod.Patch, $"/api/facilities/{id}/state", change, requestId));

        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        Assert.Equal(HttpStatusCode.OK, retry.StatusCode);
        Assert.Equal("working", Text((await retry.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("state"), "condition"));
        Assert.Equal(["state", "added"], (await Updates()).Select(u => Text(u, "kind")));
    }

    [Fact]
    public async Task A_request_ID_cannot_be_reused_for_a_different_save()
    {
        var requestId = Guid.NewGuid();
        var id = Text(await (await client.SendAsync(Save(HttpMethod.Post, "/api/facilities", NewWater(), requestId)))
            .Content.ReadFromJsonAsync<JsonElement>(), "id");

        var reused = await client.SendAsync(Save(HttpMethod.Patch, $"/api/facilities/{id}/state", new { condition = "working" }, requestId));

        Assert.Equal(HttpStatusCode.Conflict, reused.StatusCode);
        var invalid = new HttpRequestMessage(HttpMethod.Patch, $"/api/facilities/{id}/state") { Content = JsonContent.Create(new { condition = "working" }) };
        invalid.Headers.Add("Idempotency-Key", "not-a-uuid");
        Assert.Equal(HttpStatusCode.BadRequest, (await client.SendAsync(invalid)).StatusCode);
    }

    [Fact]
    public async Task A_request_ID_sent_again_with_changed_values_is_refused_and_nothing_changes()
    {
        var addition = Guid.NewGuid();
        await client.SendAsync(Save(HttpMethod.Post, "/api/facilities", NewWater(name: "Drinking water"), addition));

        var renamed = await client.SendAsync(Save(HttpMethod.Post, "/api/facilities", NewWater(name: "Water fountain"), addition));

        Assert.Equal(HttpStatusCode.Conflict, renamed.StatusCode);
        var listed = Assert.Single(await List());
        Assert.Equal("Drinking water", Text(listed, "name"));

        var id = Text(listed, "id");
        var change = Guid.NewGuid();
        await client.SendAsync(Save(HttpMethod.Patch, $"/api/facilities/{id}/state", new { condition = "working" }, change));

        var changed = await client.SendAsync(Save(HttpMethod.Patch, $"/api/facilities/{id}/state", new { condition = "not-working" }, change));

        Assert.Equal(HttpStatusCode.Conflict, changed.StatusCode);
        Assert.Equal("working", Text(Assert.Single(await List()).GetProperty("state"), "condition"));
        Assert.Equal(2, (await Updates()).Length);
    }

    [Fact]
    public async Task The_same_addition_sent_at_once_is_saved_once()
    {
        var requestId = Guid.NewGuid();

        var responses = await Task.WhenAll(Enumerable.Range(0, 8).Select(_ =>
            client.SendAsync(Save(HttpMethod.Post, "/api/facilities", NewWater(), requestId))));

        Assert.All(responses, r => Assert.Equal(HttpStatusCode.Created, r.StatusCode));
        var ids = await Task.WhenAll(responses.Select(async r => Text(await r.Content.ReadFromJsonAsync<JsonElement>(), "id")));
        Assert.Single(ids.Distinct());
        Assert.Single(await List());
        Assert.Single(await Updates());
    }

    [Fact]
    public async Task Different_saves_sent_at_once_with_one_request_ID_keep_one_and_refuse_the_other()
    {
        var id = Text(await Add(NewWater()), "id");

        // Repeated, so that some rounds meet at the unique index rather than at the first check.
        for (var round = 0; round < 10; round++)
        {
            var requestId = Guid.NewGuid();
            var updatesBefore = (await Updates()).Length;

            var responses = await Task.WhenAll(
                client.SendAsync(Save(HttpMethod.Post, "/api/facilities", NewWater(name: $"Water {round}"), requestId)),
                client.SendAsync(Save(HttpMethod.Patch, $"/api/facilities/{id}/state", new { condition = round % 2 == 0 ? "working" : "not-working" }, requestId)));

            var statuses = responses.Select(r => r.StatusCode).ToArray();
            Assert.Single(statuses, s => s == HttpStatusCode.Conflict);
            Assert.Single(statuses, s => s is HttpStatusCode.Created or HttpStatusCode.OK);
            Assert.Equal(updatesBefore + 1, (await Updates()).Length);
        }
    }

    [Fact]
    public void The_API_does_not_start_with_a_blank_team_passphrase()
    {
        using var blank = factory.WithWebHostBuilder(builder => builder.UseSetting("Team:Passphrase", "   "));

        var error = Assert.ThrowsAny<Exception>(() => blank.CreateClient());
        Assert.Contains("Team:Passphrase", error.ToString());
    }

    [Fact]
    public async Task Health_says_which_commit_is_deployed()
    {
        using var deployed = factory.WithWebHostBuilder(builder => builder.UseSetting("RENDER_GIT_COMMIT", "0123abc"));

        var health = await deployed.CreateClient().GetFromJsonAsync<JsonElement>("/api/health");

        Assert.Equal("ok", health.GetProperty("status").GetString());
        Assert.Equal("0123abc", health.GetProperty("commit").GetString());
    }

    [Fact]
    public async Task After_undoing_a_state_change_the_team_can_undo_the_addition_before_it()
    {
        var id = Text(await Add(NewWater()), "id");
        await Patch(id, new { condition = "not-working" });
        var updates = await Updates();
        var change = Text(updates[0], "id");
        var addition = Text(updates[1], "id");
        Assert.Equal(HttpStatusCode.NoContent, (await Undo(change)).StatusCode);
        var undo = Text((await Updates())[0], "id");

        Assert.Equal(HttpStatusCode.Conflict, (await Undo(undo)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await Undo(addition)).StatusCode);
        Assert.Empty(await List());
    }

    [Fact]
    public async Task Undoing_an_added_facility_removes_it_for_everyone()
    {
        await Add(NewWater());
        var added = Assert.Single(await Updates());
        Assert.Equal("added", Text(added, "kind"));
        Assert.Equal(JsonValueKind.Null, added.GetProperty("previous").ValueKind);

        Assert.Equal(HttpStatusCode.NoContent, (await Undo(Text(added, "id"))).StatusCode);

        Assert.Empty(await List());
        Assert.Equal(JsonValueKind.Null, (await Updates())[0].GetProperty("next").ValueKind);
    }

    Task<HttpResponseMessage> Move(string id, object position) =>
        client.PatchAsJsonAsync($"/api/facilities/{id}/position", position);

    static object Position(string floorId, string? roomId, double lng, double lat) =>
        new { floorId, roomId, point = new[] { lng, lat } };

    static double[] Point(JsonElement facility) =>
        facility.GetProperty("point").EnumerateArray().Select(p => p.GetDouble()).ToArray();

    [Fact]
    public async Task A_moved_facility_shows_its_new_position_to_everyone_and_keeps_its_state()
    {
        var id = Text(await Add(NewWater(roomId: "315-1/315-101")), "id");
        await Patch(id, new { condition = "working", presence = "present" });

        var response = await Move(id, Position("315-2", "315-2/315-201", 174.78, -36.86));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var listed = Assert.Single(await List());
        Assert.Equal("315-2", Text(listed, "floorId"));
        Assert.Equal("315-2/315-201", Text(listed, "roomId"));
        Assert.Equal([174.78, -36.86], Point(listed));
        Assert.Equal("working", Text(listed.GetProperty("state"), "condition"));
        Assert.Equal("moved", Text((await Updates())[0], "kind"));
    }

    [Fact]
    public async Task Team_undo_puts_a_moved_facility_back()
    {
        var id = Text(await Add(NewWater(roomId: "315-1/315-101")), "id");
        await Move(id, Position("315-2", null, 174.78, -36.86));

        Assert.Equal(HttpStatusCode.NoContent, (await Undo(Text((await Updates())[0], "id"))).StatusCode);

        var listed = Assert.Single(await List());
        Assert.Equal("315-1", Text(listed, "floorId"));
        Assert.Equal("315-1/315-101", Text(listed, "roomId"));
        Assert.Equal([174.77, -36.85], Point(listed));
    }

    [Theory]
    [InlineData("315-9", null, "Choose a floor that the map shows.")]
    [InlineData("demo-0", null, "Choose a floor that the map shows.")]
    [InlineData("315-2", "315-1/315-101", "The room is not on the chosen floor.")]
    public async Task A_move_to_a_place_the_map_cannot_show_is_refused(string floorId, string? roomId, string message)
    {
        var id = Text(await Add(NewWater()), "id");

        var response = await Move(id, Position(floorId, roomId, 174.78, -36.86));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(message, Text(await response.Content.ReadFromJsonAsync<JsonElement>(), "message"));
        Assert.Equal("315-1", Text(Assert.Single(await List()), "floorId"));
    }

    [Fact]
    public async Task A_removed_facility_is_gone_for_everyone_and_the_team_can_bring_it_back()
    {
        var id = Text(await Add(NewWater()), "id");
        await Patch(id, new { condition = "working" });

        Assert.Equal(HttpStatusCode.NoContent, (await client.DeleteAsync($"/api/facilities/{id}")).StatusCode);

        Assert.Empty(await List());
        Assert.Equal(HttpStatusCode.NotFound, (await Patch(id, new { condition = "not-working" })).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Move(id, Position("315-2", null, 174.78, -36.86))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.DeleteAsync($"/api/facilities/{id}")).StatusCode);
        var removal = (await Updates())[0];
        Assert.Equal("removed", Text(removal, "kind"));
        Assert.Equal(JsonValueKind.Null, removal.GetProperty("next").ValueKind);

        Assert.Equal(HttpStatusCode.NoContent, (await Undo(Text(removal, "id"))).StatusCode);

        Assert.Equal("working", Text(Assert.Single(await List()).GetProperty("state"), "condition"));
    }

    [Fact]
    public async Task A_retried_removal_or_move_is_saved_once()
    {
        var id = Text(await Add(NewWater()), "id");
        var moveId = Guid.NewGuid();
        var position = Position("315-2", null, 174.78, -36.86);
        Assert.Equal(HttpStatusCode.OK, (await client.SendAsync(Save(HttpMethod.Patch, $"/api/facilities/{id}/position", position, moveId))).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await client.SendAsync(Save(HttpMethod.Patch, $"/api/facilities/{id}/position", position, moveId))).StatusCode);

        var removeId = Guid.NewGuid();
        using var first = new HttpRequestMessage(HttpMethod.Delete, $"/api/facilities/{id}");
        first.Headers.Add("Idempotency-Key", removeId.ToString());
        using var retry = new HttpRequestMessage(HttpMethod.Delete, $"/api/facilities/{id}");
        retry.Headers.Add("Idempotency-Key", removeId.ToString());

        Assert.Equal(HttpStatusCode.NoContent, (await client.SendAsync(first)).StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, (await client.SendAsync(retry)).StatusCode);
        Assert.Equal(["removed", "moved", "added"], (await Updates()).Select(u => Text(u, "kind")));
    }

    [Fact]
    public async Task Moving_or_removing_a_facility_that_does_not_exist_is_refused()
    {
        var id = Guid.NewGuid();
        Assert.Equal(HttpStatusCode.NotFound, (await Move(id.ToString(), Position("315-2", null, 174.78, -36.86))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await client.DeleteAsync($"/api/facilities/{id}")).StatusCode);
    }

    [Fact]
    public async Task Team_actions_need_the_passphrase()
    {
        await Add(NewWater());
        var updateId = Text(Assert.Single(await Updates()), "id");

        using var list = new HttpRequestMessage(HttpMethod.Get, "/api/updates?building=315");
        list.Headers.Add("X-Team-Passphrase", "wrong");
        Assert.Equal(HttpStatusCode.Unauthorized, (await client.SendAsync(list)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await Undo(updateId, "wrong")).StatusCode);
        Assert.Single(await List());
    }
}
