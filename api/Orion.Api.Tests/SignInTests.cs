using System.Net;
using System.Net.Http.Json;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;
using Microsoft.Net.Http.Headers;
using Orion.Api.Accounts;
using Orion.Api.Facilities;

namespace Orion.Api.Tests;

// Signing in with Google, signing out and deleting the account (#325). Google
// is FakeGoogle: its replies are made up, and no test contacts it.
public partial class FacilityTests
{
    const string GoogleAccount = "google-account-1";

    /// <summary>A browser on the site: it keeps cookies and does not follow redirects, so each step can be checked.</summary>
    HttpClient Browser(WebApplicationFactory<Program>? api = null) =>
        (api ?? factory).CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false, BaseAddress = new Uri(ApiFactory.SiteAddress) });

    static string StartPath(string returnTo) => $"/api/auth/google/start?returnTo={Uri.EscapeDataString(returnTo)}";

    /// <summary>Starts a sign-in as the app does, and returns the address at Google that the browser was sent to.</summary>
    static async Task<Uri> StartSignIn(HttpClient browser, string returnTo = "/")
    {
        var start = await browser.GetAsync(StartPath(returnTo));
        Assert.Equal(HttpStatusCode.Redirect, start.StatusCode);
        return start.Headers.Location!;
    }

    /// <summary>Google's reply to the sign-in started at <paramref name="google"/>, such as code=… or error=access_denied.</summary>
    static Task<HttpResponseMessage> Reply(HttpClient browser, Uri google, string query) =>
        browser.GetAsync($"/signin-google?{query}&state={Uri.EscapeDataString(QueryHelpers.ParseQuery(google.Query)["state"]!)}");

    static async Task<HttpResponseMessage> SignIn(HttpClient browser, string account = GoogleAccount, string returnTo = "/") =>
        await Reply(browser, await StartSignIn(browser, returnTo), $"code={account}");

    async Task<HttpClient> SignedIn(string account = GoogleAccount)
    {
        var browser = Browser();
        Assert.Equal(HttpStatusCode.Redirect, (await SignIn(browser, account)).StatusCode);
        return browser;
    }

    static SetCookieHeaderValue[] CookiesSet(HttpResponseMessage response) =>
        response.Headers.TryGetValues("Set-Cookie", out var values) ? SetCookieHeaderValue.ParseList(values.ToList()).ToArray() : [];

    static string SessionToken(HttpResponseMessage response) =>
        CookiesSet(response).Single(c => c.Name == Sessions.CookieName).Value.ToString();

    async Task<T> Database<T>(Func<OrionDb, Task<T>> read)
    {
        using var scope = factory.Services.CreateScope();
        return await read(scope.ServiceProvider.GetRequiredService<OrionDb>());
    }

    static async Task<string?> ErrorOf(HttpResponseMessage response) =>
        (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("error").GetString();

    [Fact]
    public async Task Signing_in_with_Google_makes_a_Member_and_returns_to_where_the_person_was()
    {
        var browser = Browser();

        var reply = await SignIn(browser, returnTo: "/?from=me");

        Assert.Equal(HttpStatusCode.Redirect, reply.StatusCode);
        Assert.Equal("/?from=me", reply.Headers.Location!.OriginalString);
        Assert.Equal("member", (await browser.GetFromJsonAsync<JsonElement>("/api/me")).GetProperty("role").GetString());
    }

    [Fact]
    public async Task Signing_in_again_with_the_same_Google_account_uses_the_same_account()
    {
        await SignedIn();
        await SignedIn();
        await SignedIn("google-account-2");

        Assert.Equal(2, await Database(db => db.Accounts.CountAsync()));
        Assert.Equal(3, await Database(db => db.Sessions.CountAsync()));
    }

    [Fact]
    public async Task Two_first_sign_ins_at_once_with_one_Google_account_both_sign_in_to_one_account()
    {
        for (var round = 0; round < 10; round++)
        {
            var account = $"google-account-at-once-{round}";
            HttpClient[] browsers = [Browser(), Browser()];
            var started = await Task.WhenAll(browsers.Select(b => StartSignIn(b)));

            var replies = await Task.WhenAll(browsers.Select((b, i) => Reply(b, started[i], $"code={account}")));

            Assert.All(replies, reply => Assert.Equal("/", reply.Headers.Location!.OriginalString));
            Assert.Equal(1, await Database(db => db.SignInMethods.CountAsync(m => m.Subject == account)));
        }
        Assert.Equal(10, await Database(db => db.Accounts.CountAsync()));
        Assert.Equal(20, await Database(db => db.Sessions.CountAsync()));
    }

    [Fact]
    public async Task The_session_is_an_HttpOnly_Secure_Lax_Host_cookie_that_lasts_30_days_from_signing_in()
    {
        var reply = await SignIn(Browser());

        var cookie = CookiesSet(reply).Single(c => c.Name == Sessions.CookieName);
        Assert.True(cookie.HttpOnly);
        Assert.True(cookie.Secure);
        Assert.Equal(Microsoft.Net.Http.Headers.SameSiteMode.Lax, cookie.SameSite);
        Assert.Equal("/", cookie.Path.ToString());
        Assert.Null(cookie.Domain.Value);
        Assert.InRange(cookie.Expires!.Value - DateTimeOffset.UtcNow, TimeSpan.FromDays(30) - TimeSpan.FromMinutes(1), TimeSpan.FromDays(30));
        var session = await Database(db => db.Sessions.SingleAsync());
        Assert.Equal(TimeSpan.FromDays(30), session.ExpiresAt - session.CreatedAt);
    }

    [Fact]
    public async Task No_temporary_sign_in_cookie_is_set_only_Googles_short_check_and_the_session()
    {
        var browser = Browser();
        var start = await browser.GetAsync(StartPath("/"));
        var reply = await Reply(browser, start.Headers.Location!, $"code={GoogleAccount}");

        // The correlation cookie checks the reply belongs to the browser that started; it holds no personal data.
        Assert.All(CookiesSet(start), c => Assert.StartsWith(".AspNetCore.Correlation.", c.Name.ToString()));
        Assert.All(CookiesSet(reply).Where(c => c.Name != Sessions.CookieName), c =>
        {
            Assert.StartsWith(".AspNetCore.Correlation.", c.Name.ToString());
            Assert.True(c.Expires < DateTimeOffset.UtcNow);
        });
        Assert.Single(CookiesSet(reply), c => c.Name == Sessions.CookieName);
    }

    [Fact]
    public async Task Return_addresses_are_built_from_the_site_address_not_from_forwarded_headers()
    {
        // Reached at another address, as Render's own, with headers a caller chose.
        var elsewhere = factory.CreateClient(new WebApplicationFactoryClientOptions { AllowAutoRedirect = false, BaseAddress = new Uri("http://api.example") });
        using var request = new HttpRequestMessage(HttpMethod.Get, StartPath("/"));
        request.Headers.Add("X-Forwarded-Host", "attacker.example");
        request.Headers.Add("X-Forwarded-Proto", "http");

        var google = (await elsewhere.SendAsync(request)).Headers.Location!;

        var query = QueryHelpers.ParseQuery(google.Query);
        Assert.StartsWith("https://accounts.google.com/", google.ToString());
        Assert.Equal($"{ApiFactory.SiteAddress}/signin-google", query["redirect_uri"]);
        // The account number only: not the name or email address.
        Assert.Equal("openid", query["scope"]);
    }

    [Theory]
    [InlineData("https://attacker.example/")]
    [InlineData("//attacker.example/")]
    [InlineData("/\\attacker.example/")]
    [InlineData("/\t/attacker.example/")]
    [InlineData("attacker.example")]
    [InlineData("")]
    public async Task ReturnTo_accepts_only_paths_on_our_site(string returnTo)
    {
        var start = await Browser().GetAsync(StartPath(returnTo));

        Assert.Equal(HttpStatusCode.BadRequest, start.StatusCode);
    }

    [Fact]
    public async Task Only_Google_is_offered_until_Microsoft_is_registered()
    {
        var start = await Browser().GetAsync("/api/auth/microsoft/start?returnTo=%2F");

        Assert.Equal(HttpStatusCode.NotFound, start.StatusCode);
    }

    [Fact]
    public async Task Cancelling_at_Google_returns_to_the_app_which_says_so()
    {
        var browser = Browser();

        var reply = await Reply(browser, await StartSignIn(browser, "/?from=me"), "error=access_denied");

        Assert.Equal("/?from=me&signin=cancelled", reply.Headers.Location!.OriginalString);
        Assert.Equal(0, await Database(db => db.Accounts.CountAsync()));
    }

    [Fact]
    public async Task A_failed_sign_in_returns_to_the_app_which_says_so_and_signs_nobody_in()
    {
        var browser = Browser();

        var reply = await Reply(browser, await StartSignIn(browser, "/?from=me"), $"code={FakeGoogle.Refused}");

        Assert.Equal("/?from=me&signin=failed", reply.Headers.Location!.OriginalString);
        Assert.DoesNotContain(CookiesSet(reply), c => c.Name == Sessions.CookieName);
        Assert.Equal(0, await Database(db => db.Accounts.CountAsync()));
    }

    [Fact]
    public async Task A_reply_from_a_browser_that_did_not_start_the_sign_in_is_refused()
    {
        var google = await StartSignIn(Browser(), "/?from=me");

        var reply = await Reply(Browser(), google, $"code={GoogleAccount}");

        Assert.Equal("/?from=me&signin=failed", reply.Headers.Location!.OriginalString);
        Assert.Equal(0, await Database(db => db.Accounts.CountAsync()));
    }

    [Fact]
    public async Task Starting_a_sign_in_and_the_reply_are_rate_limited()
    {
        using var limited = factory.WithWebHostBuilder(builder => builder.UseSetting("RateLimits:SignInPerMinute", "1"));
        var browser = Browser(limited);

        var google = await StartSignIn(browser, "/?from=me");
        var secondStart = await browser.GetAsync(StartPath("/?from=me"));
        var reply = await Reply(browser, google, $"code={GoogleAccount}");
        var secondReply = await Reply(browser, google, $"code={GoogleAccount}");

        // A refused request returns to the app, which says sign-in did not work.
        Assert.Equal("/?signin=failed", secondStart.Headers.Location!.OriginalString);
        Assert.Equal("/?from=me", reply.Headers.Location!.OriginalString);
        Assert.Equal("/?signin=failed", secondReply.Headers.Location!.OriginalString);
    }

    [Fact]
    public async Task Without_a_session_the_API_asks_to_sign_in()
    {
        var me = await Browser().GetAsync("/api/me");

        Assert.Equal(HttpStatusCode.Unauthorized, me.StatusCode);
        Assert.Equal("signed-out", await ErrorOf(me));
    }

    [Fact]
    public async Task An_expired_session_is_refused_deleted_and_the_app_is_told_it_ended()
    {
        var browser = await SignedIn();
        await Database(db => db.Sessions.ExecuteUpdateAsync(s => s.SetProperty(x => x.ExpiresAt, DateTime.UtcNow.AddSeconds(-1))));

        var me = await browser.GetAsync("/api/me");

        Assert.Equal(HttpStatusCode.Unauthorized, me.StatusCode);
        Assert.Equal("session-ended", await ErrorOf(me));
        Assert.Equal(0, await Database(db => db.Sessions.CountAsync()));
        Assert.Single(CookiesSet(me), c => c.Name == Sessions.CookieName && c.Expires < DateTimeOffset.UtcNow);
    }

    [Fact]
    public async Task Signing_out_ends_the_session_on_the_server()
    {
        var browser = Browser();
        var token = SessionToken(await SignIn(browser));

        var signOut = await browser.DeleteAsync("/api/auth/session");

        Assert.Equal(HttpStatusCode.NoContent, signOut.StatusCode);
        Assert.Equal(0, await Database(db => db.Sessions.CountAsync()));
        // The old cookie, kept by someone, no longer works.
        using var replay = new HttpRequestMessage(HttpMethod.Get, "/api/me");
        replay.Headers.Add("Cookie", $"{Sessions.CookieName}={token}");
        Assert.Equal(HttpStatusCode.Unauthorized, (await Browser().SendAsync(replay)).StatusCode);
    }

    [Fact]
    public async Task Deleting_the_account_removes_it_and_its_sessions_and_its_waiting_changes_stay_without_an_author()
    {
        var browser = await SignedIn();
        var added = await (await browser.PostAsJsonAsync("/api/facilities", NewWater())).Content.ReadFromJsonAsync<JsonElement>();
        // Who sent a change is recorded from #326; here it is set directly.
        var account = await Database(db => db.Accounts.SingleAsync());
        await Database(db => db.LastingChanges.ExecuteUpdateAsync(c => c.SetProperty(x => x.AuthorAccountId, account.Id)));

        var deleted = await browser.DeleteAsync("/api/me");

        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
        Assert.Equal(0, await Database(db => db.Accounts.CountAsync()));
        Assert.Equal(0, await Database(db => db.SignInMethods.CountAsync()));
        Assert.Equal(0, await Database(db => db.Sessions.CountAsync()));
        var change = await Database(db => db.LastingChanges.SingleAsync());
        Assert.Equal(LastingChange.Waiting, change.Status);
        Assert.Null(change.AuthorAccountId);
        Assert.Equal(Text(added, "id"), Text(Assert.Single(await List()), "id"));
        Assert.Equal(HttpStatusCode.Unauthorized, (await browser.GetAsync("/api/me")).StatusCode);
    }

    [Fact]
    public async Task Another_site_cannot_sign_out_or_delete_the_account()
    {
        var browser = await SignedIn();
        using var delete = new HttpRequestMessage(HttpMethod.Delete, "/api/me");
        delete.Headers.Add("Origin", "https://attacker.example");
        using var signOut = new HttpRequestMessage(HttpMethod.Delete, "/api/auth/session");
        signOut.Headers.Add("Origin", "https://attacker.example");

        Assert.Equal(HttpStatusCode.Forbidden, (await browser.SendAsync(delete)).StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, (await browser.SendAsync(signOut)).StatusCode);
        Assert.Equal(1, await Database(db => db.Sessions.CountAsync()));
    }

    [Fact]
    public async Task The_database_keeps_only_a_hash_of_the_session_and_nothing_else_Google_sent_and_nothing_is_logged()
    {
        var logs = new CapturedLogs();
        using var logged = factory.WithWebHostBuilder(builder => builder.ConfigureLogging(logging => logging
            .AddProvider(logs).AddFilter<CapturedLogs>(null, LogLevel.Trace)));
        var browser = Browser(logged);

        var token = SessionToken(await SignIn(browser));
        await browser.GetAsync("/api/me");

        var stored = await Database(async db =>
        {
            var tables = await db.Database.SqlQueryRaw<string>("""SELECT table_name AS "Value" FROM information_schema.tables WHERE table_schema = 'public'""").ToListAsync();
            var rows = new StringBuilder();
            // The table names come from the database itself, not from any request.
#pragma warning disable EF1002
            foreach (var table in tables)
                rows.Append(await db.Database.SqlQueryRaw<string>($"""SELECT COALESCE(json_agg(t)::text, '') AS "Value" FROM "{table}" t""").SingleAsync());
#pragma warning restore EF1002
            return rows.ToString();
        });
        Assert.DoesNotContain(token, stored);
        Assert.Contains(Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(token))), stored);
        Assert.Contains(GoogleAccount, stored);
        string[] personal = [FakeGoogle.Name, FakeGoogle.Email, FakeGoogle.Photo];
        Assert.All(personal, value => Assert.DoesNotContain(value, stored));
        Assert.NotEmpty(logs.Messages);
        Assert.All(personal.Append(token), value => Assert.DoesNotContain(logs.Messages, m => m.Contains(value)));
    }

    [Fact]
    public async Task Quick_updates_confirmations_and_thanks_store_no_account_even_when_signed_in()
    {
        var browser = await SignedIn();
        var id = Text(await Add(NewWater()), "id");

        using var report = new HttpRequestMessage(HttpMethod.Patch, $"/api/facilities/{id}/state") { Content = JsonContent.Create(Working) };
        report.Headers.TryAddWithoutValidation("If-Match", "\"1\"");
        var reported = await browser.SendAsync(report);
        var version = Number((await reported.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("state"), "reportVersion");
        var confirmed = await browser.PostAsJsonAsync($"/api/facilities/{id}/confirmations", new { reportVersion = version, browserKey = new string('a', 64) });
        var thanked = await browser.PostAsync($"/api/facilities/{id}/reports/{version}/thanks", null);

        Assert.Equal(HttpStatusCode.OK, reported.StatusCode);
        Assert.Equal(HttpStatusCode.OK, confirmed.StatusCode);
        Assert.Equal(HttpStatusCode.NoContent, thanked.StatusCode);
        // Their tables have no place for an account (ADR 0003), and no lasting change gained an author.
        var model = await Database(db => Task.FromResult(db.Model));
        Assert.All(new[] { typeof(FacilityEvent), typeof(Confirmation), typeof(ReportCount) }, type =>
            Assert.DoesNotContain(model.FindEntityType(type)!.GetForeignKeys(), key => key.PrincipalEntityType.ClrType == typeof(Account)));
        Assert.Equal(0, await Database(db => db.LastingChanges.CountAsync(c => c.AuthorAccountId != null)));
    }

    [Fact]
    public void The_API_does_not_start_without_the_Google_settings()
    {
        using var blank = factory.WithWebHostBuilder(builder => builder.UseSetting("Authentication:Google:ClientSecret", ""));

        var error = Assert.ThrowsAny<Exception>(() => blank.CreateClient());
        Assert.Contains("Authentication:Google:ClientSecret", error.ToString());
    }
}

/// <summary>Every message the API logs, at every level.</summary>
public sealed class CapturedLogs : ILoggerProvider
{
    readonly List<string> messages = [];

    public IReadOnlyList<string> Messages
    {
        get { lock (messages) return [.. messages]; }
    }

    public ILogger CreateLogger(string category) => new Logger(this);
    public void Dispose() { }

    sealed class Logger(CapturedLogs logs) : ILogger
    {
        public IDisposable? BeginScope<TState>(TState state) where TState : notnull => null;
        public bool IsEnabled(LogLevel level) => true;
        public void Log<TState>(LogLevel level, EventId id, TState state, Exception? error, Func<TState, Exception?, string> format)
        {
            lock (logs.messages) logs.messages.Add($"{format(state, error)} {error}");
        }
    }
}
