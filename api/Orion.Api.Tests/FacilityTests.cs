using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Orion.Api.Facilities;

namespace Orion.Api.Tests;

// The API as the app uses it (#104 contract, #261 facility management): add,
// report, move, remove, read back, team undo. Made-up facilities only; the
// floor IDs follow the configured pilot.
public class FacilityTests(ApiFactory factory) : IClassFixture<ApiFactory>, IAsyncLifetime
{
    readonly HttpClient client = factory.CreateClient();

    public Task InitializeAsync() => factory.EmptyDatabase();
    public Task DisposeAsync() => Task.CompletedTask;

    static object NewWater(string floorId = "315-1", string? roomId = null, string name = "Drinking water") =>
        new { type = "water", floorId, roomId, point = new[] { 174.77, -36.85 }, name, details = (string?)null };

    static object NewMicrowaves(int quantity, string condition = "unknown", int? faultyCount = null, int? workingCount = null) => new
    {
        type = "microwave",
        floorId = "315-1",
        roomId = "315-1/315-101",
        point = new[] { 174.77, -36.85 },
        name = "Microwave",
        details = (string?)null,
        quantity,
        initialState = new { condition, faultyCount, workingCount },
    };

    static readonly object Working = new { condition = "working", presence = "present", faultyCount = 0 };
    static object NotWorking(int faultyCount) => new { condition = "not-working", presence = "present", faultyCount };
    static readonly object NotThere = new { condition = "unknown", presence = "absent", faultyCount = (int?)null };

    async Task<JsonElement> Add(object facility)
    {
        var response = await client.PostAsJsonAsync("/api/facilities", facility);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return await response.Content.ReadFromJsonAsync<JsonElement>();
    }

    const string AllTypes = "microwave,printer,vending,water,other";

    /// <summary>The list as the current app asks for it, or as an older page does.</summary>
    async Task<JsonElement[]> List(string? types = AllTypes, bool includeGroups = true) =>
        (await client.GetFromJsonAsync<JsonElement[]>(
            "/api/buildings/315/facilities" + (types is null ? "" : $"?types={types}")
            + (includeGroups ? (types is null ? "?" : "&") + "includeGroups=true" : "") + (includeGroups ? "&includePartial=true" : "")))!;

    async Task<JsonElement> Listed(string id) => (await List()).Single(f => Text(f, "id") == id);

    async Task<int> VersionOf(string id) => (await Listed(id)).GetProperty("version").GetInt32();

    /// <summary>A change to a saved facility, made from the given version, or from its current one.</summary>
    async Task<HttpResponseMessage> Send(HttpMethod method, string path, object? body, string id, int? version = null, Guid? requestId = null)
    {
        using var request = new HttpRequestMessage(method, path);
        if (body is not null) request.Content = JsonContent.Create(body);
        request.Headers.TryAddWithoutValidation("If-Match", $"\"{version ?? await VersionOf(id)}\"");
        if (requestId is { } key) request.Headers.Add("Idempotency-Key", key.ToString());
        return await client.SendAsync(request);
    }

    Task<HttpResponseMessage> Report(string id, object change, int? version = null, Guid? requestId = null) =>
        Send(HttpMethod.Patch, $"/api/facilities/{id}/state", change, id, version, requestId);

    Task<HttpResponseMessage> Move(string id, object location, int? version = null, Guid? requestId = null) =>
        Send(HttpMethod.Patch, $"/api/facilities/{id}/location", location, id, version, requestId);

    Task<HttpResponseMessage> Remove(string id, int? version = null, Guid? requestId = null) =>
        Send(HttpMethod.Delete, $"/api/facilities/{id}", null, id, version, requestId);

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
    static int Number(JsonElement e, string property) => e.GetProperty(property).GetInt32();
    static JsonElement State(JsonElement facility) => facility.GetProperty("state");
    static int? Faulty(JsonElement facility) =>
        State(facility).GetProperty("faultyCount") is { ValueKind: JsonValueKind.Number } count ? count.GetInt32() : null;
    static async Task<JsonElement> Body(HttpResponseMessage response) => await response.Content.ReadFromJsonAsync<JsonElement>();

