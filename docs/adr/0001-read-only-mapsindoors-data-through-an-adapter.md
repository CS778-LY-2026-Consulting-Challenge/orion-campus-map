---
status: proposed
---

# Our backend reads MapsIndoors UoA data and keeps no copy

This replaces the decision recorded at #79 that the browser calls MapsIndoors and converts the data itself.

Map data (buildings, floors, rooms and Official facilities) comes from the read-only MapsIndoors UoA API, without the MapsIndoors SDK. Our C# API fetches one building at a time and converts it to our own types, so the server can check that every room or facility ID in an update is real. The browser never calls MapsIndoors. The API also removes accommodation floors and childcare centres, so the browser never receives hidden places; this is a smaller benefit, because the official public map downloads the same data. Map data is held only in a short-lived cache, never in the database; the database stores references to it (ADR 0002). Student updates are never sent back to MapsIndoors.

We build this in two steps: first the API passes one building's source data through to the browser's existing adapter, then the conversion and filtering move into C#. In step 2 the header comment in `web/src/map/adapter.ts` ("Map data enters the app only here") is updated.

## IDs

- **Room:** building, floor and room code, such as `315-4/315-033`, plus the list of its MapsIndoors location IDs. The source splits some rooms into several records with the same code (`315-033` is three), and a Room is one place. A room with no code uses its MapsIndoors ID.
- **Official facility:** the MapsIndoors location record's `id`, such as `257289e4e6874f3ca3c23a2d`. It is the ID the official map puts in its address, and the only one drinking fountains have.

## Considered Options

- **The browser calls MapsIndoors (the previous design).** The per-building request (`locations?building=`) makes this small: Kate Edger is about 38 KB compressed, against 3.3 MB for the whole City Campus. Rejected mainly because the server could not check that an ID in an update is real. Hidden floors would also still reach the browser.
- **The MapsIndoors SDK.** Ties the app to its map view and to Google or Mapbox.
- **A stored copy in PostgreSQL.** The permission recorded in #80 covers storing room IDs, not a copy, and a copy needs a sync job.
- **Key rooms by MapsIndoors ID.** A split room would have several keys, and an update would show on only one of its shapes.

## Consequences

- The map needs our API to be up, and MapsIndoors to be up whenever the cache is empty. The cache strategy is not decided yet.
- Whether MapsIndoors IDs survive a re-import is unknown; building 315's record was created and last modified on 21 May 2026. A daily job checks every stored ID, tries to match a missing one again by room code and type, and otherwise marks it for the team. It deletes nothing.
- The browser's one-day copy (`web/src/map/saved.ts`) is reviewed with the cache strategy once the browser reads our API.
- Checked against the official map and the MapsIndoors responses on 7 December 2026.
