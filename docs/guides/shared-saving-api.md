# Shared saving: API and database

How the app saves facilities and their states for everyone (#104, #105), and the team's undo. For anyone building on it (#146–#151, #168) or reviewing it. The contract was agreed on [#104](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/issues/104#issuecomment-7470452959); this page describes the code as built.

**Status:** Sprint 2, 8 December 2026. Only the pilot building (315) is set up.

## Decisions for Sprint 2

| Decision | Why | Where it is settled |
|---|---|---|
| No sign-in. Students add facilities and update states without an account. | The Sprint 2 spec asks for no sign-in and no names (#104, #105). Sign-in raises account, privacy and storage questions that the release plan leaves for later. | #104, #105 |
| **Any student can add a facility,** as the spec says (#105, S2-AC03). The team's undo removes wrong ones. | This keeps the add form (#150) and the demo working before the freeze. | For now, by the backend owner. **The team makes the final call on [#228](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/pull/228)**, whose ADR 0002 proposal lets only the team add in Sprint 2. |
| Only the team sees the recent updates and can undo. They send a shared passphrase, which only the server keeps. | Undo changes what everyone sees, so it needs a check, but not accounts. | #104 |

If the team decides on #228 that only the team adds facilities, the change is small: `POST /api/facilities` will need the team passphrase too, and the add form (#150) will ask for it. The rest of the API stays the same.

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

### Deploying

- **Web app:** `.github/workflows/pages.yml` deploys `main` to GitHub Pages after every merge that changes `web/`.
- **API:** `.github/workflows/deploy-api.yml` deploys `main` to Render after every merge that changes `api/Orion.Api/`. It calls the service's deploy hook (the repository secret `RENDER_DEPLOY_HOOK`), then waits until `/api/health` reports the new commit; a deploy that does not happen shows as a failed run in the Actions tab. Render builds the `Dockerfile`, and the API applies its migrations when it starts. Render's own Auto-Deploy is **Off**: its GitHub App is not installed on this repository, so it never heard about new commits, and the live API fell behind the web app from the merge of #236 until 9 December (#256).
- **Check that they match:** `GET /api/health` returns the deployed commit, such as `{"status":"ok","commit":"9ec9ede…"}`. Compare it with the newest commit on `main` that changed `api/`. Render's Deploys list shows each deploy and what started it.
- **Deploy by hand:** run **Deploy the API to Render** from the Actions tab with **Run workflow** on `main` (a **Re-run** is skipped, because it would deploy the older commit it started with), or in the Render dashboard open the `orion-campus-map` service and choose **Manual Deploy → Deploy latest commit**. Zachary-8023 owns the Render service and its deploy hook; ask them for access. The deploy hook is a secret: anyone with it can redeploy the API.

## Rules that hold for every request

- **No sign-in** (see [Decisions](#decisions-for-sprint-2)). Only the team's actions, the recent-updates list and undo, need the team passphrase.
- **Nothing about people is stored:** no names, accounts, IP addresses or devices. An update records only `student` or `team`.
- **Input is checked twice,** with the same rules: by the browser (`web/src/shared/types.ts`) and by the API (`FacilityEndpoints.cs`). The API's check is the one that counts.
- **Only the pilot building's shown floors are accepted:** `315-0` to `315-5`, from `ShownFloors` in `appsettings.json`. Hidden floors (#77) are refused.
- **The server sets every time,** in UTC, written with `Z`, for example `2026-12-08T01:00:00.123456Z`.
- **A retried save is saved once.** The app sends a random `Idempotency-Key` (a UUID) with each addition and state change, and the same key again on Retry. If the first try was saved but its answer was lost, the server answers with that save instead of saving again, but only if the repeat asks for exactly the same thing: the same operation, target and values. A key sent again with anything changed gets 409, so a changed choice is never reported as saved; a key that is not a UUID gets 400. The key says nothing about who sent it.
- **Rate limits per IP address,** kept in memory: 60 writes a minute (adding and updating), and 20 team requests a minute, set in `RateLimits` in `appsettings.json`. Many students on campus Wi-Fi share one IP address, so the write limit is generous.
- **CORS** allows only `https://cs778-ly-2026-consulting-challenge.github.io`, with `GET`, `POST`, `PATCH` and `DELETE`, and the headers `Content-Type`, `X-Team-Passphrase` and `Idempotency-Key`.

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

Adds a facility (#150). Any student can add one, with no passphrase, until the team decides otherwise on #228. It starts as Unknown and comes back with status 201.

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

The API does not check that the point lies inside the building, or that the room exists. A facility added in the wrong place can be moved, or removed (#261).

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

### `PATCH /api/facilities/{id}/position`

Puts a facility somewhere else in its building (#261), such as one added in the wrong place. Its state stays as it is. It returns the saved facility.

```json
{ "floorId": "315-2", "roomId": "315-2/315-201", "point": [174.7681, -36.8521] }
```

The values follow the same rules as an addition's, and the floor must be one the map shows in the facility's own building. A facility that does not exist, or was removed, gets 404.

### `DELETE /api/facilities/{id}`

Takes a facility off the map for everyone (#261), such as one added by mistake. A facility that is only missing today should be reported Not there instead. The row stays, so the team can undo the removal. It returns 204, and the same request ID sent again on Retry gets 204 too. A facility that does not exist, or was already removed, gets 404.

Anyone can move or remove a facility, as anyone can add one or change its state; the team's undo puts back a wrong change.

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

`kind` is `added`, `state`, `moved`, `removed` or `undo`. `previous` is `null` for an addition. `next` is `null` when the update removed the facility: a removal, or an undone addition.

### `POST /api/updates/{id}/undo` (team)

Undoes one update for everyone (#148, #151) and answers 204. Needs the passphrase.

- Undoing a state change restores the earlier values **and their time**, so the card shows when those values were reported.
- Undoing an addition removes the facility for everyone.
- Undo works backwards, one update at a time. Only the newest update still in effect can be undone; otherwise the answer is 409, "This facility has a newer update. Undo that one first." For example: added → changed to Not working → undo the change → undo the addition, which removes the facility.
- An undo cannot itself be undone, and an update cannot be undone twice. Both get 409.

### Health checks

- `GET /api/health` answers 200 even when the database is down. Render uses it to decide whether a deploy worked. It also returns the deployed commit (`commit`), which is `null` when the API runs locally.
- `GET /api/health/database` answers 200 when the database answers, and 503 when it does not. Open it a few minutes before a demo to wake the API.

## Functions the app calls

All in `web/src/api/facilities.ts`. They check each response with the shared schemas, so code that calls them can trust the types.

| Function | Endpoint | Used by |
|---|---|---|
| `listFacilities(buildingId, signal?)` | `GET /api/buildings/{id}/facilities` | `useSharedFacilities` (#147) |
| `addFacility(input, requestId)` | `POST /api/facilities` | the add form (#150) |
| `updateFacilityState(id, change, requestId)` | `PATCH /api/facilities/{id}/state` | facility card (#146) |
| `moveFacility(id, location, requestId)` | `PATCH /api/facilities/{id}/position` | facility card, Move (#261) |
| `removeFacility(id, requestId)` | `DELETE /api/facilities/{id}` | facility card, Remove (#261) |
| `listRecentUpdates(buildingId, passphrase)` | `GET /api/updates` | team screen (#148) |
| `undoUpdate(updateId, passphrase)` | `POST /api/updates/{id}/undo` | team screen (#148, #151) |

A failure throws `ApiError`:

- `kind: 'offline'`: the server could not be reached, or a save waited more than 90 seconds.
- `kind: 'rejected'`: the server refused. `message` is the server's message and `status` is the HTTP status.

Show Not saved with Retry for both. Adding and updating wait up to 90 seconds, because a sleeping API takes about a minute to wake. Show a waiting state during that time, not an error.

Make a new `requestId` with `newRequestId()` from `web/src/api/facilities.ts` when the student submits (not `crypto.randomUUID()`, which a phone testing the dev server over plain HTTP does not have), keep it while the save is Not saved, and pass the same one on Retry. `saveChoice` in `web/src/features/places/updateChoices.ts` does this for the card.

`useSharedFacilities(buildingId)` in `web/src/features/places/sharedFacilities.ts` holds the open building's list. Call its `updateState`, `move` and `remove` to save, so the map and the card show the change at once. A refresh that started before a save finished is dropped, so the old state cannot reappear.

## Database

PostgreSQL, through Entity Framework Core. The API applies its migrations (`api/Orion.Api/Migrations/`) when it starts, so a deploy updates the tables. There is no map data in the database (ADR 0001): buildings, floors and rooms come from the map adapter, and rows refer to them by ID.

```text
Facilities                       FacilityEvents (rows are only ever added)
──────────                       ──────────────
Id          uuid PK  ◄────────── FacilityId     uuid FK, indexed
BuildingId  text, indexed        Id             bigint PK, identity
FloorId     text                 Kind           text: added | state | moved | removed | undo
RoomId      text, null           Actor          text: student | team
Type        text                 UndoesEventId  bigint, null, unique
Name        varchar(60)          RequestId      uuid, null, unique
Details     varchar(200), null   RequestFingerprint  varchar(64), null
Lng, Lat    double precision     At             timestamptz
Condition   text                 Before_Condition, Before_Presence,
Presence    text                   Before_UpdatedAt, Before_Removed,
UpdatedAt   timestamptz, null      Before_FloorId, Before_RoomId,
Removed     boolean                Before_Lng, Before_Lat
                                 After_... (the same values)
```

- **`Facilities` holds the current state.** Reading the list needs no history. `Removed` marks a removed facility or an undone addition; the row stays, so its history stays whole.
- **`FacilityEvents` is the history.** Every addition, change and undo adds one row in the same transaction as the change to `Facilities`. `Before` and `After` record the state either side of the change, including the time, whether the facility was removed and where it was, so an undo copies `Before` back exactly. Events saved before facilities could be moved have no position; an undo of one leaves the position as it is.
- **`UndoesEventId` is unique,** so the database itself stops one update being undone twice.
- **`RequestId` is unique,** so one save is recorded once, however often it is retried. It is the app's `Idempotency-Key`. `RequestFingerprint` is a SHA-256 of what that save asked for, so a repeat is answered from it only when it asks for the same thing.
- **Each change locks the facility's row** (`SELECT ... FOR UPDATE`), so two changes to one facility never interleave.

## Secrets and settings

| Setting | Local machine | Render |
|---|---|---|
| Database connection | user secret `ConnectionStrings:Orion` (Neon `dev` branch) | environment variable `ConnectionStrings__Orion` (`production` branch) |
| Team passphrase | user secret `Team:Passphrase`, any value that is not blank | environment variable `Team__Passphrase` |
| Test database | user secret `ConnectionStrings:OrionTest`, or `ORION_TEST_DATABASE` | CI starts its own PostgreSQL |
| API address for the web app | empty: Vite forwards `/api` | repository variable `VITE_API_BASE_URL`, used by `pages.yml` |

Never commit a connection string or the passphrase. `VITE_` variables are built into the app and anyone can read them, so they hold only public values, such as the API address. Ask Zachary-8023 for the `dev` connection string; never use the production one locally.

Without a connection string or with a blank passphrase, the API does not start.

To run everything locally, see the README. The API tests create a database of their own for each run and drop it afterwards, so they never change a database anyone else uses; the connection they are given needs permission to create databases.

## Building on this

| Ticket | Start from | Notes |
|---|---|---|
| #150 Add form | `addFacility(input, requestId)`, with the location from #168's `onPickLocation` | Check the fields with `newFacilitySchema` before sending, so the form shows messages without a round trip. The new facility appears on the next refresh; to show it at once, give `useSharedFacilities` an `add` function like its `updateState`. |
| #148, #151 Team screen | `listRecentUpdates` and `undoUpdate` | After an undo, load the list again. Show the 409 message as it is. Suggested: keep the passphrase in memory only, not in `localStorage`, so it is not left on a borrowed phone. |
| #157 3D refresh after updates | The `facilities` prop of `Building3D` | The list now changes after every save and refresh, so markers and the key redraw from it. |
| #133 Seed data | The app's add form, used by the team on site | The made-up demo facilities are removed, so the app shows saved facilities only. |

## Not built yet

- **Seed data (#133).** The team adds the first facilities on site. Until then, buildings show no recorded facilities.
- **Official facilities from the map data,** the `kind: official | added` split, outdoor facilities and the `other` type are in the ADR 0002 proposal (#228), not in this build.
- **Checking an added facility's place on the server** (#238, raised on #236). The API does not yet check that the point lies on the chosen floor, that the room exists, or that a `study` facility is in a room that may be listed as a study space. These checks need the floor shapes and room kinds, which only the browser reads from the map data (ADR 0001). Until the server can read them too, the add form (#150) must apply the study-space rule, and the team's undo removes mistakes.
- **Rate limits are in memory,** so they hold for one API instance only. Several instances would need a shared store.