    [Fact]
    public async Task A_facility_added_by_an_older_page_is_one_present_and_not_checked()
    {
        var added = await Add(NewWater(roomId: "315-1/315-101"));

        var listed = Assert.Single(await List());
        Assert.Equal(Text(added, "id"), Text(listed, "id"));
        Assert.Equal("315-1/315-101", Text(listed, "roomId"));
        Assert.Equal([174.77, -36.85], listed.GetProperty("point").EnumerateArray().Select(p => p.GetDouble()));
        Assert.Equal(1, Number(listed, "quantity"));
        Assert.Equal(1, Number(listed, "version"));
        Assert.Equal("unknown", Text(State(listed), "condition"));
        Assert.Equal("present", Text(State(listed), "presence"));
        Assert.Null(Faulty(listed));
        Assert.Equal(JsonValueKind.Null, State(listed).GetProperty("updatedAt").ValueKind);
    }

    [Fact]
    public async Task Eight_added_unchecked_make_one_group_with_one_added_event()
    {
        await Add(NewMicrowaves(8));

        var listed = Assert.Single(await List());
        Assert.Equal(8, Number(listed, "quantity"));
        Assert.Equal("present", Text(State(listed), "presence"));
        Assert.Equal("unknown", Text(State(listed), "condition"));
        Assert.Null(Faulty(listed));
        Assert.Equal(JsonValueKind.Null, State(listed).GetProperty("updatedAt").ValueKind);
        Assert.Equal("added", Text(Assert.Single(await Updates()), "kind"));
    }

    [Fact]
    public async Task Eight_added_with_two_not_working_are_saved_in_one_request()
    {
        var added = await Add(NewMicrowaves(8, "not-working", 2));

        Assert.Equal(8, Number(added, "quantity"));
        Assert.Equal("not-working", Text(State(added), "condition"));
        Assert.Equal("present", Text(State(added), "presence"));
        Assert.Equal(2, Faulty(added));
        Assert.EndsWith("Z", Text(State(added), "updatedAt"));
        var update = Assert.Single(await Updates());
        Assert.Equal("added", Text(update, "kind"));
        Assert.Equal(2, update.GetProperty("next").GetProperty("faultyCount").GetInt32());
    }

    [Fact]
    public async Task Eight_added_all_working_have_none_faulty()
    {
        var added = await Add(NewMicrowaves(8, "working", 0));

        Assert.Equal(8, Number(added, "quantity"));
        Assert.Equal("working", Text(State(added), "condition"));
        Assert.Equal(0, Faulty(added));
    }

    [Theory]
    [InlineData(0, "unknown", null)]
    [InlineData(-1, "unknown", null)]
    [InlineData(1000, "unknown", null)]
    [InlineData(8, "not-working", 9)]
    [InlineData(8, "not-working", 0)]
    [InlineData(8, "working", 2)]
    [InlineData(8, "working", null)]
    [InlineData(8, "unknown", 0)]
    [InlineData(8, "broken", null)]
    public async Task A_wrong_quantity_or_initial_state_is_refused_and_nothing_is_saved(int quantity, string condition, int? faultyCount)
    {
        var response = await client.PostAsJsonAsync("/api/facilities", NewMicrowaves(quantity, condition, faultyCount));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Empty(await List());
        Assert.Empty(await Updates());
    }

    [Fact]
    public async Task A_quantity_that_is_not_a_whole_number_is_refused()
    {
        var json = """{"type":"microwave","floorId":"315-1","roomId":null,"point":[174.77,-36.85],"name":"Microwave","details":null,"quantity":2.5}""";

        var response = await client.PostAsync("/api/facilities", new StringContent(json, Encoding.UTF8, "application/json"));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal("invalid", Text(await Body(response), "error"));
        Assert.Empty(await List());
    }

    [Fact]
    public async Task An_older_page_is_listed_single_facilities_only()
    {
        await Add(NewWater());
        await Add(NewMicrowaves(8));

        Assert.Equal(2, (await List()).Length);
        // A page from before groups would show eight microwaves as one.
        Assert.Equal("water", Text(Assert.Single(await List(includeGroups: false)), "type"));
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
    public async Task An_other_facility_keeps_its_custom_name()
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
        Assert.Equal("Binding machine", Text(Assert.Single(await List()), "name"));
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
        Assert.Equal(["water"], (await List(types: null, includeGroups: false)).Select(f => Text(f, "type")));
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
        Assert.Equal(message, Text(await Body(response), "message"));
        Assert.Empty(await List());
    }

    [Fact]
    public async Task A_later_count_replaces_the_earlier_one_and_is_not_added_to_it()
    {
        var id = Text(await Add(NewMicrowaves(8)), "id");
        (await Report(id, NotWorking(2))).EnsureSuccessStatusCode();

        var response = await Report(id, NotWorking(1));

        response.EnsureSuccessStatusCode();
        var listed = Assert.Single(await List());
        Assert.Equal("not-working", Text(State(listed), "condition"));
        Assert.Equal(1, Faulty(listed));
        // The app's schema accepts UTC times written with Z only.
        Assert.EndsWith("Z", Text(State(listed), "updatedAt"));
        Assert.Equal(["state", "state", "added"], (await Updates()).Select(u => Text(u, "kind")));
    }

