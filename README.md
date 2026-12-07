# Orion Campus Map

React frontend and C# ASP.NET Core API starter. The app reads University map data from the MapsIndoors source while it runs (#80 records the permission); no University map data or database is stored in the repository.

**Live app:** https://cs778-ly-2026-consulting-challenge.github.io/orion-campus-map/ , deployed from `main` on every merge by `.github/workflows/pages.yml`.

**Preview:** https://cs778-ly-2026-consulting-challenge.github.io/orion-campus-map/preview/ , the unmerged `goal/3d-diorama` branch (the 3D diorama with day/night, weather and building styles), built by the same workflow. Pushing to that branch does not update it; run "Deploy to GitHub Pages" from the Actions tab to refresh it. The preview is removed once the branch is merged or dropped.

## Run locally

Install Node.js compatible with Vite and the .NET 10 SDK. Open two terminals from the repository root:

```powershell
dotnet run --project api/Orion.Api --no-launch-profile --urls http://localhost:5216
```

```powershell
cd web
npm ci
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). The API listens on `http://localhost:5216`; Vite forwards `/api` requests to it during development. Check the API directly at `http://localhost:5216/api/health`.

### Open on a phone

On one laptop connected to the same trusted Wi-Fi as the phone, run the API as above and start the web server with `npm run dev:phone` from `web/`. Find the laptop's Wi-Fi IPv4 address with `ipconfig` on Windows or `ipconfig getifaddr en0` on macOS, then open `http://<laptop-ip>:5173` on the phone (use the port Vite prints if it differs). Allow Node.js through the laptop firewall on **private networks** if prompted. Vite forwards `/api` to the API on the laptop, so the API and any future database can stay bound to localhost. If the network blocks device-to-device traffic, use a private hotspot. Use synthetic data until the team's map-data permission is recorded. Stop the dev servers when testing ends.

## Checks

```powershell
dotnet build api/Orion.Api/Orion.Api.csproj
dotnet format api/Orion.Api/Orion.Api.csproj --verify-no-changes
cd web
npm run typecheck
npm run lint
npm test
npm run build
```

Pull requests run these checks in one read-only GitHub Actions job. The workflow does not deploy or upload build artifacts. It cancels an older run when the same pull request gets a new commit.

Read [How the app works](docs/guides/app-architecture.md) for the frontend, API, backend and database flow. Before connecting real University map data or publishing the app, record the source and permission required by [the release plan](docs/research/2026-11-29-release-plan-proposal.md).
