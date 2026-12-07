using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

// The tests share one database and empty it before each test.
[assembly: CollectionBehavior(DisableTestParallelization = true)]

namespace Orion.Api.Tests;

/// <summary>
/// Runs the API against a PostgreSQL database used only by the tests. It
/// comes from ORION_TEST_DATABASE (as in CI), or from the API's user secret
/// ConnectionStrings:OrionTest on a developer's machine.
/// </summary>
public class ApiFactory : WebApplicationFactory<Program>
{
    public const string Passphrase = "test-passphrase";

    static readonly string TestDatabase = FindTestDatabase();

    static string FindTestDatabase()
    {
        var config = new ConfigurationBuilder().AddUserSecrets<Program>(optional: true).AddEnvironmentVariables().Build();
        var test = config["ORION_TEST_DATABASE"] ?? config.GetConnectionString("OrionTest")
            ?? throw new InvalidOperationException(
                "Set ORION_TEST_DATABASE, or the user secret ConnectionStrings:OrionTest, to a database the tests may empty.");
        // The tests delete every row, so they must never run on the development database.
        if (test == config.GetConnectionString("Orion"))
            throw new InvalidOperationException("The test database must not be the development database.");
        return test;
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        // Not Development, so the developer's own user secrets are not read.
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:Orion", TestDatabase);
        builder.UseSetting("Team:Passphrase", Passphrase);
    }

    /// <summary>Deletes every facility and event, after checking the API uses the test database.</summary>
    public async Task EmptyDatabase()
    {
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<OrionDb>();
        if (db.Database.GetConnectionString() != TestDatabase)
            throw new InvalidOperationException("The API is not using the test database.");
        await db.Database.ExecuteSqlRawAsync("""TRUNCATE "FacilityEvents", "Facilities" RESTART IDENTITY""");
    }
}
