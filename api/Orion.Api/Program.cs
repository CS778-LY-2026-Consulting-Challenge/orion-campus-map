using System.Threading.RateLimiting;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.EntityFrameworkCore;
using Orion.Api;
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

// In development Vite forwards /api, so the browser sees one origin. The
// deployed web app on GitHub Pages calls the API from another origin.
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options => options.AddDefaultPolicy(policy => policy
    .WithOrigins(allowedOrigins)
    .WithMethods("GET", "POST", "PATCH", "DELETE")
    .WithHeaders("Content-Type", FacilityEndpoints.PassphraseHeader, FacilityEndpoints.RequestIdHeader, FacilityEndpoints.VersionHeader, FacilityEndpoints.ReportKeyHeader)));

// The host's proxy adds the caller's address as the last X-Forwarded-For
// entry; only that entry is used, so callers cannot choose their own.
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
if (writesPerMinute < 1 || teamPerMinute < 1 || countsPerMinute < 1)
    throw new InvalidOperationException("Set RateLimits in appsettings.json.");
builder.Services.AddRateLimiter(options =>
{
    options.AddPolicy(FacilityEndpoints.WritePolicy, http => PerAddress(http, writesPerMinute));
    options.AddPolicy(FacilityEndpoints.TeamPolicy, http => PerAddress(http, teamPerMinute));
    options.AddPolicy(FacilityEndpoints.CountsPolicy, http => PerAddress(http, countsPerMinute));
    options.OnRejected = (context, cancel) => new ValueTask(
        FacilityEndpoints.Error(StatusCodes.Status429TooManyRequests, "too-many-requests", "Too many requests. Try again in a minute.")
            .ExecuteAsync(context.HttpContext));
});

// A body the API cannot read, such as a quantity of 2.5, is refused like any
// other invalid request: with {error, message}, and without server details.
builder.Services.Configure<RouteHandlerOptions>(options => options.ThrowOnBadRequest = true);

var app = builder.Build();
app.UseForwardedHeaders();
app.UseCors();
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

// One API instance applies its own migrations when it starts.
using (var scope = app.Services.CreateScope())
{
    scope.ServiceProvider.GetRequiredService<OrionDb>().Database.Migrate();
}

var demoBuildings = new[]
{
    new DemoBuilding("demo-building", "D01", "Demo Building", 3),
};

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
app.MapGet("/api/demo/buildings", () => Results.Ok(demoBuildings));
app.MapFacilityEndpoints();

app.Run();

static RateLimitPartition<string> PerAddress(HttpContext http, int permitPerMinute) =>
    RateLimitPartition.GetFixedWindowLimiter(http.Connection.RemoteIpAddress?.ToString() ?? "unknown", _ => new FixedWindowRateLimiterOptions
    {
        PermitLimit = permitPerMinute,
        Window = TimeSpan.FromMinutes(1),
    });

record DemoBuilding(string Id, string Code, string Name, int Floors);

/// <summary>Lets the tests start the API.</summary>
public partial class Program;
