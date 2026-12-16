namespace Orion.Api.Accounts;

// Optional accounts (ADR 0003, design in docs/design/2026-12-15-sign-in-and-roles.md).
// An account holds the company's account number, a role and dates. Never a
// name, email address or photo from Google or Microsoft (L-AC09).

/// <summary>Someone who signed in. Everyone who signs in is a Member until an Admin invites them (#326).</summary>
public class Account
{
    public const string Member = "member";

    public Guid Id { get; set; }
    /// <summary>member, volunteer or admin.</summary>
    public string Role { get; set; } = Member;
    public DateTime CreatedAt { get; set; }
    public DateTime LastSignInAt { get; set; }
}

/// <summary>A way to sign in to an account: a company and the account number it gives for the person.</summary>
public class SignInMethod
{
    /// <summary>google, or microsoft once it is registered.</summary>
    public required string Provider { get; set; }
    /// <summary>The company's account number for the person (Google's <c>sub</c>).</summary>
    public required string Subject { get; set; }
    public Guid AccountId { get; set; }
    public Account Account { get; set; } = null!;
    public DateTime AddedAt { get; set; }
}

/// <summary>A signed-in browser. Only the SHA-256 hash of its token is kept; the token is in the browser's cookie.</summary>
public class Session
{
    public required byte[] TokenHash { get; set; }
    public Guid AccountId { get; set; }
    public Account Account { get; set; } = null!;
    public DateTime CreatedAt { get; set; }
    /// <summary>Fixed when the session starts: using the app does not make it longer.</summary>
    public DateTime ExpiresAt { get; set; }
}
