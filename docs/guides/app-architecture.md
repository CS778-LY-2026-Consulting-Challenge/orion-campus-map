# How the app works: web app, API and database

Orion has three parts: a web app that runs in the student's browser, an API that saves what students add and change, and a database behind the API. The University's map data never goes into the database: the web app reads it while it runs.

| Part | Code | Runs on | Job |
|---|---|---|---|
| Web app | `web/` (React, TypeScript, Vite) | GitHub Pages; the student's browser | Draws the campus map and the 3D buildings, shows the cards, gives directions, and sends updates to the API. |
| API | `api/Orion.Api/` (C#, ASP.NET Core) | Render, free tier | Checks each request, saves facilities and their states, holds lasting changes until the team checks them, and lets the team undo. |
| Database | Migrations in `api/Orion.Api/Migrations/` | Neon PostgreSQL, free tier | Keeps the added facilities, every update as an event, and the changes waiting for a check. |

## The web app

```text
web/src/
  App.tsx       the app: which screen, which building, which card is open
  app/          the shell: navigation, the welcome, the change into a building
  features/     the screens: explore, places and cards, add, filter, route, team, progress, contributions
  map/          the map module: the map adapter, the campus map, the 3D view, the walks
  api/          the client for our API (facilities.ts)
  shared/       the shared types (types.ts), icons and brand
  theme/        the design tokens
```

**Map data.** `map/adapter.ts` is the only place map data enters the app. It reads the University's read-only MapsIndoors data while the app runs (#80 records the permission), checks it with Zod and converts it to the shared types: buildings, floors, rooms, and the routing graph's paths and entrances. It leaves out childcare centres and floors with student accommodation. The browser keeps a copy for a day (`map/saved.ts`, IndexedDB), so the map opens quickly the next time. Nothing from MapsIndoors is stored in the repository or the database. [ADR 0001](../adr/0001-read-only-mapsindoors-data-through-an-adapter.md) proposes moving this reading into the API.

**The campus map** (`map/campus/`) is MapLibre on OpenFreeMap's OpenStreetMap tiles, with the University's buildings drawn on top. Zoomed out it becomes a globe in NASA's Blue Marble colours. Its credits name every source, including the University's data.

**The 3D view** (`map/floor3d/`) draws one building as a three.js diorama inside a MapLibre map, which keeps the camera and the gestures. 65 City Campus buildings open in 3D (`map/floor3d/diorama/styles.ts`).

**Directions** (`map/walking.ts`, `map/indoorRoute.ts`, `map/paths.ts`) follow the paths in the University's routing graph: outside between any two places, with nearby OpenStreetMap streets joined in, and inside a building between floors, by lift or stairs. The locate button asks for the student's position only when tapped, and the position never leaves the browser.

**Saving.** `api/facilities.ts` calls our API and checks each answer with Zod. It calls `/api` on its own site: in development Vite forwards it to the API on the same laptop, and on the live site a Cloudflare Worker (`web/worker/index.ts`) forwards it to the API on Render.

## The API and the database

The endpoints, the rules every request follows, the tables and the settings are in [Shared saving: API and database](shared-saving-api.md). In short:

- Students need no account. Anyone can report a facility's state, which shows at once. A new facility shows at once as Unconfirmed, and corrections, moves and removals wait until the team approves them (#305, #306). Facilities can be added on Kate Edger's floors only (`ShownFloors` in `appsettings.json`).
- Each update is saved as an event, so the team can see what changed and undo it. [ADR 0002](../adr/0002-facility-references-and-update-events.md) explains how rows refer to the map's rooms and how events are kept.
- The team's actions need the team passphrase for now. Optional sign-in, with roles for Volunteers and Admins, is planned in [ADR 0003](../adr/0003-optional-accounts-for-roles-and-saved-places.md) and [the sign-in design](../design/2026-12-15-sign-in-and-roles.md) (#322).
- Requests are limited per address, and the API applies its own migrations when it starts.

## Deploying

| What | Workflow | When |
|---|---|---|
| Web app to Cloudflare | `.github/workflows/cloudflare.yml` | Every merge to `main` that changes `web/`; each pull request that changes `web/` gets a read-only preview |
| Old GitHub Pages address | `.github/workflows/pages.yml` | Publishes a page that sends people to the new site, when the workflow changes |
| API to Render | `.github/workflows/deploy-api.yml` | Every merge to `main` that changes `api/Orion.Api/`; it waits until `/api/health` reports the new commit |
| Keep the API awake | `.github/workflows/keep-api-awake.yml` | Every 5 minutes from 6:45 am to 7 pm, New Zealand time, on weekdays (#335) |
| Checks on pull requests | `.github/workflows/pr-checks.yml` | Every pull request: lint, web tests and build, API build and tests |

Render's free service sleeps after 15 minutes without a request, and the next request waits about a minute. During campus hours the keep-awake workflow asks `/api/health` so that students rarely meet a sleeping API (GitHub may start a scheduled run late, or drop it, under load); outside them the API sleeps, which keeps it well inside Render's 750 free hours a month. Run the workflow by hand from the Actions tab to wake the API at other times, such as before a demo. `GET /api/health` also returns the deployed commit, to check that the API matches the web app.

## Day-to-day development

1. Store the API's secrets once with user secrets, and start the API, as the [README](../../README.md) says.
2. Start the web app from `web/` with `npm run dev`. Vite forwards `/api` to the API on `http://localhost:5216`.
3. Edit `web/src/` and the browser refreshes. Edit `api/Orion.Api/` and restart the API.
4. Run the checks in the README before opening a pull request. Merge to `main` only through a pull request with another person's approval.

Tests use made-up buildings, rooms and facilities, never University map data. Keep secrets out of the repository and out of `VITE_` variables, which are built into the web app.
