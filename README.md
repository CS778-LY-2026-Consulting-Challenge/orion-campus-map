# Orion Campus Map

React frontend and C# ASP.NET Core API starter. The building shown by the app is synthetic demonstration data. No University map data or database is included.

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

## Checks

```powershell
dotnet build api/Orion.Api/Orion.Api.csproj
dotnet format api/Orion.Api/Orion.Api.csproj --verify-no-changes
cd web
npm run typecheck
npm run lint
npm run build
```

Read [How the app works](docs/guides/app-architecture.md) for the frontend, API, backend and database flow. Before connecting real University map data or publishing the app, record the source and permission required by [the release plan](docs/research/2026-11-29-release-plan-proposal.md).