    [Fact]
    public async Task All_working_after_two_not_working_sets_the_count_to_none_and_keeps_the_quantity()
    {
        var id = Text(await Add(NewMicrowaves(8, "not-working", 2)), "id");

        var response = await Report(id, Working);

        response.EnsureSuccessStatusCode();
        var saved = await Body(response);
        Assert.Equal("working", Text(State(saved), "condition"));
        Assert.Equal(0, Faulty(saved));
        Assert.Equal(8, Number(saved, "quantity"));
        Assert.Equal(2, Number(saved, "version"));
    }

    [Fact]
    public async Task None_there_is_a_report_not_a_removal()
    {
        var id = Text(await Add(NewMicrowaves(8, "working", 0)), "id");

        (await Report(id, NotThere)).EnsureSuccessStatusCode();

        var listed = Assert.Single(await List());
        Assert.Equal("absent", Text(State(listed), "presence"));
        Assert.Equal("unknown", Text(State(listed), "condition"));
        Assert.Null(Faulty(listed));
        Assert.Equal(8, Number(listed, "quantity"));
    }

    [Fact]
    public async Task A_report_that_is_not_one_of_the_three_answers_is_refused()
    {
        var id = Text(await Add(NewMicrowaves(8)), "id");

        foreach (var change in new object[]
        {
            new { },
            new { condition = "working" },
            new { condition = "working", presence = "present", faultyCount = 2 },
            new { condition = "not-working", presence = "present", faultyCount = 0 },
            new { condition = "not-working", presence = "present", faultyCount = 9 },
            new { condition = "unknown", presence = "present", faultyCount = (int?)null },
            new { condition = "broken", presence = "present", faultyCount = 0 },
        })
            Assert.Equal(HttpStatusCode.BadRequest, (await Report(id, change, version: 1)).StatusCode);

        Assert.Equal("unknown", Text(State(Assert.Single(await List())), "condition"));
        Assert.Single(await Updates());
        Assert.Equal(HttpStatusCode.NotFound, (await Report(Guid.NewGuid().ToString(), Working, version: 1)).StatusCode);
    }

    [Fact]
    public async Task A_page_from_before_versions_is_asked_to_reload()
    {
        var id = Text(await Add(NewWater()), "id");

        var report = await client.PatchAsJsonAsync($"/api/facilities/{id}/state", new { condition = "working" });
        var move = await client.PatchAsJsonAsync($"/api/facilities/{id}/location", new { floorId = "315-2", roomId = (string?)null, point = new[] { 174.78, -36.86 } });
        var remove = await client.DeleteAsync($"/api/facilities/{id}");

        Assert.All([report, move, remove], r => Assert.Equal(HttpStatusCode.PreconditionRequired, r.StatusCode));
        Assert.Equal("precondition-required", Text(await Body(report), "error"));
        Assert.Single(await List());
        Assert.Single(await Updates());
    }

    [Fact]
    public async Task A_version_that_is_not_a_number_is_refused()
    {
        var id = Text(await Add(NewWater()), "id");
        using var request = new HttpRequestMessage(HttpMethod.Patch, $"/api/facilities/{id}/state") { Content = JsonContent.Create(Working) };
        request.Headers.TryAddWithoutValidation("If-Match", "\"latest\"");

        Assert.Equal(HttpStatusCode.BadRequest, (await client.SendAsync(request)).StatusCode);
    }

    [Fact]
    public async Task Of_two_changes_made_from_one_version_only_the_first_is_saved()
    {
        var id = Text(await Add(NewMicrowaves(8)), "id");

        var first = await Report(id, NotWorking(2), version: 1);
        var second = await Report(id, Working, version: 1);
        var move = await Move(id, Location("315-2", null, 174.78, -36.86), version: 1);
        var remove = await Remove(id, version: 1);

        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        Assert.All([second, move, remove], r => Assert.Equal(HttpStatusCode.PreconditionFailed, r.StatusCode));
        Assert.Equal("version-conflict", Text(await Body(second), "error"));
        var listed = Assert.Single(await List());
        Assert.Equal(2, Faulty(listed));
        Assert.Equal("315-1", Text(listed, "floorId"));
    }

