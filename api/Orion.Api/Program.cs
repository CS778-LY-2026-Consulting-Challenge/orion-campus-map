using System.Threading.RateLimiting;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using Orion.Api;
using Orion.Api.Accounts;
using Orion.Api.Facilities;

var builder = WebApplication.CreateBuilder(args);

// Secrets come from user secrets on a developer's machine (Development
// environment) and from environment variables on the host, such as
// ConnectionStrings__Orion and Team__Passphrase. Never from the repository.
var connectionString = builder.Configuration.GetConnectionString("Orion")
    ?? throw new InvalidOperationException("Set ConnectionStrings:Orion. See README.md.");
// A blank passphrase would let anyone use the team's actions.
var passphrase = builder.Configuration["Team:Passphrase"];
if (string.IsNullOrWhiteSpace(passphrase))
    throw new InvalidOperationException("Set Team:Passphrase to a value that is not blank. See README.md.");
builder.Services.AddDbContext<OrionDb>(options => options.UseNpgsql(connectionString));
builder.Services.AddSingleton(new TeamOptions(passphrase));
builder.Services.AddSingleton(builder.Configuration.GetSection("ShownFloors").Get<ShownFloorsOptions>()
    ?? throw new InvalidOperationException("Set ShownFloors in appsettings.json."));
builder.Services.AddSingleton(TimeProvider.System);
// Signing in with Google (#325). Its client ID and secret are secrets, like the passphrase.
builder.AddSignIn();

// The web app's public address (#324). The browser sees one site: a Cloudflare
// Worker serves the web app and forwards /api/… here, and in development Vite
// does the same. Changes are accepted only from this site's pages.
var siteAddress = builder.Configuration["Site:Address"];
if (!Uri.TryCreate(siteAddress, UriKind.Absolute, out var siteUri))
    throw new InvalidOperationException("Set Site:Address to the web app's address, such as https://example.org. See README.md.");
var siteOrigin = siteUri.GetLeftPart(UriPartial.Authority);
// Shared with the Worker, which sends it with each caller's address. Without
// it every student would share one rate limit.
var proxySecret = builder.Configuration["Site:ProxySecret"];
if (string.IsNullOrWhiteSpace(proxySecret))
    throw new InvalidOperationException("Set Site:ProxySecret to the secret the web app's Worker sends. See README.md.");

// Render's proxy adds the address that reached it as the last X-Forwarded-For
// entry; only that entry is used, so callers cannot choose their own. Behind
// the Worker that is Cloudflare's address, so Site.UseCallerAddress replaces it.
builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor;
    options.KnownIPNetworks.Clear();
    options.KnownProxies.Clear();
});

// Limits per address, kept in memory (one API instance; ADR 0002). Students on
// campus Wi-Fi can share one address, so the write limit is generous. The
// numbers are in appsettings.json; the tests raise them.
var limits = builder.Configuration.GetSection("RateLimits");
var writesPerMinute = limits.GetValue<int>("WritesPerMinute");
var teamPerMinute = limits.GetValue<int>("TeamPerMinute");
// Seen and thanks (#297) have their own limit: every card a student opens
// counts once, and those must not use up the writes of everyone on campus Wi-Fi.
var countsPerMinute = limits.GetValue<int>("CountsPerMinute");
// Starting a sign-in, and the company's reply.
var signInPerMinute = limits.GetValue<int>("SignInPerMinute");
if (writesPerMinute < 1 || teamPerMinute < 1 || countsPerMinute < 1 || signInPerMinute < 1)
    throw new InvalidOperationException("Set RateLimits in appsettings.json.");
builder.Services.AddRateLimiter(options =>
{
    options.AddPolicy(FacilityEndpoints.WritePolicy, http => PerAddress(http, writesPerMinute));
    options.AddPolicy(FacilityEndpoints.TeamPolicy, http => PerAddress(http, teamPerMinute));
    options.AddPolicy(FacilityEndpoints.CountsPolicy, http => PerAddress(http, countsPerMinute));
    options.AddPolicy(AccountEndpoints.SignInPolicy, http => PerAddress(http, signInPerMinute));
    // The company's reply is answered by Google's handler before any endpoint, so its limit applies to its path.
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(http =>
        http.Request.Path.StartsWithSegments(AccountEndpoints.GoogleReply) ? PerAddress(http, signInPerMinute) : RateLimitPartition.GetNoLimiter(""));
    options.OnRejected = (context, cancel) =>
    {
        // The browser itself opened these, so it returns to the app, which says sign-in did not work.
        if (AccountEndpoints.IsSignIn(context.HttpContext.Request.Path))
        {
            context.HttpContext.Response.Redirect("/?signin=failed");
            return ValueTask.CompletedTask;
        }
        return new ValueTask(FacilityEndpoints.Error(StatusCodes.Status429TooManyRequests, "too-many-requests", "Too many requests. Try again in a minute.")
            .ExecuteAsync(context.HttpContext));
    };
});

// A body the API cannot read, such as a quantity of 2.5, is refused like any
// other invalid request: with {error, message}, and without server details.
builder.Services.Configure<RouteHandlerOptions>(options => options.ThrowOnBadRequest = true);

var app = builder.Build();
app.UseForwardedHeaders();
app.Use((http, next) =>
{
    Site.UseCallerAddress(http, proxySecret);
    Site.AnswerAs(http, siteUri);
    return Site.MayChange(http.Request, siteOrigin)
        ? next(http)
        : FacilityEndpoints.Error(StatusCodes.Status403Forbidden, "forbidden", "Changes can only be made from the Orion site.").ExecuteAsync(http);
});
app.UseRateLimiter();
app.Use(async (http, next) =>
{
    try
    {
        await next(http);
    }
    catch (BadHttpRequestException error) when (!http.Response.HasStarted)
    {
        await FacilityEndpoints.Error(error.StatusCode, "invalid", "The request could not be read. Check its fields and values.").ExecuteAsync(http);
    }
});
// After the rate limiter, so it also limits Google's reply, which this answers.
app.UseAuthentication();
app.UseAuthorization();

// One API instance applies its own migrations when it starts.
using (var scope = app.Services.CreateScope())
{
    scope.ServiceProvider.GetRequiredService<OrionDb>().Database.Migrate();
}

// The host's health check: answers without the database, so a sleeping
// database does not stop a deploy. It also says which commit is deployed:
// Render sets RENDER_GIT_COMMIT, so a teammate can check the API matches the
// web app (#256). Run locally, it is null.
var deployedCommit = builder.Configuration["RENDER_GIT_COMMIT"];
app.MapGet("/api/health", () => Results.Ok(new { status = "ok", commit = deployedCommit }));
app.MapGet("/api/health/database", async (OrionDb db, CancellationToken cancel) =>
    await db.Database.CanConnectAsync(cancel)
        ? Results.Ok(new { status = "ok" })
        : Results.Problem("The database cannot be reached.", statusCode: StatusCodes.Status503ServiceUnavailable));
app.MapFacilityEndpoints();
app.MapAccountEndpoints();

app.Run();

static RateLimitPartition<string> PerAddress(HttpContext http, int permitPerMinute) =>
    RateLimitPartition.GetFixedWindowLimiter(http.Connection.RemoteIpAddress?.ToString() ?? "unknown", _ => new FixedWindowRateLimiterOptions
    {
        PermitLimit = permitPerMinute,
        Window = TimeSpan.FromMinutes(1),
    });

/// <summary>Lets the tests start the API.</summary>
public partial class Program;
