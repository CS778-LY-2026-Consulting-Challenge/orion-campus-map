using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;

namespace Orion.Api.Tests;

// The web app's site (#324): changes only from its own pages, and each caller's
// own rate limit behind the Cloudflare Worker.
public partial class FacilityTests
{
    static HttpRequestMessage AddWater(Action<HttpRequestMessage> change)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/facilities") { Content = JsonContent.Create(NewWater()) };
        change(request);
        return request;
    }

    static Action<HttpRequestMessage> From(string address, string secret) => request =>
    {
        request.Headers.Add(Site.CallerAddressHeader, address);
        request.Headers.Add(Site.ProxySecretHeader, secret);
    };

    [Fact]
    public async Task A_change_from_another_site_such_as_a_preview_is_refused()
    {
        var preview = await client.SendAsync(AddWater(request => request.Headers.Add("Origin", "https://pr-1-orion.example.workers.dev")));
        var noOrigin = await factory.Server.CreateClient().SendAsync(AddWater(_ => { }));

        Assert.Equal(HttpStatusCode.Forbidden, preview.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, noOrigin.StatusCode);
        Assert.Empty(await List());
    }

    [Fact]
    public async Task Another_site_such_as_a_preview_can_still_read()
    {
        await Add(NewWater());
        var preview = factory.Server.CreateClient();
        preview.DefaultRequestHeaders.Add("Origin", "https://pr-1-orion.example.workers.dev");

        var listed = await preview.GetFromJsonAsync<JsonElement[]>($"/api/buildings/315/facilities?types={AllTypes}");

        Assert.Single(listed!);
    }

    [Fact]
    public async Task Each_caller_the_Worker_forwards_has_their_own_rate_limit()
    {
        using var limited = factory.WithWebHostBuilder(builder => builder.UseSetting("RateLimits:WritesPerMinute", "1"));
        var site = limited.CreateClient();

        Assert.Equal(HttpStatusCode.Created, (await site.SendAsync(AddWater(From("203.0.113.1", ApiFactory.ProxySecret)))).StatusCode);
        Assert.Equal(HttpStatusCode.TooManyRequests, (await site.SendAsync(AddWater(From("203.0.113.1", ApiFactory.ProxySecret)))).StatusCode);
        Assert.Equal(HttpStatusCode.Created, (await site.SendAsync(AddWater(From("203.0.113.2", ApiFactory.ProxySecret)))).StatusCode);
    }

    [Fact]
    public async Task Without_the_Worker_secret_a_caller_cannot_choose_their_address()
    {
        using var limited = factory.WithWebHostBuilder(builder => builder.UseSetting("RateLimits:WritesPerMinute", "1"));
        var site = limited.CreateClient();

        Assert.Equal(HttpStatusCode.Created, (await site.SendAsync(AddWater(From("203.0.113.3", "wrong-secret")))).StatusCode);
        Assert.Equal(HttpStatusCode.TooManyRequests, (await site.SendAsync(AddWater(From("203.0.113.4", "wrong-secret")))).StatusCode);
    }

    [Fact]
    public void The_API_does_not_start_without_the_Worker_secret()
    {
        using var blank = factory.WithWebHostBuilder(builder => builder.UseSetting("Site:ProxySecret", ""));

        var error = Assert.ThrowsAny<Exception>(() => blank.CreateClient());
        Assert.Contains("Site:ProxySecret", error.ToString());
    }
}