    [Fact]
    public async Task Team_undo_restores_the_previous_report_its_count_and_its_time_and_raises_the_version()
    {
        var id = Text(await Add(NewMicrowaves(8)), "id");
        await Report(id, NotWorking(2));
        var firstTime = Text(State(await Listed(id)), "updatedAt");
        await Report(id, Working);
        var latest = (await Updates())[0];
        Assert.Equal("state", Text(latest, "kind"));

        var response = await Undo(Text(latest, "id"));

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        var listed = Assert.Single(await List());
        Assert.Equal("not-working", Text(State(listed), "condition"));
        Assert.Equal(2, Faulty(listed));
        Assert.Equal(firstTime, Text(State(listed), "updatedAt"));
        Assert.Equal(4, Number(listed, "version"));
        var undo = (await Updates())[0];
        Assert.Equal("undo", Text(undo, "kind"));
        Assert.Equal("team", Text(undo, "by"));
    }

    [Fact]
    public async Task Undo_is_refused_when_a_newer_update_exists_or_it_was_already_undone()
    {
        var id = Text(await Add(NewWater()), "id");
        await Report(id, Working);
        var older = Text((await Updates())[0], "id");
        await Report(id, NotWorking(1));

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

        var first = await client.SendAsync(Save(HttpMethod.Post, "/api/facilities", NewMicrowaves(8, "not-working", 2), requestId));
        var retry = await client.SendAsync(Save(HttpMethod.Post, "/api/facilities", NewMicrowaves(8, "not-working", 2), requestId));

        Assert.Equal(HttpStatusCode.Created, first.StatusCode);
        Assert.Equal(HttpStatusCode.Created, retry.StatusCode);
        Assert.Equal((await Body(first)).ToString(), (await Body(retry)).ToString());
        Assert.Single(await List());
        Assert.Single(await Updates());
    }

    [Fact]
    public async Task A_retried_report_is_answered_as_the_first_try_was_even_after_a_newer_change()
    {
        var id = Text(await Add(NewMicrowaves(8)), "id");
        var requestId = Guid.NewGuid();

        var first = await Report(id, NotWorking(2), version: 1, requestId: requestId);
        await Report(id, Working, version: 2);
        var retry = await Report(id, NotWorking(2), version: 1, requestId: requestId);

        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        Assert.Equal(HttpStatusCode.OK, retry.StatusCode);
        Assert.Equal((await Body(first)).ToString(), (await Body(retry)).ToString());
        Assert.Equal(["state", "state", "added"], (await Updates()).Select(u => Text(u, "kind")));
        Assert.Equal("working", Text(State(await Listed(id)), "condition"));
    }

    [Fact]
    public async Task A_request_ID_cannot_be_reused_for_a_different_save()
    {
        var requestId = Guid.NewGuid();
        var id = Text(await Body(await client.SendAsync(Save(HttpMethod.Post, "/api/facilities", NewWater(), requestId))), "id");

        var reused = await Report(id, Working, requestId: requestId);

        Assert.Equal(HttpStatusCode.Conflict, reused.StatusCode);
        var invalid = new HttpRequestMessage(HttpMethod.Patch, $"/api/facilities/{id}/state") { Content = JsonContent.Create(Working) };
        invalid.Headers.Add("Idempotency-Key", "not-a-uuid");
        invalid.Headers.TryAddWithoutValidation("If-Match", "\"1\"");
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
        await Report(id, Working, version: 1, requestId: change);

        var changed = await Report(id, NotWorking(1), version: 1, requestId: change);

        Assert.Equal(HttpStatusCode.Conflict, changed.StatusCode);
        Assert.Equal("working", Text(State(Assert.Single(await List())), "condition"));
        Assert.Equal(2, (await Updates()).Length);
    }

