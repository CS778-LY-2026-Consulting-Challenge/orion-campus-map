using Microsoft.EntityFrameworkCore;
using Orion.Api;

var builder = WebApplication.CreateBuilder(args);

// The connection string is a secret: user secrets on a developer's machine,
// an environment variable (ConnectionStrings__Orion) on the host. Never in the
// repository. The README's run command uses no launch profile, so user secrets
// are read in every environment.
builder.Configuration.AddUserSecrets<Program>(optional: true);
var connectionString = builder.Configuration.GetConnectionString("Orion")
    ?? throw new InvalidOperationException(
        "Set ConnectionStrings:Orion, for example with dotnet user-secrets. See README.md.");
builder.Services.AddDbContext<OrionDb>(options => options.UseNpgsql(connectionString));

// In development Vite forwards /api, so the browser sees one origin. The
// deployed web app on GitHub Pages calls the API from another origin.
var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options => options.AddDefaultPolicy(policy => policy
    .WithOrigins(allowedOrigins)
    .WithMethods("GET", "POST", "PATCH")
    .WithHeaders("Content-Type", "X-Team-Passphrase")));

var app = builder.Build();
app.UseCors();

var demoBuildings = new[]
{
    new DemoBuilding("demo-building", "D01", "Demo Building", 3),
};

// The host's health check: answers without the database, so a sleeping
// database does not stop a deploy.
app.MapGet("/api/health", () => Results.Ok(new { status = "ok" }));
app.MapGet("/api/health/database", async (OrionDb db, CancellationToken cancel) =>
    await db.Database.CanConnectAsync(cancel)
        ? Results.Ok(new { status = "ok" })
        : Results.Problem("The database cannot be reached.", statusCode: StatusCodes.Status503ServiceUnavailable));
app.MapGet("/api/demo/buildings", () => Results.Ok(demoBuildings));

app.Run();

record DemoBuilding(string Id, string Code, string Name, int Floors);
