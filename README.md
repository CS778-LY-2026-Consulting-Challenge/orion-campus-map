# Orion Campus Map

React frontend and C# ASP.NET Core API starter. The app reads University map data from the MapsIndoors source while it runs (#80 records the permission); no University map data or database is stored in the repository.

**Live app:** https://orion-campus-map.orion-campus.workers.dev , deployed from `main` on every merge by `.github/workflows/cloudflare.yml`. Each pull request gets a preview at `https://pr-<number>-orion-campus-map.orion-campus.workers.dev`, which shows the map but cannot save. The old GitHub Pages address sends people to the new one.

## Run locally

Install Node.js compatible with Vite and the .NET 10 SDK.

The API needs four secrets: a PostgreSQL connection string, a team passphrase for undo, and the client ID and secret of Orion's Google sign-in registration (#323). Ask the backend owner for the development database's string (never the production one) and for the Google values. Store them once with user secrets, which keep them outside the repository. Use single quotes, and the key=value form that Npgsql reads, not a `postgresql://` URL. Any passphrase works locally. Without the Google values, any placeholder lets the API start; only signing in then fails:

```powershell
dotnet user-secrets set 'ConnectionStrings:Orion' 'Host=<host>;Database=<database>;Username=<user>;Password=<password>;SSL Mode=VerifyFull' --project api/Orion.Api
dotnet user-secrets set 'Team:Passphrase' '<any local passphrase>' --project api/Orion.Api
dotnet user-secrets set 'Authentication:Google:ClientId' '<client ID>' --project api/Orion.Api
dotnet user-secrets set 'Authentication:Google:ClientSecret' '<client secret>' --project api/Orion.Api
```

Sign in at `http://localhost:5173`, the return address registered for development; Google refuses a laptop's network address, so sign-in cannot be tried on a phone through `npm run dev:phone`. While the registration is in Testing, only its test users can sign in. Use Chrome or Firefox on the laptop: the session cookie is `Secure`, and Safari may not keep a `Secure` cookie from plain `http://localhost`.

Then open two terminals from the repository root. The API reads user secrets only in the Development environment, and creates or updates its tables when it starts:

```powershell
$env:ASPNETCORE_ENVIRONMENT = 'Development'
dotnet run --project api/Orion.Api --no-launch-profile --urls http://localhost:5216
```

On macOS or Linux, run `ASPNETCORE_ENVIRONMENT=Development dotnet run --project api/Orion.Api --no-launch-profile --urls http://localhost:5216`.

```powershell
cd web
npm ci
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). The API listens on `http://localhost:5216`; Vite forwards `/api` requests to it during development. Check the API directly at `http://localhost:5216/api/health`, and its database connection at `http://localhost:5216/api/health/database`.

### Open on a phone

On one laptop connected to the same trusted Wi-Fi as the phone, run the API as above and start the web server with `npm run dev:phone` from `web/`. Find the laptop's Wi-Fi IPv4 address with `ipconfig` on Windows or `ipconfig getifaddr en0` on macOS, then open `http://<laptop-ip>:5173` on the phone (use the port Vite prints if it differs). Allow Node.js through the laptop firewall on **private networks** if prompted. Vite forwards `/api` to the API on the laptop, so the API and any future database can stay bound to localhost. If the network blocks device-to-device traffic, use a private hotspot. Use synthetic data until the team's map-data permission is recorded. Stop the dev servers when testing ends.

## Checks

```powershell
dotnet build api/Orion.Api.Tests/Orion.Api.Tests.csproj
dotnet format api/Orion.Api/Orion.Api.csproj --verify-no-changes
dotnet format api/Orion.Api.Tests/Orion.Api.Tests.csproj --verify-no-changes
dotnet test api/Orion.Api.Tests/Orion.Api.Tests.csproj
cd web
npm run typecheck
npm run lint
npm test
npm run build
```

The API tests create their own database for each run, empty it before each test and drop it at the end, so they never change a database anyone else uses. They need a PostgreSQL connection whose role can create databases. Locally, store it as `dotnet user-secrets set 'ConnectionStrings:OrionTest' '<connection string>' --project api/Orion.Api`; the development connection works, because the tests only connect with it to create and drop theirs.

Pull requests run these checks in one read-only GitHub Actions job, with a throwaway PostgreSQL for the API tests. The workflow does not deploy or upload build artifacts. It cancels an older run when the same pull request gets a new commit.

Read [How the app works](docs/guides/app-architecture.md) for the frontend, API, backend and database flow. Before connecting real University map data or publishing the app, record the source and permission required by [the release plan](docs/research/2026-11-29-release-plan-proposal.md).
