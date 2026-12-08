---
status: proposed
---

# The database keeps facility references and update events, and nothing about people

Students update states without signing in. PostgreSQL, reached only through our C# API, holds what Orion owns: Added facilities, the state of Official facilities, and a history of every change. It holds no map data (ADR 0001) and nothing that identifies a person, so updates, undo, counts and later analysis all work from anonymous events.

## Tables and keys

```text
facilities            id uuid PK
                      kind: official | added
                      mapsindoors_location_id: unique; official only
                      building_code, floor_id: both empty for an outdoor facility
                      room_id: Room key, if the facility is in a room
                      type, other_label (at most 30 characters), lng, lat: added only
                      condition, presence: current state
                      updated_at, removed_at
facility_events       id bigint PK; facility_id; kind: added | state | details | undo | removed
                      new and previous condition and presence
                      undoes_event_id: unique, so an event is undone once
                      actor: student | team; at: server time
                      Rows are only ever added.
event_counts          event_id PK; seen; thanks
event_confirmations   (event_id, browser_id) PK; browser_id differs per event; Sprint 3
rooms, room_events    When room updates are built; keyed by the Room key from ADR 0001
```

There is no building table: building details come from the map data, and rows carry the building code.

## Rules

- **Official facilities get a row the first time someone updates one,** after the API checks the ID against the building's map data. Until then they show Unknown. The official types are toilets, showers, lifts, drinking fountains, bike stores inside buildings, kitchens and parent spaces; not stairs or car parks.
- **Anyone can update a facility's state; only the team or a Volunteer can add a facility.** Volunteers need sign-in (Sprint 3), so in Sprint 2 only the team adds facilities. Other is handled like any fixed type, so no added facility waits to be checked.
- **Every change adds an event and updates the facility's current state in one transaction.** `updated_at` is a copy of the latest event's time. Undo adds an event that restores the previous values, and is refused if a newer event exists. After an undo, the card shows the time of the update now shown again.
- **No user table, IP address, device or name is stored.** `actor` says only student or team. Rate limits per IP address are kept in memory, which works for one API instance only; with several instances on AWS they need a shared store, decided with hosting.
- **Seen count and Thanks are totals.** Each browser sends each at most once per update, and the server keeps only the totals, so there is no visit history. The once-per-browser limit is kept only in the browser, so anyone can inflate the totals; they are not trusted for rewards or analysis. A contributor sees the counts for their own updates because their browser remembers the IDs of the updates it sent.
- **Confirmations need distinct people,** so they store a browser ID that is different for every event: `HMAC(secret kept in the browser, event_id)`. Rows from different events cannot be linked to one browser. Those rows are deleted once the event is no longer the current state.
- **The team passphrase** is kept in a server-side secret (an ignored `.env` file locally, a secrets store on AWS), never in a `VITE_` variable. The API compares it in constant time and rate-limits failed attempts.

## Considered Options

- **Create rows for every Official facility ahead of time.** Copies more map data and needs a bulk import, for no visible difference.
- **Separate tables for Official and Added facilities.** Their state, history and undo are the same.
- **Store only the current state.** Undo and analysis both need the history.
- **Count Seen per person.** Needs a per-browser record of every view, which is a visit history.

## Consequences

- The shared types in `web/src/shared/types.ts` change for the current plan; these lists will change as the plan develops:
  - `Facility.floorId` becomes nullable for outdoor facilities.
  - `facilityTypeSchema` becomes the official types, the types the team can add, and `other`, with an `otherLabel` of at most 30 characters.
  - `Facility` gains `kind: 'official' | 'added'`.
  - `name` and `details` stay in the shared type but are not stored: an Official facility's come from the map data; an Added facility's `name` comes from its type or `otherLabel`, and its `details` is null for now.
- Analysis, such as weekly not-working updates by type, reads `facility_events`; summary tables are decided later.
- A contributor's own counts are lost if their browser data is cleared or they change phone. Badges wait for sign-in.
- Until the API is ready, Added facilities are saved in the browser behind the same storage interface, so the cards do not change when the backend takes over. Facilities saved in browsers are not imported.
