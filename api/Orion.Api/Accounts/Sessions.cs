using System.Buffers.Text;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Encodings.Web;
using Microsoft.AspNetCore.Authentication;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Options;
using Orion.Api.Facilities;

namespace Orion.Api.Accounts;

/// <summary>
/// Sessions, kept in a cookie that scripts cannot read. The browser sees one
/// site (#324), so it sends the cookie to /api by itself. The token is 32
/// random bytes; the database keeps only its SHA-256 hash.
/// </summary>
public static class Sessions
{
    public const string Scheme = "session";
    /// <summary><c>__Host-</c>: only this site, over HTTPS, at <c>/</c>, can set or receive it.</summary>
    public const string CookieName = "__Host-orion-session";
    /// <summary>From signing in, however much the app is used meanwhile.</summary>
    public static readonly TimeSpan MemberLifetime = TimeSpan.FromDays(30);

    public static byte[] Hash(string token) => SHA256.HashData(Encoding.UTF8.GetBytes(token));

    /// <summary>Starts a session for the account and sets its cookie. The caller saves.</summary>
    public static void Start(HttpContext http, OrionDb db, Account account, DateTime now)
    {
        var token = Base64Url.EncodeToString(RandomNumberGenerator.GetBytes(32));
        var expires = now + MemberLifetime;
        db.Sessions.Add(new Session { TokenHash = Hash(token), Account = account, CreatedAt = now, ExpiresAt = expires });
        http.Response.Cookies.Append(CookieName, token, Cookie(expires));
    }

    /// <summary>Ends this browser's session, on the server and in the browser.</summary>
    public static async Task End(HttpContext http, OrionDb db, CancellationToken cancel)
    {
        if (http.Request.Cookies[CookieName] is { } token)
        {
            var hash = Hash(token);
            await db.Sessions.Where(s => s.TokenHash == hash).ExecuteDeleteAsync(cancel);
        }
        Forget(http);
    }

    /// <summary>Deletes the cookie from the browser.</summary>
    public static void Forget(HttpContext http) => http.Response.Cookies.Delete(CookieName, Cookie(null));

    static CookieOptions Cookie(DateTime? expires) => new()
    {
        HttpOnly = true,
        Secure = true,
        SameSite = SameSiteMode.Lax,
        Path = "/",
        Expires = expires,
        IsEssential = true,
    };

    public static Guid AccountId(ClaimsPrincipal user) => Guid.Parse(user.FindFirstValue(ClaimTypes.NameIdentifier)!);
}

/// <summary>
/// Reads the session cookie, only for the requests that ask for an account.
/// No scheme is the default, so quick updates, confirmations and thanks never
/// read a session, even when one is sent (ADR 0003).
/// </summary>
public class SessionHandler(IOptionsMonitor<AuthenticationSchemeOptions> options, ILoggerFactory logger, UrlEncoder encoder, OrionDb db, TimeProvider clock)
    : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    protected override async Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        if (Request.Cookies[Sessions.CookieName] is not { } token) return AuthenticateResult.NoResult();
        var hash = Sessions.Hash(token);
        var now = clock.GetUtcNow().UtcDateTime;
        // The role is read on every request, so a change to it applies at once.
        var account = await db.Sessions.Where(s => s.TokenHash == hash && s.ExpiresAt > now).Select(s => s.Account).SingleOrDefaultAsync(Context.RequestAborted);
        if (account is null)
        {
            // An ended session is deleted when it is next sent; #329 deletes the others.
            await db.Sessions.Where(s => s.TokenHash == hash).ExecuteDeleteAsync(Context.RequestAborted);
            return AuthenticateResult.Fail("The session ended.");
        }
        var identity = new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, account.Id.ToString()), new Claim(ClaimTypes.Role, account.Role)], Scheme.Name);
        return AuthenticateResult.Success(new AuthenticationTicket(new ClaimsPrincipal(identity), Scheme.Name));
    }

    /// <summary>401 in the API's own form. A cookie whose session ended is deleted, and the app says the session ended.</summary>
    protected override Task HandleChallengeAsync(AuthenticationProperties properties)
    {
        if (!Request.Cookies.ContainsKey(Sessions.CookieName))
            return FacilityEndpoints.Error(StatusCodes.Status401Unauthorized, "signed-out", "Sign in first.").ExecuteAsync(Context);
        Sessions.Forget(Context);
        return FacilityEndpoints.Error(StatusCodes.Status401Unauthorized, "session-ended", "Your session ended. Sign in again.").ExecuteAsync(Context);
    }
}