    [Fact]
    public async Task The_same_addition_sent_at_once_is_saved_once()
    {
        var requestId = Guid.NewGuid();

        var responses = await Task.WhenAll(Enumerable.Range(0, 8).Select(_ =>
            client.SendAsync(Save(HttpMethod.Post, "/api/facilities", NewWater(), requestId))));

        Assert.All(responses, r => Assert.Equal(HttpStatusCode.Created, r.StatusCode));
        var ids = await Task.WhenAll(responses.Select(async r => Text(await Body(r), "id")));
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
            var version = await VersionOf(id);

            var responses = await Task.WhenAll(
                client.SendAsync(Save(HttpMethod.Post, "/api/facilities", NewWater(name: $"Water {round}"), requestId)),
                Report(id, round % 2 == 0 ? Working : NotWorking(1), version, requestId));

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
    public async Task After_undoing_a_report_the_team_can_undo_the_addition_before_it()
    {
        var id = Text(await Add(NewWater()), "id");
        await Report(id, NotWorking(1));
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

    static object Location(string floorId, string? roomId, double lng, double lat) =>
        new { floorId, roomId, point = new[] { lng, lat } };

    static double[] Point(JsonElement facility) =>
        facility.GetProperty("point").EnumerateArray().Select(p => p.GetDouble()).ToArray();

    [Fact]
    public async Task A_moved_group_shows_its_new_place_to_everyone_and_keeps_its_count_state_and_report_time()
    {
        var id = Text(await Add(NewMicrowaves(8, "not-working", 2)), "id");
        var before = await Listed(id);

        var response = await Move(id, Location("315-2", "315-2/315-201", 174.78, -36.86));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var listed = Assert.Single(await List());
        Assert.Equal(id, Text(listed, "id"));
        Assert.Equal("315-2", Text(listed, "floorId"));
        Assert.Equal("315-2/315-201", Text(listed, "roomId"));
        Assert.Equal([174.78, -36.86], Point(listed));
        Assert.Equal(8, Number(listed, "quantity"));
        Assert.Equal(State(before).ToString(), State(listed).ToString());
        Assert.Equal(2, Number(listed, "version"));
        Assert.Equal("moved", Text((await Updates())[0], "kind"));
    }

    [Fact]
    public async Task Saving_the_place_a_facility_already_has_records_nothing()
    {
        var id = Text(await Add(NewWater(roomId: "315-1/315-101")), "id");

        var response = await Move(id, Location("315-1", "315-1/315-101", 174.77, -36.85));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(1, Number(await Body(response), "version"));
        Assert.Single(await Updates());
    }

    [Fact]
    public async Task Team_undo_puts_a_moved_facility_back()
    {
        var id = Text(await Add(NewWater(roomId: "315-1/315-101")), "id");
        await Move(id, Location("315-2", null, 174.78, -36.86));

        Assert.Equal(HttpStatusCode.NoContent, (await Undo(Text((await Updates())[0], "id"))).StatusCode);

        var listed = Assert.Single(await List());
        Assert.Equal("315-1", Text(listed, "floorId"));
        Assert.Equal("315-1/315-101", Text(listed, "roomId"));
        Assert.Equal([174.77, -36.85], Point(listed));
        Assert.Equal(3, Number(listed, "version"));
    }

    [Theory]
    [InlineData("315-9", null, "Choose a floor that the map shows.")]
    [InlineData("demo-0", null, "Choose a floor that the map shows.")]
    [InlineData("315-2", "315-1/315-101", "The room is not on the chosen floor.")]
    public async Task A_move_to_a_place_the_map_cannot_show_is_refused(string floorId, string? roomId, string message)
    {
        var id = Text(await Add(NewWater()), "id");

        var response = await Move(id, Location(floorId, roomId, 174.78, -36.86));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(message, Text(await Body(response), "message"));
        Assert.Equal("315-1", Text(Assert.Single(await List()), "floorId"));
    }

    [Fact]
    public async Task A_removed_group_is_gone_for_everyone_and_the_team_can_bring_it_back()
    {
        var id = Text(await Add(NewMicrowaves(8, "not-working", 2)), "id");

        var response = await Remove(id);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var receipt = await Body(response);
        Assert.Equal(id, Text(receipt, "id"));
        Assert.True(receipt.GetProperty("removed").GetBoolean());
        Assert.EndsWith("Z", Text(receipt, "removedAt"));
        Assert.Equal(2, Number(receipt, "version"));
        Assert.Empty(await List());
        Assert.Equal(HttpStatusCode.NotFound, (await Report(id, Working, version: 2)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Move(id, Location("315-2", null, 174.78, -36.86), version: 2)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Remove(id, version: 2)).StatusCode);
        var removal = (await Updates())[0];
        Assert.Equal("removed", Text(removal, "kind"));
        Assert.Equal(JsonValueKind.Null, removal.GetProperty("next").ValueKind);

        Assert.Equal(HttpStatusCode.NoContent, (await Undo(Text(removal, "id"))).StatusCode);

        var back = Assert.Single(await List());
        Assert.Equal(2, Faulty(back));
        Assert.Equal(8, Number(back, "quantity"));
        Assert.Equal(3, Number(back, "version"));
    }

    [Fact]
    public async Task A_retried_removal_or_move_is_saved_once()
    {
        var id = Text(await Add(NewWater()), "id");
        var moveId = Guid.NewGuid();
        var location = Location("315-2", null, 174.78, -36.86);
        Assert.Equal(HttpStatusCode.OK, (await Move(id, location, version: 1, requestId: moveId)).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await Move(id, location, version: 1, requestId: moveId)).StatusCode);

        var removeId = Guid.NewGuid();
        var first = await Remove(id, version: 2, requestId: removeId);
        // The facility is hidden now, but the retry is answered with the first receipt.
        var retry = await Remove(id, version: 2, requestId: removeId);

        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        Assert.Equal(HttpStatusCode.OK, retry.StatusCode);
        Assert.Equal((await Body(first)).ToString(), (await Body(retry)).ToString());
        Assert.Equal(["removed", "moved", "added"], (await Updates()).Select(u => Text(u, "kind")));
    }

    [Fact]
    public async Task Moving_or_removing_a_facility_that_does_not_exist_is_refused()
    {
        var id = Guid.NewGuid().ToString();
        Assert.Equal(HttpStatusCode.NotFound, (await Move(id, Location("315-2", null, 174.78, -36.86), version: 1)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await Remove(id, version: 1)).StatusCode);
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
    static object EditValues(int quantity, string floorId = "315-1", string? roomId = "315-1/315-101") =>
        new { quantity, floorId, roomId, point = new[] { 174.77, -36.85 } };

    Task<HttpResponseMessage> Edit(string id, object values, int? version = null, Guid? requestId = null) =>
        Send(HttpMethod.Patch, $"/api/facilities/{id}", values, id, version, requestId);

    [Theory]
    [InlineData(1, 8, 0)]
    [InlineData(8, 1, 2)]
    public async Task Correcting_the_total_invalidates_the_report_and_undo_restores_it(int oldTotal, int newTotal, int faulty)
    {
        var added = await Add(NewMicrowaves(oldTotal, faulty == 0 ? "working" : "not-working", faulty));
        var id = Text(added, "id");
        var previousTime = Text(State(added), "updatedAt");

        var response = await Edit(id, EditValues(newTotal, "315-2", null));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var changed = await Listed(id);
        Assert.Equal(newTotal, Number(changed, "quantity"));
        Assert.Equal("315-2", Text(changed, "floorId"));
        Assert.Equal("unknown", Text(State(changed), "condition"));
        Assert.Equal("unknown", Text(State(changed), "presence"));
        Assert.Null(Faulty(changed));
        Assert.Equal(JsonValueKind.Null, State(changed).GetProperty("updatedAt").ValueKind);
        Assert.Equal(2, Number(changed, "version"));
        var events = await Updates();
        Assert.Equal(2, events.Length);
        Assert.Equal("edited", Text(events[0], "kind"));
        Assert.Equal(HttpStatusCode.NoContent, (await Undo(Text(events[0], "id"))).StatusCode);
        var restored = await Listed(id);
        Assert.Equal(oldTotal, Number(restored, "quantity"));
        Assert.Equal("315-1", Text(restored, "floorId"));
        Assert.Equal(faulty, Faulty(restored));
        Assert.Equal(previousTime, Text(State(restored), "updatedAt"));
        Assert.Equal(3, Number(restored, "version"));
    }

    [Fact]
    public async Task Editing_only_the_location_preserves_the_report_and_an_unchanged_edit_records_nothing()
    {
        var added = await Add(NewMicrowaves(8, "not-working", 2));
        var id = Text(added, "id");
        Assert.Equal(HttpStatusCode.OK, (await Edit(id, EditValues(8))).StatusCode);
        Assert.Single(await Updates());
        Assert.Equal(HttpStatusCode.OK, (await Edit(id, EditValues(8, "315-2", null))).StatusCode);
        var changed = await Listed(id);
        Assert.Equal(2, Faulty(changed));
        Assert.Equal(Text(State(added), "updatedAt"), Text(State(changed), "updatedAt"));
    }

    [Theory]
    [InlineData(0)]
    [InlineData(1000)]
    public async Task Invalid_edit_totals_are_refused_without_changing_the_location(int quantity)
    {
        var id = Text(await Add(NewMicrowaves(8)), "id");
        Assert.Equal(HttpStatusCode.BadRequest, (await Edit(id, EditValues(quantity, "315-2", null))).StatusCode);
        Assert.Equal("315-1", Text(await Listed(id), "floorId"));
        Assert.Single(await Updates());
    }

    [Fact]
    public async Task Edits_require_a_version_and_reject_stale_versions_invalid_locations_and_removed_records()
    {
        var id = Text(await Add(NewMicrowaves(8)), "id");
        Assert.Equal(HttpStatusCode.PreconditionRequired, (await client.PatchAsJsonAsync($"/api/facilities/{id}", EditValues(1))).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Edit(id, EditValues(1, "999-1", null))).StatusCode);
        await Report(id, Working);
        Assert.Equal(HttpStatusCode.PreconditionFailed, (await Edit(id, EditValues(1), version: 1)).StatusCode);
        Assert.Equal(8, Number(await Listed(id), "quantity"));
        await Remove(id);
        Assert.Equal(HttpStatusCode.NotFound, (await Edit(id, EditValues(1), version: 3)).StatusCode);
    }

    [Fact]
    public async Task A_retried_edit_replays_its_original_answer_after_a_new_report_and_rejects_a_changed_body()
    {
        var id = Text(await Add(NewMicrowaves(1, "working", 0)), "id");
        var key = Guid.NewGuid();
        var first = await Edit(id, EditValues(8), version: 1, requestId: key);
        await Report(id, NotWorking(2));
        var retry = await Edit(id, EditValues(8), version: 1, requestId: key);
        Assert.Equal(HttpStatusCode.OK, retry.StatusCode);
        Assert.Equal(await first.Content.ReadAsStringAsync(), await retry.Content.ReadAsStringAsync());
        Assert.Equal(3, (await Updates()).Length);
        Assert.Equal(2, Faulty(await Listed(id)));
        Assert.Equal(HttpStatusCode.Conflict, (await Edit(id, EditValues(7), version: 1, requestId: key)).StatusCode);
    }

    static object NewOther(string name = "Charger", string? details = "By the lifts") => new
    {
        type = "other",
        floorId = "315-1",
        roomId = "315-1/315-101",
        point = new[] { 174.77, -36.85 },
        name,
        details,
        quantity = 1,
        initialState = new { condition = "working", faultyCount = 0 },
    };

    static object EditNaming(string? name, string? details, int quantity = 1) =>
        new { quantity, floorId = "315-1", roomId = "315-1/315-101", point = new[] { 174.77, -36.85 }, name, details };

    static string? Details(JsonElement facility) => facility.GetProperty("details").GetString();

    [Fact]
    public async Task Correcting_an_other_facilitys_name_and_details_keeps_its_report_and_undo_restores_them()
    {
        var added = await Add(NewOther());
        var id = Text(added, "id");

        Assert.Equal(HttpStatusCode.OK, (await Edit(id, EditNaming("  Charging point ", "Next to the lifts"))).StatusCode);

        var changed = await Listed(id);
        Assert.Equal("Charging point", Text(changed, "name"));
        Assert.Equal("Next to the lifts", Details(changed));
        Assert.Equal(State(added).ToString(), State(changed).ToString());
        var events = await Updates();
        Assert.Equal("edited", Text(events[0], "kind"));
        Assert.Equal(HttpStatusCode.NoContent, (await Undo(Text(events[0], "id"))).StatusCode);
        var restored = await Listed(id);
        Assert.Equal("Charger", Text(restored, "name"));
        Assert.Equal("By the lifts", Details(restored));
    }

    [Fact]
    public async Task A_retried_save_from_before_names_were_recorded_still_gets_its_first_answer()
    {
        var key = Guid.NewGuid();
        var first = await client.SendAsync(Save(HttpMethod.Post, "/api/facilities", NewOther(), key));
        var id = Text(await Body(first), "id");
        // Make the event look as it did before the migration, then run its backfill.
        using (var scope = factory.Services.CreateScope())
        {
            var db = scope.ServiceProvider.GetRequiredService<OrionDb>();
            await db.Database.ExecuteSqlRawAsync(
                """UPDATE "FacilityEvents" SET "Before_Name" = NULL, "Before_Details" = NULL, "After_Name" = NULL, "After_Details" = NULL""");
            await db.Database.ExecuteSqlRawAsync(Migrations.RecordFacilityNamesInEvents.BackfillSql);
        }

        Assert.Equal(HttpStatusCode.OK, (await Edit(id, EditNaming("Charging point", "Next to the lifts"))).StatusCode);
        var retry = await client.SendAsync(Save(HttpMethod.Post, "/api/facilities", NewOther(), key));

        Assert.Equal(HttpStatusCode.Created, retry.StatusCode);
        var answer = await Body(retry);
        Assert.Equal("Charger", Text(answer, "name"));
        Assert.Equal("By the lifts", Details(answer));
    }

    [Fact]
    public async Task Details_sent_empty_are_cleared_and_details_not_sent_are_kept()
    {
        var id = Text(await Add(NewOther()), "id");

        Assert.Equal(HttpStatusCode.OK, (await Edit(id, EditValues(1))).StatusCode);
        Assert.Equal("By the lifts", Details(await Listed(id)));
        Assert.Single(await Updates());

        Assert.Equal(HttpStatusCode.OK, (await Edit(id, EditNaming(null, " "))).StatusCode);
        Assert.Null(Details(await Listed(id)));
        Assert.Equal("Charger", Text(await Listed(id), "name"));
    }

    [Fact]
    public async Task Only_an_other_facility_can_be_renamed_and_names_and_details_keep_their_limits()
    {
        var water = Text(await Add(NewWater(roomId: "315-1/315-101")), "id");
        Assert.Equal(HttpStatusCode.BadRequest, (await Edit(water, EditNaming("Fountain", null))).StatusCode);
        Assert.Equal(HttpStatusCode.OK, (await Edit(water, EditNaming("Drinking water", "Cold only"))).StatusCode);
        Assert.Equal("Cold only", Details(await Listed(water)));

        var other = Text(await Add(NewOther()), "id");
        Assert.Equal(HttpStatusCode.BadRequest, (await Edit(other, EditNaming(" ", null))).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Edit(other, EditNaming(new string('a', 61), null))).StatusCode);
        Assert.Equal(HttpStatusCode.BadRequest, (await Edit(other, EditNaming(null, new string('a', 201)))).StatusCode);
        Assert.Equal("Charger", Text(await Listed(other), "name"));
    }

