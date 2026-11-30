# Orion app: frontend, API, backend and database

## What each part does

| Part | Runs where | Job in Orion |
|---|---|---|
| Frontend (`web/`) | Student's browser | Draw the map and 3D view, show cards, collect clicks and form input. React handles the screen; TypeScript checks the code. |
| API | HTTP boundary between browser and server | Defines requests and responses, such as `GET /api/demo/buildings`. It is a contract, not a separate program or data store. |
| Backend (`api/Orion.Api/`) | Server process | Implements the API in C# with ASP.NET Core. Later it can check input, obtain approved map data, enforce permissions and save updates. |
| Database | Persistent storage, when added | Keeps facility records, state updates and undo history across server restarts and users. This starter has no database. |

The current demo follows this path:

```text
Browser → React → GET /api/demo/buildings → Vite development proxy
        → ASP.NET Core API → in-memory demo building → JSON response
        → schema validation in web/src/api/demo.ts → React building card
```

The Vite proxy exists only during local development. In deployment, the frontend and API need a planned same-origin arrangement or an explicit cross-origin policy. The backend currently returns one synthetic building. Restarting it does not lose anything important because nothing is being saved.

## A future real map request

When the team chooses a permitted source, the map adapter will request a building and convert the response to shared building, floor and room types. Validate external data at that boundary. The browser will render the approved geometry; the backend can fetch a protected source when credentials must stay on the server. API access alone does not grant permission to copy, store or publish map data.

The map module and shared types belong to the map workstream in #77 and #119. Coordinate their contract before replacing the demo endpoint. The 3D view needs usable floor and room geometry; reliable indoor navigation also needs walkable corridors, entrances and connections between floors.

## Handoff for #119

- `web/src/App.tsx` renders the placeholder and a demo building list. `web/src/api/demo.ts` fetches `/api/demo/buildings` and validates the response with Zod. The `DemoBuilding` type is only for this connection check; it is not the shared map model.
- `web/vite.config.ts` forwards `/api` to the local C# service on port 5216. `api/Orion.Api/Program.cs` serves one synthetic building and a health endpoint. No real campus data or persistence exists here.
- Agree the shared building, floor, room, facility and state types, plus the two map events (room or facility selected; location picked), with Zhongwei before both modules depend on them. #119 calls for these shared types to merge first.
- #79 still has to choose the pilot building and map source. After that decision and the required data permission, implement one adapter that validates the source at its entry point and reports invalid data clearly. Add a test for invalid data as #119 requires. Keep credentials on the server if the chosen source needs them.
- Replace the placeholder and demo building list only when the agreed types and adapter are ready. The demo endpoint does not establish the final API shape.

## A future shared update

```text
Student changes a state → React sends POST to API → backend validates it
→ database saves an update and its history → API returns the saved state
→ React shows the result; another student's browser can read it
```

The database choice, hosting, anonymous-update rules and team undo permissions are still decisions for #79 and research in #81. A database does not itself decide who may update or undo records; the backend must enforce those rules. Keep connection strings and protected API credentials on the server, outside the repository and outside `VITE_` variables.

## Day-to-day development

1. Start the C# API with `dotnet run --project api/Orion.Api --no-launch-profile --urls http://localhost:5216`.
2. Start the React dev server from `web/` with `npm run dev`.
3. Edit the screen in `web/src/`; the browser refreshes. Edit the API in `api/Orion.Api/`; restart the API process to use the new code.
4. Run the checks in the root README before opening a pull request. Merge to `main` only through a pull request with another person's approval.

The current demo is a connection check, not the Stage 1 map or a deployed release. The map source and permission must be settled before real campus data is used or published.
