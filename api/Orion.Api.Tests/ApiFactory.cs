using Microsoft.AspNetCore.Authentication.Google;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.TestHost;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Npgsql;

// The tests share one database and empty it before each test.
[assembly: CollectionBehavior(DisableTestParallelization = true)]

namespace Orion.Api.Tests;

/// <summary>
/// Runs the API against a PostgreSQL database that it creates for this test
/// run and drops afterwards, so the tests never empty a database anyone else
/// uses. To create it, the tests connect with ORION_TEST_DATABASE (as in CI),
/// or with the API's user secret ConnectionStrings:OrionTest on a developer's
/// machine. That database is only connected to, never changed; its role needs
/// permission to create databases.
/// </summary>
public class ApiFactory : WebApplicationFactory<Program>, IAsyncLifetime
{
    public const string Passphrase = "test-passphrase";
    public const string SiteAddress = "https://orion.test";
    public const string ProxySecret = "test-proxy-secret";

    static readonly string CreatorConnection = FindCreatorConnection();

    readonly string databaseName = $"orion_test_{Guid.NewGuid():N}";

    string TestDatabase => new NpgsqlConnectionStringBuilder(CreatorConnection) { Database = databaseName }.ConnectionString;

    static string FindCreatorConnection()
    {
        var config = new ConfigurationBuilder().AddUserSecrets<Program>(optional: true).AddEnvironmentVariables().Build();
        return config["ORION_TEST_DATABASE"] ?? config.GetConnectionString("OrionTest")
            ?? throw new InvalidOperationException(
                "Set ORION_TEST_DATABASE, or the user secret ConnectionStrings:OrionTest, to a PostgreSQL connection whose role can create databases.");
    }

    public Task InitializeAsync() => OnCreatorConnection($"""CREATE DATABASE "{databaseName}" """);

    async Task IAsyncLifetime.DisposeAsync()
    {
        // Stop the API first, then close its pooled connections, so the database can be dropped.
        await base.DisposeAsync();
        NpgsqlConnection.ClearAllPools();
        await OnCreatorConnection($"""DROP DATABASE IF EXISTS "{databaseName}" WITH (FORCE)""");
    }

    static async Task OnCreatorConnection(string sql)
    {
        await using var connection = new NpgsqlConnection(CreatorConnection);
        await connection.OpenAsync();
        await using var command = new NpgsqlCommand(sql, connection);
        await command.ExecuteNonQueryAsync();
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        // Not Development, so the developer's own user secrets are not read.
        builder.UseEnvironment("Testing");
        builder.UseSetting("ConnectionStrings:Orion", TestDatabase);
        builder.UseSetting("Team:Passphrase", Passphrase);
        builder.UseSetting("Site:Address", SiteAddress);
        builder.UseSetting("Site:ProxySecret", ProxySecret);
        // Made up: the tests never contact Google (FakeGoogle).
        builder.UseSetting("Authentication:Google:ClientId", "test-client-id");
        builder.UseSetting("Authentication:Google:ClientSecret", "test-client-secret");
        builder.ConfigureTestServices(services => services.Configure<GoogleOptions>(GoogleDefaults.AuthenticationScheme,
            options => options.BackchannelHttpHandler = new FakeGoogle()));
        // All the tests share one address, so the normal limits would refuse later tests.
        builder.UseSetting("RateLimits:WritesPerMinute", "10000");
        builder.UseSetting("RateLimits:TeamPerMinute", "10000");
        builder.UseSetting("RateLimits:CountsPerMinute", "10000");
        builder.UseSetting("RateLimits:SignInPerMinute", "10000");
    }

    /// <summary>Clients call the API as the site's own pages do.</summary>
    protected override void ConfigureClient(HttpClient client)
    {
        base.ConfigureClient(client);
        client.DefaultRequestHeaders.Add("Origin", SiteAddress);
    }

    /// <summary>Deletes every account, facility and event, after checking the API uses the database made for this run.</summary>
    public async Task EmptyDatabase()
    {
        using var scope = Services.CreateScope();
        var db = scope.ServiceProvider.GetRequiredService<OrionDb>();
        if (new NpgsqlConnectionStringBuilder(db.Database.GetConnectionString()).Database != databaseName)
            throw new InvalidOperationException("The API is not using the database made for the tests.");
        await db.Database.ExecuteSqlRawAsync("""TRUNCATE "Sessions", "SignInMethods", "Accounts", "ReportCounts", "Confirmations", "FacilityEvents", "LastingChanges", "Facilities" RESTART IDENTITY""");
    }
}
