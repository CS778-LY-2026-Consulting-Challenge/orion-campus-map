---
status: proposed
---

# The database keeps facility references and update events, and nothing about people

Students update states without signing in. PostgreSQL, reached only through our C# API, holds what Orion owns: Added facilities, the state of Official facilities, the lasting changes waiting for a check, and a history of every change. It holds no map data (ADR 0001) and nothing that identifies a person, so updates, undo, counts and later analysis all work from anonymous events.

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
facility_events       id bigint PK; facility_id
                      kind: added | state | approved | rejected | undo
                      (moved, edited, removed: from before changes waited)
                      the facility's values before and after
                      undoes_event_id: unique, so an event is undone once
                      lasting_change_id: the change that was approved or rejected
                      actor: student | team; at: server time
                      Rows are only ever added; only a rejected change's text is deleted.
lasting_changes       id bigint PK; facility_id; kind: added | edited | removed
                      status: waiting | approved | rejected | duplicate; at: server time
                      the new values of what a correction changes, and nothing else
event_counts          event_id PK; seen; thanks
confirmations         (facility_id, report_version, browser_key) PK; is_reporter; Sprint 2 (#296)
                      facilities also keep report_version and a confirmations total
rooms, room_events    When room updates are built; keyed by the Room key from ADR 0001
```

There is no building table: building details come from the map data, and rows carry the building code.

## Rules

- **Official facilities get a row the first time someone updates one,** after the API checks the ID against the building's map data. Until then they show Unknown. The official types are toilets, showers, lifts, drinking fountains, bike stores inside buildings, kitchens and parent spaces; not stairs or car parks.
- **Anyone can update a facility's state, and it shows at once.** It wears off with time, and the next report replaces it.
- **Anyone can send a lasting change; the team checks it** (#305, #306, agreed 15 December 2026). An added facility shows to everyone at once, marked Unconfirmed until the team approves it. A correction or a removal changes nothing until then: everyone keeps seeing the old values and the old place. Moving is a correction, so it waits too. Other is handled like any fixed type. Facilities saved before this rule count as approved.
- **Waiting corrections hold only what they change,** so two of them for one facility do not overwrite each other. If both change the same thing, the team sees the first one's value as the old value of the second.
- **Rejecting deletes the free text a student typed,** because a name or details can say something about a person. The record that a change was rejected stays, without the text. Rejecting an addition takes the facility off the map and deletes its text from every update about it. Rejecting a correction that was approved and then undone also deletes its text from the updates in between.
- **The team can undo its own decision.** The change then waits for a check again. Deleted text does not come back.
- **Every change people see adds an event and updates the facility's current state in one transaction.** A correction or a removal adds its event when the team decides. `updated_at` is a copy of the latest event's time. Undo adds an event that restores the previous values, and is refused if a newer event exists. After an undo, the card shows the time of the update now shown again.
- **No user table, IP address, device or name is stored.** `actor` says only student or team. Rate limits per IP address are kept in memory, which works for one API instance only; with several instances on AWS they need a shared store, decided with hosting.
- **Seen count and Thanks are totals.** Each browser sends each at most once per update, and the server keeps only the totals, so there is no visit history. The once-per-browser limit is kept only in the browser, so anyone can inflate the totals; they are not trusted for rewards or analysis. A contributor sees the counts for their own updates because their browser remembers the IDs of the updates it sent.
- **Confirmations need distinct people,** so they store a browser key that is different for every report: `HMAC(secret kept in the browser, "{facility id}:{report version}")`, where the report version is the facility's version right after the report. Rows from different reports cannot be linked to one browser. Those rows are deleted once the report is no longer the current state: a new report, an undo that changes the state, an approved new total, or the facility leaving the map. The reporting browser sends its key for the new report too (the version is `If-Match` plus one; an addition sends the ID the app chose and version 1), so it cannot confirm its own report.
  - *Changed in #296:* this was `HMAC(secret, event_id)` in a table `event_confirmations`. The browser does not know the event ID when it reports, so it could not make its own key; the report version it can work out beforehand, and it is just as unlinkable.
  - *Limit:* the browser makes its own keys, so one person can send several and confirm a report alone. Only the per-network write limit stands in the way. That is the cost of staying anonymous, as for Seen and Thanks.
- **The team passphrase** is kept in a server-side secret (an ignored `.env` file locally, a secrets store on AWS), never in a `VITE_` variable. The API compares it in constant time and rate-limits failed attempts.

## Considered Options

- **Create rows for every Official facility ahead of time.** Copies more map data and needs a bulk import, for no visible difference.
- **Separate tables for Official and Added facilities.** Their state, history and undo are the same.
- **Store only the current state.** Undo and analysis both need the history.
- **Count Seen per person.** Needs a per-browser record of every view, which is a visit history.
- **Hide an added facility until it is checked.** A student who adds something would not see it help anyone, and the team would have to check quickly. Marking it Unconfirmed is honest and keeps it useful.
- **Let a newer correction replace a waiting one.** Simpler, but one student's change would be lost without anyone seeing it.
- **Keep rejected text for the record.** It could hold personal information, and nobody needs it once it is rejected.

## Consequences

- The shared types in `web/src/shared/types.ts` change for the current plan; these lists will change as the plan develops:
  - `Facility.floorId` becomes nullable for outdoor facilities.
  - `facilityTypeSchema` becomes the official types, the types the team can add, and `other`, with an `otherLabel` of at most 30 characters.
  - `Facility` gains `kind: 'official' | 'added'`.
  - `name` and `details` stay in the shared type but are not stored: an Official facility's come from the map data; an Added facility's `name` comes from its type or `otherLabel`, and its `details` is null for now.
- Analysis, such as weekly not-working updates by type, reads `facility_events`; summary tables are decided later.
- A contributor's own counts are lost if their browser data is cleared or they change phone. Badges wait for sign-in.
- Until the API is ready, Added facilities are saved in the browser behind the same storage interface, so the cards do not change when the backend takes over. Facilities saved in browsers are not imported.
