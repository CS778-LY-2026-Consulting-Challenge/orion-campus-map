using System.Net;
using System.Security.Cryptography;
using System.Text;

namespace Orion.Api;

/// <summary>
/// The web app's site (#324). A Cloudflare Worker serves the web app and
/// forwards <c>/api/…</c> to this API, so the browser sees one site.
/// </summary>
public static class Site
{
    /// <summary>The caller's own address, which the Worker takes from <c>CF-Connecting-IP</c>.</summary>
    public const string CallerAddressHeader = "X-Orion-Caller-Address";

    /// <summary>The secret shared with the Worker, sent with the caller's address.</summary>
    public const string ProxySecretHeader = "X-Orion-Proxy-Secret";

    /// <summary>
    /// Behind the Worker every request reaches the API from Cloudflare's servers,
    /// so without this every student would share one rate limit. The caller's
    /// address counts only when the shared secret matches, so nobody can choose
    /// their own. Requests that reach Render directly keep the address its proxy
    /// added.
    /// </summary>
    public static void UseCallerAddress(HttpContext http, string proxySecret)
    {
        // Hashing first makes both sides the same length, so the comparison
        // takes the same time whatever was sent.
        var given = SHA256.HashData(Encoding.UTF8.GetBytes(http.Request.Headers[ProxySecretHeader].ToString()));
        var expected = SHA256.HashData(Encoding.UTF8.GetBytes(proxySecret));
        if (CryptographicOperations.FixedTimeEquals(given, expected)
            && IPAddress.TryParse(http.Request.Headers[CallerAddressHeader].ToString(), out var caller))
            http.Connection.RemoteIpAddress = caller;
    }

    /// <summary>
    /// Answers as the site's address (Site:Address), whatever address the
    /// request reached: Render's, or Vite's on a phone. Return addresses for
    /// Google are built from it, never from headers a caller could choose.
    /// </summary>
    public static void AnswerAs(HttpContext http, Uri site)
    {
        http.Request.Scheme = site.Scheme;
        // Authority leaves out a default port, as the registered return addresses do.
        http.Request.Host = new HostString(site.Authority);
    }

    /// <summary>
    /// Whether a request may change something. Browsers send <c>Origin</c> with
    /// every change, so a change is accepted only from the site's own pages. A
    /// pull request's preview has its own address, so it can read but not save.
    /// </summary>
    public static bool MayChange(HttpRequest request, string siteOrigin) =>
        HttpMethods.IsGet(request.Method) || HttpMethods.IsHead(request.Method)
        || request.Headers.Origin.ToString() == siteOrigin;
}
