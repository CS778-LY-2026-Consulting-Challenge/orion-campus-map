# Sign-in issue plan

Date: 15 December 2026, updated after the review of #321, and on 17 December 2026 when Google became the only way to sign in (#322). The design is in [Sign-in and roles](2026-12-15-sign-in-and-roles.md), and the decision in [ADR 0003](../adr/0003-optional-accounts-for-roles-and-saved-places.md).

The issues are on the board. **Each issue's text is the current version**; this page shows how they fit together. The board clean-up, the gaps and the ideas for bringing people back, which are not about sign-in, are in [Sprint 2 board clean-up](2026-12-15-sprint-2-board-clean-up.md).

## Tree

```text
#293 Sprint 2 Research
└─ #313 Research: sign-in for Volunteers and the team (decided: build)
   └─ #322 Spec: Sign in, and give each role its own permissions
      ├─ #338 Choose the host                           HITL  P0  Sprint 2
      ├─ #323 Register with Google                      HITL  P0  Sprint 2
      ├─ #339 Ask the teaching team, test Uni accounts  HITL  P0  Sprint 2
      ├─ #324 Move the web app to the new host          AFK   P0  Sprint 2
      ├─ #325 Sign in, sign out, delete my account      AFK   P0  Sprint 2
      ├─ #326 Invite people, check with own account     AFK   P0  Sprint 2
      ├─ #340 Check sign-in on the live site, phones    HITL  P0  Sprint 2
      ├─ #329 Delete old accounts and author details    AFK   P0  within 30 days of #326 going live
      ├─ #327 Verify                                    AFK   P1
      ├─ #328 Suspend an account                        AFK   P1
      ├─ #330 My changes                                AFK   P1
      ├─ #331 Retire the team passphrase                HITL  P1
      ├─ #341 Save places on the phone                  AFK   P1
      ├─ #332 Saved places and follows on my account    AFK   P1
      ├─ #333 Two ways on one account (not planned)     AFK   P1
      └─ #334 Volunteers choose their alerts            AFK   P2

#292 Sprint 2 Build
└─ … #335 Keep the API awake, #336 Installable web app, #337 "Still working?" on old cards
```

## What blocks what

```text
#338 host ──┬─> #323 register ──┬─> #339 teaching team ──────────────┐
            │                   └─> #325 sign in ──┬─> #326 roles ──┤
            └─> #324 move host ─────────────────────┼───────────────┼─> #340 live check ──> #331 retire passphrase
                                                    │               │
                                                    │               ├─> #329 clean-up
                                                    │               ├─> #327 Verify  (also #296)
                                                    │               ├─> #328 suspend
                                                    │               ├─> #330 My changes
                                                    │               └─> #334 Volunteer alerts
                                                    ├─> #333 (not planned)
                                                    └─> #332 on my account (also #341, #299)
#341 saved places on the phone ──> #332
#324 ──> #336 installable web app        #296 ──> #337 "Still working?"
```

- **Building sign-in does not wait for the new host.** Locally, the Vite dev server already makes the web app and the API one site, and tests use made-up replies. Only the live check (#340) waits for #324.
- **Asking the teaching team does not block building.** It blocks only the live check, which must pass before real students sign in.
- Repair alerts and reports are not written yet: they wait for the decision on #312.

## Timetable

| When | What |
|---|---|
| By 18 December | #338: choose the host. Choose the two owners of the registrations. Ask the teaching team (#339) |
| 4 to 8 January | #323, then #324 and #325 side by side, then #326 and #340 |
| Next sprint | #329 first, then the P1 and P2 issues |

The five days in January fit the Sprint 2 issues at most. If #326 does not fit, it is the first thing next sprint, and the passphrase keeps working meanwhile. #329 must go live within 30 days of #326, because that is when the first author details are due to be deleted.

#149 belongs to the owner of #305 and #306, and waits for #300 and #304. Whoever builds sign-in should not start it and #149 at the same time.

## Text changed on existing issues

Made on 15 December, after the team's decision:

| Issue | Change |
|---|---|
| #292 | "Students never need an account, but may have one"; Volunteers and Admins sign in, and the passphrase works until every Team member is an Admin. "Student accounts" removed from Out of Scope |
| #296 | Verify (#327) settles an Uncertain state at once |
| #299 | Keeping the list on an account is #332; this one stays in the browser |
| #307 | Volunteers check these once they can sign in; their own changes go live at once |
| #308 | Covers signing in, roles, Verify, suspending and removing a role |
| #149, #309 | "The team can undo" notes that an Admin undoes once sign-in is live |
| #312, #314, #315 | A "From the sign-in decision" section |
| #313 | Renamed "Research: sign-in for Volunteers and the team", boxes ticked, decision posted |

#306 was already closed, so it was not changed.
