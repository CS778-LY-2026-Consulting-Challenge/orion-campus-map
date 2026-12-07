# Shared saving: API and database

How the app saves facilities and their states for everyone (#104, #105), and the team's undo. For anyone building on it (#146–#151, #168) or reviewing it. The contract was agreed on [#104](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/issues/104#issuecomment-7470452959); this page describes the code as built.

**Status:** Sprint 2, 8 December 2026. Only the pilot building (315) is set up.

## The path of one update

```text
Facility card → updateFacilityState() in web/src/api/facilities.ts
  → PATCH https://orion-campus-map.onrender.com/api/facilities/{id}/state
  → C# API (api/Orion.Api) checks the request
  → PostgreSQL on Neon: updates the facility row and adds an event, in one transaction
  → the saved facility comes back; the browser checks it with facilitySchema
  → other phones see it on their next refresh, within 30 seconds
```

| Part | Where it runs | Notes |
|---|---|---|
| Web app | GitHub Pages | Calls the API at `VITE_API_BASE_URL`. In local development the address is empty and Vite forwards `/api` to `http://localhost:5216`. |
| API | Render, free tier, Singapore | Built from the `Dockerfile`. It sleeps after 15 minutes without requests, and the first request then takes about a minute. |
| Database | Neon PostgreSQL, free tier, Singapore | The `production` branch is used by Render. The `dev` branch is for local development. |

Moving to AWS later only means changing the connection string and the API address.

## Rules that hold for every request

- **No sign-in.** Students add facilities and update states without an account. Only the team's actions (the recent-updates list and undo) need the team passphrase.
- **Nothing about people is stored:** no names, accounts, IP addresses or devices. An update records only `student` or `team`.
- **Input is checked twice,** with the same rules: by the browser (`web/src/shared/types.ts`) and by the API (`FacilityEndpoints.cs`). The API's check is the one that counts.
- **Only the pilot building's shown floors are accepted:** `315-0` to `315-5`, from `ShownFloors` in `appsettings.json`. Hidden floors (#77) are refused.
- **The server sets every time,** in UTC, written with `Z`, for example `2026-12-08T01:00:00.123456Z`.
- **Rate limits per IP address,** kept in memory: 60 writes a minute (adding and updating), and 20 team requests a minute. Many students on campus Wi-Fi share one IP address, so the write limit is generous.
- **CORS** allows only `https://cs778-ly-2026-consulting-challenge.github.io`, with `GET`, `POST` and `PATCH`.

## Endpoints

Every refusal has the same JSON body, with a message the app can show as it is:

```json
{ "error": "invalid", "message": "Choose a floor that the map shows." }
```

`error` is one of `invalid` (400), `unauthorized` (401), `not-found` (404), `conflict` (409) and `too-many-requests` (429).

### `GET /api/buildings/{buildingId}/facilities`

The building's facilities and their current states (#147). Facilities removed by undo are left out. The app calls it when a building opens, every 30 seconds while the page is in view, and when the page comes back into view.

```json
[{
  "id": "6f1c2d3e-0000-4000-8000-000000000001",
  "type": "water",
  "floorId": "315-1",
  "roomId": "315-1/315-101",
  "point": [174.7709, -36.8522],
  "name": "Drinking water",
  "details": null,
  "state": { "condition": "working", "presence": "present", "updatedAt": "2026-12-08T01:00:00.123456Z" }
}]
```

`state.updatedAt` is `null` until someone reports a state. The card then shows Unknown with no date.

### `POST /api/facilities`

Adds a facility (#150). Anyone can add one. It starts as Unknown and comes back with status 201.

```json
{ "type": "water", "floorId": "315-1", "roomId": null, "point": [174.7709, -36.8522], "name": "Drinking water", "details": null }
```

| Field | Rule | Message when it fails |
|---|---|---|
| `type` | `water`, `microwave`, `toilet` or `study` | Choose one of the facility types. |
| `floorId` | A shown floor | Choose a floor that the map shows. |
| `roomId` | `null`, or a room ID on that floor (`315-1/...`) | The room is not on the chosen floor. |
| `point` | `[longitude, latitude]`, real numbers in range | The location is not a valid point. |
| `name` | 1–60 characters after trimming spaces | Give the facility a name of 1 to 60 characters. |
| `details` | Up to 200 characters, or `null` | Keep the details to 200 characters. |

The API does not check that the point lies inside the building, or that the room exists. Team undo is the safety net for now.

### `PATCH /api/facilities/{id}/state`

A student's state change (#146). Send one value or both. A value you leave out stays as it is, and the server sets `updatedAt`. It returns the saved facility.

```json
{ "condition": "not-working", "presence": "present" }
```

| Value | Allowed |
|---|---|
| `condition` | `unknown`, `working`, `not-working` |
| `presence` | `unknown`, `present`, `absent` |

An empty change or an unknown value gets 400. A facility that does not exist, or was removed, gets 404.

The card sends these changes:

| Button | Sends |
|---|---|
| Working | `{ "condition": "working", "presence": "present" }` |
| Not working | `{ "condition": "not-working", "presence": "present" }` |
| Not there | `{ "presence": "absent" }` |

### `GET /api/updates?building=315` (team)

The building's 50 newest updates, newest first (#148). Needs the `X-Team-Passphrase` header; a wrong or missing passphrase gets 401.

```json
[{
  "id": "2",
  "facilityId": "6f1c2d3e-0000-4000-8000-000000000001",
  "facilityName": "Drinking water",
  "kind": "state",
  "previous": { "condition": "unknown", "presence": "unknown" },
  "next": { "condition": "not-working", "presence": "present" },
  "by": "student",
  "at": "2026-12-08T01:00:00.123456Z"
}]
```

`kind` is `added`, `state` or `undo`. `previous` is `null` for an addition. `next` is `null` when the update removed the facility (an undone addition).

### `POST /api/updates/{id}/undo` (team)

Undoes one update for everyone (#148, #151) and answers 204. Needs the passphrase.

- Undoing a state change restores the earlier values **and their time**, so the card shows when those values were reported.
- Undoing an addition removes the facility for everyone.
- Undo works backwards, one update at a time. Only the newest update still in effect can be undone; otherwise the answer is 409, "This facility has a newer update. Undo that one first." For example: added → changed to Not working → undo the change → undo the addition, which removes the facility.
- An undo cannot itself be undone, and an update cannot be undone twice. Both get 409.

### Health checks

- `GET /api/health` answers 200 even when the database is down. Render uses it to decide whether a deploy worked.
- `GET /api/health/database` answers 200 when the database answers, and 503 when it does not. Open it a few minutes before a demo to wake the API.

## Functions the app calls

All in `web/src/api/facilities.ts`. They check each response with the shared schemas, so code that calls them can trust the types.

| Function | Endpoint | Used by |
|---|---|---|
| `listFacilities(buildingId, signal?)` | `GET /api/buildings/{id}/facilities` | `useSharedFacilities` (#147) |
| `addFacility(input)` | `POST /api/facilities` | the add form (#150) |
| `updateFacilityState(id, change)` | `PATCH /api/facilities/{id}/state` | facility card (#146) |
| `listRecentUpdates(buildingId, passphrase)` | `GET /api/updates` | team screen (#148) |
| `undoUpdate(updateId, passphrase)` | `POST /api/updates/{id}/undo` | team screen (#148, #151) |

A failure throws `ApiError`:

- `kind: 'offline'`: the server could not be reached, or a save waited more than 90 seconds.
- `kind: 'rejected'`: the server refused. `message` is the server's message and `status` is the HTTP status.

Show Not saved with Retry for both. Adding and updating wait up to 90 seconds, because a sleeping API takes about a minute to wake. Show a waiting state during that time, not an error.

`useSharedFacilities(buildingId)` in `web/src/features/places/sharedFacilities.ts` holds the open building's list. Call its `updateState` to save, so the card shows the saved state at once. A refresh that started before a save finished is dropped, so the old state cannot reappear.

## Database

PostgreSQL, through Entity Framework Core. The API applies its migrations (`api/Orion.Api/Migrations/`) when it starts, so a deploy updates the tables. There is no map data in the database (ADR 0001): buildings, floors and rooms come from the map adapter, and rows refer to them by ID.

```text
Facilities                       FacilityEvents (rows are only ever added)
──────────                       ──────────────
Id          uuid PK  ◄────────── FacilityId     uuid FK, indexed
BuildingId  text, indexed        Id             bigint PK, identity
FloorId     text                 Kind           text: added | state | undo
RoomId      text, null           Actor          text: student | team
Type        text                 UndoesEventId  bigint, null, unique
Name        varchar(60)          At             timestamptz
Details     varchar(200), null   Before_Condition, Before_Presence,
Lng, Lat    double precision       Before_UpdatedAt, Before_Removed
Condition   text                 After_Condition, After_Presence,
Presence    text                   After_UpdatedAt, After_Removed
UpdatedAt   timestamptz, null
Removed     boolean
```

- **`Facilities` holds the current state.** Reading the list needs no history. `Removed` marks an undone addition; the row stays, so its history stays whole.
- **`FacilityEvents` is the history.** Every addition, change and undo adds one row in the same transaction as the change to `Facilities`. `Before` and `After` record the state either side of the change, including the time and whether the facility was removed, so an undo copies `Before` back exactly.
- **`UndoesEventId` is unique,** so the database itself stops one update being undone twice.
- **Each change locks the facility's row** (`SELECT ... FOR UPDATE`), so two changes to one facility never interleave.

## Secrets and settings

| Setting | Local machine | Render |
|---|---|---|
| Database connection | user secret `ConnectionStrings:Orion` (Neon `dev` branch) | environment variable `ConnectionStrings__Orion` (`production` branch) |
| Team passphrase | user secret `Team:Passphrase`, any value | environment variable `Team__Passphrase` |
| Test database | user secret `ConnectionStrings:OrionTest`, or `ORION_TEST_DATABASE` | CI starts its own PostgreSQL |
| API address for the web app | empty: Vite forwards `/api` | repository variable `VITE_API_BASE_URL`, used by `pages.yml` |

Never commit a connection string or the passphrase. `VITE_` variables are built into the app and anyone can read them, so they hold only public values, such as the API address. Ask Zachary-8023 for the `dev` connection string; never use the production one locally.

To run everything locally, see the README. The API tests empty their database before each test, so they refuse to run against the development database.

## Not built yet, and open questions

- **Who may add facilities.** The Sprint 2 spec (#105, S2-AC03) lets any student add one, and the API follows it. The ADR 0002 proposal in #228 says only the team adds in Sprint 2, and Volunteers sign in from Sprint 3. The team needs to choose one before release.
- **Seed data (#133).** Until it is loaded, the app also shows made-up demo facilities. They are not saved and cannot be updated.
- **Official facilities from the map data,** the `kind: official | added` split, outdoor facilities and the `other` type are in the ADR 0002 proposal, not in this build.
- **Rate limits are in memory,** so they hold for one API instance only. Several instances would need a shared store.
- **The team screen (#148)** and **the add form (#150)** are not connected yet. The functions above are ready for them.
