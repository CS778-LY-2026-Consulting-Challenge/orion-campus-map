using System.Diagnostics.CodeAnalysis;
using System.Security.Claims;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Authentication.Google;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.EntityFrameworkCore;
using Npgsql;
using Orion.Api.Facilities;

namespace Orion.Api.Accounts;

public record MeResponse(string Role);

/// <summary>
/// Signing in with Google, signing out and deleting the account (#325).
/// Microsoft follows once it is registered (#323). The API talks to Google
/// itself, so no company's script runs on our page.
/// </summary>
public static class AccountEndpoints
{
    public const string SignedIn = "signed-in";
    public const string SignInPolicy = "sign-in";
    /// <summary>Where Google sends its reply: on our site, forwarded here by the Worker or by Vite.</summary>
    public static readonly PathString GoogleReply = "/signin-google";

    /// <summary>The companies people sign in with, by the name in /api/auth/{provider}/start.</summary>
    static readonly Dictionary<string, string> Providers = new() { ["google"] = GoogleDefaults.AuthenticationScheme };

    public static void AddSignIn(this WebApplicationBuilder builder)
    {
        var clientId = builder.Configuration["Authentication:Google:ClientId"];
        var clientSecret = builder.Configuration["Authentication:Google:ClientSecret"];
        if (string.IsNullOrWhiteSpace(clientId) || string.IsNullOrWhiteSpace(clientSecret))
            throw new InvalidOperationException("Set Authentication:Google:ClientId and Authentication:Google:ClientSecret. See README.md.");

        builder.Services.AddAuthentication()
            .AddScheme<AuthenticationSchemeOptions, SessionHandler>(Sessions.Scheme, null)
            .AddGoogle(options =>
            {
                options.ClientId = clientId;
                options.ClientSecret = clientSecret;
                options.CallbackPath = GoogleReply;
                // The account number only. Google's handler asks for the name and email by default.
                options.Scope.Clear();
                options.Scope.Add("openid");
                options.Events.OnTicketReceived = context => Complete(context, "google");
                options.Events.OnAccessDenied = context => Return(context, context.ReturnUrl, "cancelled");
                options.Events.OnRemoteFailure = context => Return(context, context.Properties?.RedirectUri, "failed");
            });
        builder.Services.AddAuthorizationBuilder()
            .AddPolicy(SignedIn, policy => policy.AddAuthenticationSchemes(Sessions.Scheme).RequireAuthenticatedUser());
    }

    public static void MapAccountEndpoints(this WebApplication app)
    {
        app.MapGet("/api/auth/{provider}/start", Start).RequireRateLimiting(SignInPolicy);
        app.MapDelete("/api/auth/session", SignOut);
        app.MapGet("/api/me", Me).RequireAuthorization(SignedIn);
        app.MapDelete("/api/me", DeleteAccount).RequireAuthorization(SignedIn);
    }

    /// <summary>Whether a request starts a sign-in or is a company's reply. Both are rate-limited, and a refusal returns to the app.</summary>
    public static bool IsSignIn(PathString path) => path.StartsWithSegments("/api/auth") || path.StartsWithSegments(GoogleReply);

    /// <summary>Goes to the company. It returns to <paramref name="returnTo"/>, a path on our site, never another site.</summary>
    static IResult Start(string provider, string? returnTo)
    {
        if (!Providers.TryGetValue(provider, out var scheme))
            return FacilityEndpoints.Error(StatusCodes.Status404NotFound, "not-found", "That way to sign in does not exist.");
        if (!IsPathOnSite(returnTo))
            return FacilityEndpoints.Error(StatusCodes.Status400BadRequest, "invalid", "returnTo must be a path on this site, such as /.");
        return Results.Challenge(new AuthenticationProperties { RedirectUri = returnTo }, [scheme]);
    }

    /// <summary>A path such as /?x=1. Not //host or /\host, which browsers read as another site, nor a full address.</summary>
    static bool IsPathOnSite([NotNullWhen(true)] string? path) =>
        path is ['/', ..] && !path.StartsWith("//", StringComparison.Ordinal) && !path.StartsWith("/\\", StringComparison.Ordinal) && !path.Any(char.IsControl);

    /// <summary>
    /// The company's reply was checked. Finds or makes the account, starts a
    /// session and returns to the app. Answering here means the handler never
    /// writes its temporary sign-in cookie. Only the account number is read:
    /// nothing else the company sent is kept or logged.
    /// </summary>
    static async Task Complete(TicketReceivedContext context, string provider)
    {
        var http = context.HttpContext;
        var db = http.RequestServices.GetRequiredService<OrionDb>();
        var now = http.RequestServices.GetRequiredService<TimeProvider>().GetUtcNow().UtcDateTime;
        var subject = context.Principal?.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? throw new InvalidOperationException("The sign-in reply had no account number.");

        Task<Account?> Find() => db.SignInMethods.Where(m => m.Provider == provider && m.Subject == subject).Select(m => m.Account).SingleOrDefaultAsync(http.RequestAborted);
        var account = await Find();
        if (account is null)
        {
            account = new Account { Id = Guid.NewGuid(), CreatedAt = now, LastSignInAt = now };
            db.SignInMethods.Add(new SignInMethod { Provider = provider, Subject = subject, Account = account, AddedAt = now });
            try
            {
                await db.SaveChangesAsync(http.RequestAborted);
            }
            catch (DbUpdateException error) when (error.InnerException is PostgresException { SqlState: PostgresErrorCodes.UniqueViolation, ConstraintName: "PK_SignInMethods" })
            {
                // A first sign-in with the same account, such as on another phone, made the account just now: use it.
                db.ChangeTracker.Clear();
                account = (await Find())!;
            }
        }
        account.LastSignInAt = now;
        Sessions.Start(http, db, account, now);
        await db.SaveChangesAsync(http.RequestAborted);

        http.Response.Redirect(context.ReturnUri!);
        context.HandleResponse();
    }

    /// <summary>Returns to the app after a cancelled or failed sign-in, which says so. The map still works.</summary>
    static Task Return(HandleRequestContext<RemoteAuthenticationOptions> context, string? returnTo, string result)
    {
        context.Response.Redirect(QueryHelpers.AddQueryString(returnTo ?? "/", "signin", result));
        context.HandleResponse();
        return Task.CompletedTask;
    }

    static MeResponse Me(ClaimsPrincipal user) => new(user.FindFirstValue(ClaimTypes.Role)!);

    /// <summary>Ends the session even when it already ended, so the browser always forgets it.</summary>
    static async Task<IResult> SignOut(HttpContext http, OrionDb db, CancellationToken cancel)
    {
        await Sessions.End(http, db, cancel);
        return Results.NoContent();
    }

    /// <summary>
    /// Deletes the account with its ways to sign in and its sessions. Its
    /// waiting changes stay in the queue, without an author, and the map does
    /// not change.
    /// </summary>
    static async Task<IResult> DeleteAccount(ClaimsPrincipal user, HttpContext http, OrionDb db, CancellationToken cancel)
    {
        var id = Sessions.AccountId(user);
        await db.Accounts.Where(a => a.Id == id).ExecuteDeleteAsync(cancel);
        Sessions.Forget(http);
        return Results.NoContent();
    }
}
