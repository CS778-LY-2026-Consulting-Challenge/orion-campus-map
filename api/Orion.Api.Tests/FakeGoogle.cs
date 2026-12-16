using System.Net;
using System.Net.Http.Json;
using Microsoft.AspNetCore.Authentication.Google;
using Microsoft.AspNetCore.WebUtilities;

namespace Orion.Api.Tests;

/// <summary>
/// Google's token and user information endpoints, with made-up replies. The
/// code in a test's reply is the account number Google gives back; the code
/// "refused" is refused. The reply also holds a made-up name, email address
/// and photo, which the API must not keep or log.
/// </summary>
public class FakeGoogle : HttpMessageHandler
{
    public const string Name = "Made-up Person";
    public const string Email = "made.up.person@example.com";
    public const string Photo = "https://example.com/made-up-photo.png";
    public const string Refused = "refused";

    protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancel)
    {
        if (request.RequestUri == new Uri(GoogleDefaults.TokenEndpoint))
        {
            var form = QueryHelpers.ParseQuery(await request.Content!.ReadAsStringAsync(cancel));
            // Google accepts only the return address that was registered.
            if (form["code"] == Refused || form["redirect_uri"] != $"{ApiFactory.SiteAddress}/signin-google")
                return new HttpResponseMessage(HttpStatusCode.BadRequest) { Content = JsonContent.Create(new { error = "invalid_grant" }) };
            return Json(new { access_token = form["code"].ToString(), token_type = "Bearer", expires_in = 3600 });
        }
        if (request.RequestUri == new Uri(GoogleDefaults.UserInformationEndpoint))
            return Json(new { sub = request.Headers.Authorization!.Parameter, name = Name, email = Email, picture = Photo });
        throw new InvalidOperationException($"The tests do not contact {request.RequestUri}.");
    }

    static HttpResponseMessage Json(object body) => new(HttpStatusCode.OK) { Content = JsonContent.Create(body) };
}