    static object PartlyWorking(int working, int faulty = 0) => new
    {
        condition = "partial",
        presence = "present",
        workingCount = working,
        faultyCount = faulty,
    };

    [Theory]
    [InlineData(0)]
    [InlineData(2)]
    public async Task Partial_reports_keep_confirmed_working_and_faulty_counts_without_guessing_the_rest(int faulty)
    {
        var id = Text(await Add(NewMicrowaves(8)), "id");
        var key = Guid.NewGuid();
        var first = await Report(id, PartlyWorking(6, faulty), version: 1, requestId: key);
        Assert.Equal(HttpStatusCode.OK, first.StatusCode);
        var saved = await Listed(id);
        Assert.Equal("partial", Text(State(saved), "condition"));
        Assert.Equal(6, Number(State(saved), "workingCount"));
        Assert.Equal(faulty, Faulty(saved));
        await Report(id, Working);
        var retry = await Report(id, PartlyWorking(6, faulty), version: 1, requestId: key);
        Assert.Equal(await first.Content.ReadAsStringAsync(), await retry.Content.ReadAsStringAsync());
        Assert.Equal(3, (await Updates()).Length);
        Assert.Equal(HttpStatusCode.Conflict, (await Report(id, PartlyWorking(5, faulty), version: 1, requestId: key)).StatusCode);
    }

