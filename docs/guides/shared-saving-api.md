# Shared saving: API and database

How the app saves facilities and their states for everyone (#104, #105), and how the team checks and undoes changes. For anyone building on it (#146–#151, #168) or reviewing it. The contract was agreed on [#104](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/issues/104#issuecomment-7470452959); this page describes the code as built.

**Status:** Sprint 1, 9 December 2026. Only the pilot building (315) is set up. Groups, versions, moving and removing follow the facility management design handoff (v1.0). Since 15 December 2026, lasting changes wait for the team's check (#305, #306).

## Decisions for Sprint 1

| Decision | Why | Where it is settled |
|---|---|---|
| No sign-in. Students add facilities and update states without an account. | The Sprint 1 spec asks for no sign-in and no names (#104, #105). Sign-in raises account, privacy and storage questions that the release plan leaves for later. | #104, #105 |
| **Any student can add a facility,** as the spec says (#105, S2-AC03). It shows at once as Unconfirmed until the team checks it. | Students see that their help counts, and nobody mistakes it for checked information. | #305, [ADR 0002](../adr/0002-facility-references-and-update-events.md) |
| **Corrections, moves and removals wait for the team's check.** Everyone keeps seeing the old information until then. | They change or hide information that others rely on. | #305, #306 |
| **Rejecting deletes the name and details the student typed.** The record that a change was rejected stays. | Free text can hold personal information. | #305, #306 |
| Only the team sees the waiting changes and recent updates, checks changes and can undo. They send a shared passphrase, which only the server keeps. | These change what everyone sees, so they need a passphrase, but not accounts. | #104, #306 |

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
| Web app | Cloudflare, a Worker with static assets, at https://orion-campus-map.orion-campus.workers.dev | Calls `/api` on its own site. The Worker (`web/worker/index.ts`) forwards `/api/…` and `/signin-…` to the API on Render; in local development Vite forwards `/api` to `http://localhost:5216`. |
| API | Render, free tier, Singapore | Built from the `Dockerfile`. It sleeps after 15 minutes without requests, and the first request then takes about a minute. |
| Database | Neon PostgreSQL, free tier, Singapore | The `production` branch is used by Render. The `dev` branch is for local development. |

Moving to AWS later only means changing the connection string and the API address.

### Deploying

- **Web app:** `.github/workflows/cloudflare.yml` deploys `main` to Cloudflare after every merge that changes `web/`, and publishes each pull request that changes `web/` as a preview at `https://pr-<number>-orion-campus-map.orion-campus.workers.dev`. The pull request links to it. **Previews are read-only:** a preview forwards to the live API, which refuses changes from any address but the live site's, so it shows the map but cannot save. `.github/workflows/pages.yml` turns the old GitHub Pages address into a page that sends people to the new one.
- **Cloudflare setup, once:** the team's Cloudflare account has four Super Administrators (#338). `cloudflare.yml` needs the repository secret `CLOUDFLARE_API_TOKEN` (a token made from the **Edit Cloudflare Workers** template) and the repository variable `CLOUDFLARE_ACCOUNT_ID` (on the account's Workers & Pages page). The Worker needs the secret `PROXY_SECRET` (Workers & Pages → `orion-campus-map` → Settings → Variables and Secrets), and Render needs the same value as `Site__ProxySecret`. Make it a long random value, such as the output of `openssl rand -hex 32`. Set both before the first deploy; if they differ, the API counts every student as one caller.
- **API:** `.github/workflows/deploy-api.yml` deploys `main` to Render after every merge that changes `api/Orion.Api/`. It calls the service's deploy hook (the repository secret `RENDER_DEPLOY_HOOK`), then waits until `/api/health` reports the new commit; a deploy that does not happen shows as a failed run in the Actions tab. Render builds the `Dockerfile`, and the API applies its migrations when it starts. Render's own Auto-Deploy is **Off**: its GitHub App is not installed on this repository, so it never heard about new commits, and the live API fell behind the web app from the merge of #236 until 9 December (#256).
- **A change to the contract deploys the API first.** A web app built for groups and versions cannot read an older API's list. When one merge changes both, check that `/api/health` shows the new commit before the new web app goes live; if Cloudflare finishes first, the map shows no facilities until the API catches up. The same goes for the team's check (#305, #306): until the API catches up, the new web app sends corrections that the old API makes at once. A page that was open before the deploy is told to reload when it corrects or removes something.
- **Check that they match:** `GET /api/health` returns the deployed commit, such as `{"status":"ok","commit":"9ec9ede…"}`. Compare it with the newest commit on `main` that changed `api/`. Render's Deploys list shows each deploy and what started it.
- **Deploy by hand:** run **Deploy the API to Render** from the Actions tab with **Run workflow** on `main` (a **Re-run** is skipped, because it would deploy the older commit it started with), or in the Render dashboard open the `orion-campus-map` service and choose **Manual Deploy → Deploy latest commit**. Zachary-8023 owns the Render service and its deploy hook; ask them for access. The deploy hook is a secret: anyone with it can redeploy the API.

## Rules that hold for every request

- **No account is needed** (see [Decisions](#decisions-for-sprint-1)). Only the team's actions need the team passphrase: the waiting changes, approving, rejecting, the recent updates and undo. Anyone can report, add, and ask for a correction or a removal. Signing in is optional (#325, see [Accounts](#accounts)).
- **A report shows at once; a lasting change is checked.** An addition is listed at once with `unconfirmed: true`. A correction or a removal is kept as a waiting change, and the facility and its `version` stay as they are until the team approves it.
- **Updates store nothing about people:** no names, accounts, IP addresses or devices. An update records only `student` or `team`. Accounts are kept apart, and hold no name, email address or photo (ADR 0003).
- **Input is checked twice,** with the same rules: by the browser (`web/src/shared/types.ts`) and by the API (`FacilityEndpoints.cs`). The API's check is the one that counts.
- **Only the pilot building's shown floors are accepted:** `315-0` to `315-5`, from `ShownFloors` in `appsettings.json`. Hidden floors (#77) are refused.
- **The server sets every time,** in UTC, written with `Z`, for example `2026-12-08T01:00:00.123456Z`.
- **One record can be a group** of alike facilities in one place, such as eight microwaves in a kitchen: `quantity` says how many. A report on a group says what was found: all working, how many were not working, or none there. It is the latest observation, not a stock count: a later report replaces the one before, and counts are never added up.
- **A change to a saved facility says which version it was made from.** Every facility has a `version`, which goes up with every change people see and every undo of one, and never goes down. Reports, corrections, removals and the team's decisions send it as `If-Match: "3"`. If someone else changed the facility since, the answer is 412 and nothing is saved: the app loads the list again, and the student checks what it shows and saves again. A change sent without `If-Match`, such as from a page opened before versions existed, gets 428, asking to reload the page.
- **A retried save is saved once.** The app sends a random `Idempotency-Key` (a UUID) with each save, and the same key again on Retry. If the first try was saved but its answer was lost, the server answers as it answered the first try, rebuilt from that save's event, even if the facility has changed or been removed since. It does so only if the repeat asks for exactly the same thing: the same operation, target, values and `If-Match`. A key sent again with anything changed gets 409, so a changed choice is never reported as saved; a key that is not a UUID gets 400. The key says nothing about who sent it.
- **Rate limits per IP address,** kept in memory: 60 writes a minute (adding, reporting, correcting, removing), 20 team requests a minute, and 10 sign-in starts and 10 sign-in replies a minute, set in `RateLimits` in `appsettings.json`. Many students on campus Wi-Fi share one IP address, so the write limit is generous. Behind the Cloudflare Worker every request reaches Render from Cloudflare's servers, so the Worker sends the caller's own address (from `CF-Connecting-IP`) as `X-Orion-Caller-Address`, with the shared secret as `X-Orion-Proxy-Secret`. The API uses that address only when the secret matches, so nobody can choose their own (`Site.cs`). A request that reaches Render directly keeps the last `X-Forwarded-For` entry, which Render's proxy adds.
- **Changes come only from the site.** The browser sees one site, so the API needs no CORS. Any request other than `GET` or `HEAD` must carry the `Origin` of `Site:Address` (the live site, or `http://localhost:5173` in development); any other or a missing `Origin` gets 403 `forbidden`. This is why previews are read-only. Vite's dev server sends the development `Origin`, also for a phone on the laptop's address.

## Endpoints

Every refusal has the same JSON body, with a message the app can show as it is:

```json
{ "error": "invalid", "message": "Choose a floor that the map shows." }
```

| Status | `error` | What the app does |
|---|---|---|
| 400 | `invalid` | A field, point, quantity, report or header is wrong, or the body is not readable JSON (such as a quantity of 2.5). Nothing was saved; the student corrects it. |
| 401 | `unauthorized` | A team action without the right passphrase. |
| 401 | `signed-out` | A request that needs an account, sent without a session. |
| 401 | `session-ended` | The session cookie was sent, but its session ended or was signed out. The cookie is deleted; the app says the session ended. |
| 404 | `not-found` | The facility does not exist or was removed. The app loads the list again, and its card closes. |
| 409 | `conflict` | A request ID used for a different save, an undo blocked by a newer update, or a waiting change that someone already checked. |
| 412 | `version-conflict` | Someone else changed the facility first. The app loads the list again; the student saves again. Never sent again unchanged. |
| 428 | `precondition-required` | No `If-Match`, or no `waits=true` on a correction or a removal: the page is older than the API. Reload the page. |
| 429 | `too-many-requests` | The input is kept; try again in a minute. |

With no answer, or a 5xx, the save may or may not have been saved: the app keeps it and Retry sends the same request with the same key, never a new one.

### `GET /api/buildings/{buildingId}/facilities?types=…&includeGroups=true`

The building's facilities and their current states (#147). Removed facilities are left out. The app calls it when a building opens, every 30 seconds while the page is in view, and when the page comes back into view.

```json
[{
  "id": "6f1c2d3e-0000-4000-8000-000000000001",
  "type": "microwave",
  "floorId": "315-1",
  "roomId": "315-1/315-101",
  "point": [174.7709, -36.8522],
  "name": "Microwave",
  "details": null,
  "quantity": 8,
  "version": 2,
  "state": { "condition": "not-working", "presence": "present", "faultyCount": 2, "updatedAt": "2026-12-09T01:00:00.123456Z" },
  "unconfirmed": false,
  "waitingChanges": 1
}]
```

- `unconfirmed` is true until the team approves the addition. Facilities saved before #305 are confirmed.
- `waitingChanges` counts the corrections and removals waiting for a check. The values shown are still the current ones.

- `types` lists the types the page understands; any other type is left out, so an older page is never sent a type it would reject (#246).
- `includeGroups=true` says the page understands groups. Without it, only records with `quantity` 1 are listed, so a page from before groups never shows eight microwaves as one.
- `state.faultyCount` is how many were found not working: `0` when all work, `1` to `quantity` when some do not, `null` when nobody counted. For a group, `not-working` means some were found not working, not all; the rest are not known to work.
- `includePartial=true` opts into the `partial` condition. Older pages without it are not sent partial records, which their schemas cannot read.
- `state.workingCount` records checked working units for a `partial` report; it is 1 to quantity minus 1, and working plus faulty must not exceed the quantity. Any remainder is unchecked. All-working reports set it to the quantity; older all-working rows may leave it null and mean the whole group. Previous snapshots preserve their original counts.
- `state.updatedAt` is when the latest report was made, `null` until someone reports one. A move does not change it.

### `POST /api/facilities`

Adds a facility, or a group of alike facilities, with what was found there, in one request (#150). The facility, its `added` event and its place in the team's waiting list are saved together or not at all. It is saved as present, shows to everyone at once as Unconfirmed, and comes back with status 201.

```json
{
  "type": "microwave", "floorId": "315-1", "roomId": "315-1/315-101", "point": [174.7709, -36.8522],
  "name": "Microwave", "details": null,
  "quantity": 8,
  "initialState": { "condition": "not-working", "faultyCount": 2 }
}
```

| Field | Rule | Message when it fails |
|---|---|---|
| `type` | `microwave`, `printer`, `vending`, `water` or `other` | Choose one of the facility types. |
| `floorId` | A shown floor | Choose a floor that the map shows. |
| `roomId` | `null`, or a room ID on that floor (`315-1/...`) | The room is not on the chosen floor. |
| `point` | `[longitude, latitude]`, real numbers in range | The location is not a valid point. |
| `name` | 1–60 characters after trimming spaces | Give the facility a name of 1 to 60 characters. |
| `details` | Up to 200 characters, or `null` | Keep the details to 200 characters. |
| `quantity` | A whole number from 1 to 999 | The quantity must be a whole number from 1 to 999. |
| `initialState` | Not checked: `{ "condition": "unknown", "faultyCount": null }`. All working: `{ "condition": "working", "faultyCount": 0 }`. Some not working: `{ "condition": "not-working", "faultyCount": 1 to quantity }` | Says which three are allowed. |

Not checked saves `updatedAt` as `null`: being there does not say it works. The other two save the server's time. The client never sends a time, a building or who it is. A page from before groups sends no `quantity` or `initialState`; it adds one, not checked.

The API does not check that the point lies inside the building, or that the room exists. The team sees the place when it checks the addition, and anyone can ask to move or remove it (#261).

### `PATCH /api/facilities/{id}/state`

A student's report (#146), with `If-Match`. It replaces the latest report and the server sets `updatedAt`. It returns the saved facility. Reports distinguish confirmed availability from untested units:

| Card answer | Sends |
|---|---|
| All working | `{ "condition": "working", "presence": "present", "faultyCount": 0 }` |
| Partly available: 6 work, 2 checked faulty | `{ "condition": "partial", "presence": "present", "workingCount": 6, "faultyCount": 2 }` |
| Partly available: 6 work, rest unchecked | `{ "condition": "partial", "presence": "present", "workingCount": 6, "faultyCount": 0 }` |
| None working (8 total) | `{ "condition": "not-working", "presence": "present", "faultyCount": 8 }` |
| Only found some faulty (2) | `{ "condition": "not-working", "presence": "present", "faultyCount": 2 }` |
| None of them are here | `{ "condition": "unknown", "presence": "absent", "faultyCount": null }` |

Anything else gets 400, as does a `faultyCount` above the quantity. The quantity cannot be changed here. Closing the card sends nothing, so nobody's report is replaced with Unknown. Not there is a report, not a removal: the facility stays listed.

### `POST /api/facilities/{id}/confirmations` — "Still right?"

Another phone agrees with the facility's shown report (#296). No `If-Match` or `Idempotency-Key`: sending the same confirmation again changes nothing, so Retry is safe, and the facility's `version` does not change.

```json
{ "reportVersion": 4, "browserKey": "3f9a…(64 hex characters)" }
```

- `reportVersion` is `state.reportVersion` from the list: the facility version at which the shown report was made. It is `null` until someone reports, and then there is nothing to confirm (409).
- `browserKey` is HMAC-SHA-256 of `"{facility id}:{reportVersion}"`, made with a random secret that never leaves the browser. A phone's key is different for every report, so the server cannot link two confirmations to one phone (ADR 0002).
- **One phone counts once:** the same key again answers 200 with the count unchanged.
- **The reporter cannot confirm their own report:** a report (`PATCH …/state`) or an addition with a checked state may send the reporting phone's key for the new report in the `X-Report-Key` header. For a report its version is `If-Match` plus one. For an addition, the app chooses the new facility's ID (a UUID in `id`) and makes the key for `"{id}:1"`; a key without an `id` answers 400, and an `id` already used answers 409. That key is kept, not counted, and confirming with it answers 409 with `error: "own-report"`.
- **A new report starts again:** it deletes the confirmations of the report before and sets `state.confirmations` to 0. A confirmation of the old report answers 412 (`version-conflict`): the app loads the list again and the student checks the new report. A team undo that shows an earlier report again also starts at 0. An approved new total (which clears the report) and a facility leaving the map delete them too.
- **Not proof of many people:** the browser makes its own keys, so one person could send several and settle a report alone; only the write limit per network stands in the way. That is the cost of staying anonymous (ADR 0002).
- Answers 200 with the facility, or 400 (no `reportVersion`, or a key that is not 64 hex characters), 404, 409 or 412 as above. Same rate limit as other writes.

Every listed facility's `state` also has:

| Field | Meaning |
|---|---|
| `reportVersion` | The version of the shown report, or `null` when nobody has reported |
| `confirmations` | How many other phones confirmed it; the reporter is never counted |
| `uncertain` | `true` for **Not working** until 2 other phones confirm it, and for **Not there** until 3 do. Other states are never uncertain |
| `seen`, `thanks` | How often the shown report was seen and thanked (#297) |

### `POST /api/facilities/{id}/reports/{reportVersion}/seen` and `/thanks`

Seen and thanks for the shown report (#297). `reportVersion` is `state.reportVersion`. The app sends **seen** when a card opens and **thanks** when a student taps "Say thanks", each **at most once per phone for each report**. That limit is kept in the browser: the server keeps only totals, with nothing about who sent them (ADR 0002), so the totals can be inflated and are not trusted for rewards or analysis.

- Answers 204. 404 when the facility does not exist or was removed. 412 when the card shows an older report, or nobody has reported: the app ignores the failure, so a count never blocks the card.
- The facility's `version` does not change.
- They have their own rate limit, `CountsPerMinute` (300 a minute per address), so opening cards never uses up the writes of everyone on campus Wi-Fi.
- **The browser's record is bounded.** The web app keeps what it did for each report (own, confirmed, thanked, seen) in local storage, at most 2,000 reports. Past that, it forgets replaced reports first, then reports it only saw, so a browser that opened more than 2,000 current reports can count one as seen again. A thanks is claimed under a browser-wide Web Lock before it is sent, so two tabs cannot both send it; pages served without HTTPS or localhost have no Web Locks, and there only tabs acting at the very same moment could.
- `state.seen` and `state.thanks` are the totals of the shown report; a new report starts them at 0. The totals of every report are kept in `ReportCounts`, with its confirmations, so a contributor can see later what their report did (#298).

### `GET /api/buildings/{buildingId}/report-counts` — how reports helped

"My updates" (#298) reads the totals of every counted report in a building, current or replaced:

```json
[{ "facilityId": "…", "reportVersion": 4, "seen": 12, "confirmations": 1, "thanks": 2 }]
```

- A report nobody saw, confirmed or thanked has no row and reads as 0. Removed facilities are left out.
- The answer says nothing about who made or counted a report. The web app keeps the list of reports it sent in local storage and picks those out, and it asks for every building that opens in 3D, so no request says which reports are whose (ADR 0002).
- In-app alerts for followed facilities (#299) need no endpoint: the app keeps the followed list and the changes in local storage, checks the facility lists of every 3D building, and records one change for each new report that says something different and that it did not make.
- **Request cost.** One check, or opening Following or My updates, sends one `GET` per building that opens in 3D. Checks run only while something is followed: when the app opens, when it comes back into view, and every 5 minutes while in view. Answers are shared for a minute, so the tabs and the checks reuse one round. These `GET`s have no rate limit. With about 65 buildings in 3D, one round is about 65 requests, so 50 open pages that follow something send about 10 rounds, or about 650 requests, a minute between them. A server-side endpoint that answers for many buildings at once would cut this if the pilot grows.

### `PATCH /api/facilities/{id}?waits=true` — edit information

Asks to correct the recorded `quantity` (integer 1–999), location (`floorId`, nullable `roomId`, and `point`), `name` and `details` together (#261). Uses the same `If-Match`, `Idempotency-Key`, shown-floor checks and rate limit as other writes. The correction waits for the team's check, and the answer is 202 with the facility as everyone still sees it, with one more in `waitingChanges`. A request that changes nothing answers 200 and sends nothing to the team.

`waits=true` says the page knows that the change waits. Without it the answer is 428, so a page from before #305 never tells a student that the change was made. The endpoint for moves alone, `PATCH /api/facilities/{id}/location`, is gone for the same reason.

Only the values that differ are kept, so two corrections waiting for one facility are both kept: approving one, then the other, applies both. A move keeps the floor, room and point together; the floor must be one the map shows in the facility's own building, and moving into a corridor sends `roomId: null`. A group moves whole.

```json
{ "quantity": 1, "floorId": "315-1", "roomId": "315-1/315-101", "point": [174.7681, -36.8521], "name": "Charging point", "details": "Next to the lifts" }
```

`name` and `details` are optional. Left out, they stay as they are, so a page from before #261 keeps them. `name` is trimmed and must be 1–60 characters; only an `other` facility's name can change, as the other types are named after their type, so a different name for them gets 400. `details` is trimmed and at most 200 characters; an empty string clears them.

When the team approves a new total, the current condition and presence become `unknown`, with `faultyCount` and `updatedAt` null: a report about one facility cannot assert that eight work. This applies when reducing the total too. Historical reports stay intact. If only the location, name or details change, the report and its time are preserved.

### `DELETE /api/facilities/{id}?waits=true`

Asks to take a whole group off the map and lists for everyone (#261), such as one added by mistake, with `If-Match`. A facility only broken or missing today is reported instead. It waits for the team's check, and the answer is 202 with the facility, which stays listed until then. Asking again while a removal waits gives the team nothing more to check; that request is kept only so a retry of it, even after the team's decision, gets the same answer. A request for a facility that does not exist, or was already removed, gets 404.

### `GET /api/waiting-changes?building=315` (team)

The building's changes waiting for a check, the longest waiting first (#306). Needs the `X-Team-Passphrase` header; a wrong or missing passphrase gets 401.

```json
[{
  "id": "7",
  "kind": "edited",
  "at": "2026-12-15T01:00:00.123456Z",
  "facility": { "id": "6f1c2d3e-0000-4000-8000-000000000001", "name": "Microwave", "quantity": 8, "version": 2, "…": "as in the list above" },
  "proposed": { "quantity": 10, "place": null, "name": null, "details": "" }
}]
```

`kind` is `added`, `edited` or `removed`. `facility` is what everyone sees now, so the screen can show the old value beside the new one. `proposed` is `null` except for a correction; in it, `null` means that value stays, and empty `details` clear them.

### `POST /api/waiting-changes/{id}/approve` and `/reject` (team)

Decides a waiting change for everyone (#306) and answers 204. Needs the passphrase, and `If-Match` with the version of the facility the team saw: if it changed since, the answer is 412 and nothing is decided. A change someone already checked gets 409.

| Change | Approve | Reject |
|---|---|---|
| Addition | It is no longer Unconfirmed. | It leaves the map for everyone. Its name and details are deleted, also from its earlier updates, and its other waiting changes are rejected with it. |
| Correction | Everyone sees the new values. | The old values stay. The proposed name and details are deleted. |
| Removal | It leaves the map for everyone. | It stays on the map. |

Each decision is an update in the list below, so the team can undo it.

### `GET /api/updates?building=315` (team)

The building's 50 newest updates, newest first (#148). Needs the `X-Team-Passphrase` header; a wrong or missing passphrase gets 401.

```json
[{
  "id": "2",
  "facilityId": "6f1c2d3e-0000-4000-8000-000000000001",
  "facilityName": "Microwave",
  "kind": "state",
  "previous": { "condition": "unknown", "presence": "present", "faultyCount": null },
  "next": { "condition": "not-working", "presence": "present", "faultyCount": 2 },
  "by": "student",
  "at": "2026-12-08T01:00:00.123456Z"
}]
```

`kind` is `added`, `state`, `approved`, `rejected` or `undo`; `moved`, `edited` and `removed` are from before such changes waited for a check. `change` says what an approved or rejected change was (`added`, `edited` or `removed`), and is `null` for other updates. `previous` is `null` for an addition. `next` is `null` when the update took the facility off the map: an approved removal, a rejected addition, or an undone addition.

### `POST /api/updates/{id}/undo` (team)

Undoes one update for everyone (#148, #151) and answers 204. Needs the passphrase.

- Undoing a report restores the earlier values, count **and their time**, so the card shows when they were reported. Undoing a move puts the facility back; undoing a removal lists it again.
- Undoing an addition removes the facility for everyone.
- Undoing the team's own decision puts the change back on the waiting list. A rejected addition is listed again, Unconfirmed, without its deleted text. A rejected correction that held only text has nothing left to check, so undoing it gets 409.
- An undo raises `version` like any change; it never goes back. Undoing a rejected correction or removal leaves the facility and its version as they are.
- Undo works backwards, one update at a time. A rejected correction or removal changed nothing people see, so it can be undone at any time and does not block other undos. Only the newest update still in effect can be undone; otherwise the answer is 409, "This facility has a newer update. Undo that one first." For example: added → reported Not working → undo the report → undo the addition, which removes the facility.
- An undo cannot itself be undone, and an update cannot be undone twice. Both get 409.

### Accounts

Optional accounts (#325, design in `docs/design/2026-12-15-sign-in-and-roles.md`). Google is the only way to sign in (#322). The session is the cookie `__Host-orion-session`: `HttpOnly`, `Secure`, `SameSite=Lax`, path `/`, for 30 days from signing in. The database keeps only the SHA-256 hash of its token. No scheme is the default, so the requests below are the only ones that read a session: quick updates, confirmations, seen and thanks never do, and the app sends them with `credentials: 'omit'`.

| Request | Answer |
|---|---|
| `GET /api/auth/google/start?returnTo=/…` | 302 to Google, asking for `openid` only. `returnTo` must be a path on the site; anything else gets 400. The return address is built from `Site:Address`, never from request headers. Rate-limited. |
| `GET /signin-google` | Google's reply, forwarded by the Worker or Vite. Finds or makes the account (a Member) from Google's account number, starts a session, sets the cookie and redirects to `returnTo`. It writes no temporary sign-in cookie, only Google's short correlation check. Cancelled: redirects to `returnTo` with `signin=cancelled`; failed or rate-limited: `signin=failed`. Rate-limited. |
| `GET /api/me` | `{ "role": "member" }`, or 401. |
| `DELETE /api/auth/session` | 204. Ends the session on the server and deletes the cookie, also when the session had already ended. |
| `DELETE /api/me` | 204. Deletes the account, its ways to sign in and its sessions. Its waiting changes stay, without an author. |

The functions are in `web/src/api/account.ts`, and the panel under Me is `web/src/features/account/`. Before leaving for Google, the app waits for `/api/health` ("Getting ready…") and keeps the map's view and the selected building in this tab's session storage, so it opens there again.

#### Making the first Admin

Nothing needs to be set yet. Until #326, every session lasts 30 days and a role gives no extra power.

Once #326 is live, the first Admin comes from an invitation link, like every other Volunteer and Admin. Nobody copies a session cookie, and nobody changes a role in the database by hand: having the link is what shows that the right person accepted it.

1. **A Team member makes an Admin invitation with the team passphrase.** `POST /api/invitations` accepts the passphrase as well as an Admin, until the passphrase is retired. #326 adds the exact steps here.
2. **The Team member sends the link privately** to the person who will be Admin. It works once and for 7 days, and the database keeps only its hash.
3. **The person opens it, signs in with Google and types the name the team will see.** The API gives the role and ends the person's other sessions in one transaction, and the new session lasts 12 hours.
4. **Me** shows Admin.

If the wrong person accepts it, an Admin removes that role in **People**.

#### If every Admin loses access

While the passphrase still works, make a new Admin invitation with it, as above.

Once the passphrase is retired, a Team member with access to the Neon project adds an Admin invitation to the `production` database directly, then sends its link privately in the same way. The Team member makes the link's token on their own machine and stores only its hash, so the database never holds the token. Accepting it gives the role and ends other sessions as above, so a role is still never changed in `Accounts` by hand. #326 adds the SQL here, once the `Invitations` table exists.

### Health checks

- `GET /api/health` answers 200 even when the database is down. Render uses it to decide whether a deploy worked. It also returns the deployed commit (`commit`), which is `null` when the API runs locally.
- `GET /api/health/database` answers 200 when the database answers, and 503 when it does not. Open it a few minutes before a demo to wake the API.

## Functions the app calls

All in `web/src/api/facilities.ts`. They check each response with the shared schemas, so code that calls them can trust the types.

| Function | Endpoint | Used by |
|---|---|---|
| `listFacilities(buildingId, signal?)` | `GET /api/buildings/{id}/facilities` | `useSharedFacilities` (#147) |
| `addFacility(input, requestId)` | `POST /api/facilities` | the add card (#150) |
| `updateFacilityState(id, version, change, requestId)` | `PATCH /api/facilities/{id}/state` | facility card, Report usage (#146) |
| `editFacility(id, version, values, requestId)` | `PATCH /api/facilities/{id}?waits=true` | facility card, Fix wrong details |
| `removeFacility(id, version, requestId)` | `DELETE /api/facilities/{id}?waits=true` | Fix wrong details, Ask to remove this record (#261) |
| `listWaitingChanges(buildingId, passphrase)` | `GET /api/waiting-changes` | team screen and its alert (#306) |
| `decideChange(change, decision, passphrase)` | `POST /api/waiting-changes/{id}/approve` or `/reject` | team screen (#306) |
| `listRecentUpdates(buildingId, passphrase)` | `GET /api/updates` | team screen (#148) |
| `undoUpdate(updateId, passphrase)` | `POST /api/updates/{id}/undo` | team screen (#148, #151) |

A failure throws `ApiError`:

- `kind: 'offline'`: the server could not be reached, or a save waited more than 90 seconds.
- `kind: 'rejected'`: the server refused. `message` is the server's message and `status` is the HTTP status.

`canRetry(error)` says which failures to offer Retry for: offline, 429 and 5xx. Those keep the request and its ID. Any other refusal saved nothing, so the card lets the student change it and saves it as a new request. Saves wait up to 90 seconds, because a sleeping API takes about a minute to wake. Show a waiting state during that time, not an error.

Make a new `requestId` with `newRequestId()` from `web/src/api/facilities.ts` when the student submits (not `crypto.randomUUID()`, which a phone testing the dev server over plain HTTP does not have), keep it while the save is Not saved, and pass the same one on Retry. `saveReport` in `web/src/features/places/updateChoices.ts` does this for the card. Send the version the student saw when they opened the card, not the latest one, so a change made meanwhile is refused rather than overwritten.

The facility detail sheet shows one report summary, a primary **Is it working? Tell others** button with a contribution icon, and under it **Say thanks · Directions · Details** (design #295). On another phone, "Yes, still …" above the primary button confirms the report (#296). **Details** shows the report's totals (#297) and **Fix wrong details**, which opens the Edit information sheet. It says when the facility is Unconfirmed and how many changes are waiting. Edit information holds the name (Other only), details, total and location in one draft, and suggests the names already given to Other facilities in the building, as adding one does; picking a location returns to that draft before **Send for a check**. **Ask to remove this record** is inside Edit information. Reporting and a removal request each replace the sheet with one task sheet; Back returns to the details. A report needs an explicit Submit, shows a working-count input only for partial availability, plus an optional confirmation that the remaining units were checked faulty. A faulty-only report remains available without claiming the rest work, and returns to the updated details on success. Reporting displays the total without editing it; corrections to the total happen only in Edit information.

`useSharedFacilities(buildingId)` in `web/src/features/places/sharedFacilities.ts` holds the open building's list. Call its `updateState`, `edit` and `remove` to save, so the map and the card show a report, or that a change is waiting, at once. Nothing older replaces what is shown: a refresh that started before a save finished is dropped, and a facility with a lower version than the one shown is kept as shown, so a state or a place never goes back.

`useTeamCheck(buildingId)` in `web/src/features/team/useTeamCheck.ts` keeps the team's passphrase (in memory only) and the waiting list. While the app is unlocked and in view it loads the list every 60 seconds, so a new change is announced on the campus map and in 3D, with a button that opens the team screen. Each unlocked phone uses one of the 20 team requests a minute that one network may send.

## Database

PostgreSQL, through Entity Framework Core. The API applies its migrations (`api/Orion.Api/Migrations/`) when it starts, so a deploy updates the tables. There is no map data in the database (ADR 0001): buildings, floors and rooms come from the map adapter, and rows refer to them by ID.

```text
Facilities                         FacilityEvents (rows are only ever added)
──────────                         ──────────────
Id          uuid PK  ◄──────────   FacilityId     uuid FK, indexed
BuildingId  text, indexed          Id             bigint PK, identity
FloorId     text                   Kind           text: added | state | approved | rejected | undo
RoomId      text, null             Actor          text: student | team
Type        text                   UndoesEventId  bigint, null, unique
Name        varchar(60)            RequestId      uuid, null, unique
Details     varchar(200), null     RequestFingerprint  varchar(64), null
Lng, Lat    double precision       At             timestamptz
Quantity    integer, 1–999         Version        integer: the facility's version after it
Condition   text                   Before_Condition, Before_Presence,
Presence    text                     Before_FaultyCount, Before_WorkingCount,
WorkingCount integer, null           Before_UpdatedAt, Before_Removed,
FaultyCount integer, null            Before_RemovedAt, Before_FloorId,
UpdatedAt   timestamptz, null        Before_RoomId, Before_Lng, Before_Lat,
Removed     boolean                  Before_Quantity
RemovedAt   timestamptz, null      After_... (the same values)
Version     integer

LastingChanges
──────────────
Id          bigint PK, identity    Quantity       integer, null
FacilityId  uuid FK                FloorId, RoomId, Lng, Lat  (null: the place stays)
Kind        text: added | edited | removed
Status      text: waiting | approved | rejected
At          timestamptz            Name, Details  null: stays
RequestId, RequestFingerprint      as on an event
```

`FacilityEvents` also has `LastingChangeId`, the change an `approved` or `rejected` event decided. Events saved before #305 can be `moved`, `edited` or `removed`.

- **`Facilities` holds the current state.** Reading the list needs no history. `Removed` and `RemovedAt` mark a removed facility or an undone addition; the row stays, so its history stays whole.
- **`FacilityEvents` is the history.** Every addition, change and undo adds one row in the same transaction as the change to `Facilities`. `Before` and `After` record the state either side of the change, including the count, the time, whether the facility was removed and where it was, so an undo copies `Before` back exactly, and a retried save is answered from `After`.
- **`LastingChanges` holds what students asked for.** An addition gets one too, so the team's list comes from one table. Facilities saved before #305 have none, which makes them confirmed. Rejecting deletes `Name` and `Details`.
- **Older events keep their meaning.** Events saved before moves hold no position, and an undo of one leaves the position as it is. Events saved before groups hold no quantity or count; an undo of one treats the facility as one, with none faulty if it was working and no count otherwise.
- **Rows saved before groups** became groups of one (`quantity` 1, `faultyCount` 0 if working, otherwise `null`: no count is made up). Each row's version, and each event's, counts its events so far. The additive `AddConfirmedWorkingCounts` migration adds nullable current/before/after working counts without inventing checked working units for old faulty reports.
- **`UndoesEventId` is unique,** so the database itself stops one update being undone twice.
- **`RequestId` is unique,** so one save is recorded once, however often it is retried. It is the app's `Idempotency-Key`. `RequestFingerprint` is a SHA-256 of what that save asked for, so a repeat is answered from it only when it asks for the same thing.
- **Each change locks the facility's row** (`SELECT ... FOR UPDATE`), then checks the request ID, then the version, so two changes to one facility never interleave and a change made from an old version is refused.

## Secrets and settings

| Setting | Local machine | Render |
|---|---|---|
| Database connection | user secret `ConnectionStrings:Orion` (Neon `dev` branch) | environment variable `ConnectionStrings__Orion` (`production` branch) |
| Team passphrase | user secret `Team:Passphrase`, any value that is not blank | environment variable `Team__Passphrase` |
| Test database | user secret `ConnectionStrings:OrionTest`, or `ORION_TEST_DATABASE` | CI starts its own PostgreSQL |
| The site's address | `http://localhost:5173`, in `appsettings.Development.json` | `https://orion-campus-map.orion-campus.workers.dev`, in `appsettings.json` |
| Google sign-in (#323) | user secrets `Authentication:Google:ClientId` and `Authentication:Google:ClientSecret`; ask Zachary-8023 | environment variables `Authentication__Google__ClientId` and `Authentication__Google__ClientSecret` |
| Secret shared with the Worker | `development-only`, in `appsettings.Development.json` | environment variable `Site__ProxySecret`; the Worker secret `PROXY_SECRET` on Cloudflare |
| The API's own address on Render | not needed: Vite forwards `/api` | repository variable `VITE_API_BASE_URL`, used by `cloudflare.yml` (the Worker's `API_ORIGIN`), `deploy-api.yml` and `keep-api-awake.yml`, which reach Render directly |
| Cloudflare deploy | not needed | repository secret `CLOUDFLARE_API_TOKEN` and repository variable `CLOUDFLARE_ACCOUNT_ID`, used by `cloudflare.yml` |

Never commit a connection string, the passphrase, the Google client secret or the Worker's secret. `VITE_API_BASE_URL` keeps its name, but it is no longer built into the web app. Ask Zachary-8023 for the `dev` connection string; never use the production one locally.

Without a connection string, with a blank passphrase, without `Site:Address`, with a blank `Site:ProxySecret` or without the Google client ID and secret, the API does not start.

To run everything locally, see the README. The API tests create a database of their own for each run and drop it afterwards, so they never change a database anyone else uses; the connection they are given needs permission to create databases.

## Building on this

| Ticket | Start from | Notes |
|---|---|---|
| #150 Add form | `addFacility(input, requestId)`, with the location from #168's `onPickLocation` | Check the fields with `newFacilitySchema` before sending, so the form shows messages without a round trip. The new facility appears on the next refresh; to show it at once, give `useSharedFacilities` an `add` function like its `updateState`. |
| #148, #151 Team screen | `listRecentUpdates` and `undoUpdate` | After an undo, load the list again. Show the 409 message as it is. Keep the passphrase in memory only, not in `localStorage`, so it is not left on a borrowed phone. |
| #157 3D refresh after updates | The `facilities` prop of `Building3D` | The list now changes after every save and refresh, so markers and the key redraw from it. |
| #133 Seed data | The app's add form, used by the team on site | The made-up demo facilities are removed, so the app shows saved facilities only. |

## Not built yet

- **Seed data (#133).** The team adds the first facilities on site. Until then, buildings show no recorded facilities.
- **Official facilities from the map data,** the `kind: official | added` split, outdoor facilities and the `other` type are in the ADR 0002 proposal (#228), not in this build.
- **Checking an added facility's place on the server** (#238, raised on #236). The API does not yet check that the point lies on the chosen floor, that the room exists, or that a `study` facility is in a room that may be listed as a study space. These checks need the floor shapes and room kinds, which only the browser reads from the map data (ADR 0001). Until the server can read them too, the add form (#150) must apply the study-space rule, and the team rejects mistakes.
- **Rate limits are in memory,** so they hold for one API instance only. Several instances would need a shared store.
