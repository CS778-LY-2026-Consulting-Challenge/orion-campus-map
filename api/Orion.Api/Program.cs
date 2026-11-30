var builder = WebApplication.CreateBuilder(args);
var app = builder.Build();

var demoBuildings = new[]
{
    new DemoBuilding("demo-building", "D01", "Demo Building", 3),
};

app.MapGet("/api/health", () => Results.Ok(new { status = "ok" }));
app.MapGet("/api/demo/buildings", () => Results.Ok(demoBuildings));

app.Run();

record DemoBuilding(string Id, string Code, string Name, int Floors);