    [Theory]
    [InlineData(0, 2)]
    [InlineData(-1, 2)]
    [InlineData(8, 0)]
    [InlineData(6, 3)]
    [InlineData(6, -1)]
    public async Task Partial_counts_must_be_positive_within_the_group_and_never_exceed_the_total(int working, int faulty)
    {
        var id = Text(await Add(NewMicrowaves(8)), "id");
        Assert.Equal(HttpStatusCode.BadRequest, (await Report(id, PartlyWorking(working, faulty))).StatusCode);
        Assert.Single(await Updates());
    }

    [Fact]
    public async Task A_partial_addition_and_its_history_survive_move_undo_and_count_corrections()
    {
        var id = Text(await Add(NewMicrowaves(8, "partial", 2, 6)), "id");
        Assert.Equal(6, Number(State(await Listed(id)), "workingCount"));
        await Move(id, Location("315-2", null, 174.78, -36.86));
        Assert.Equal(6, Number(State(await Listed(id)), "workingCount"));
        await Edit(id, EditValues(1));
        Assert.Equal(JsonValueKind.Null, State(await Listed(id)).GetProperty("workingCount").ValueKind);
        Assert.Equal(HttpStatusCode.NoContent, (await Undo(Text((await Updates())[0], "id"))).StatusCode);
        var restored = await Listed(id);
        Assert.Equal(8, Number(restored, "quantity"));
        Assert.Equal(6, Number(State(restored), "workingCount"));
        Assert.Equal(2, Faulty(restored));
    }

    [Fact]
    public async Task Older_pages_that_do_not_understand_partial_states_are_not_sent_them()
    {
        await Add(NewMicrowaves(8, "partial", 2, 6));
        Assert.Single(await List());
        var older = await client.GetFromJsonAsync<JsonElement[]>("/api/buildings/315/facilities?types=microwave&includeGroups=true");
        Assert.Empty(older!);
    }

}
