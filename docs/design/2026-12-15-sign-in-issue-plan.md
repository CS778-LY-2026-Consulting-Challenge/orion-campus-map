# Sign-in issue plan

Date: 15 December 2026, updated after the team agreed the design on #316. The design is in [Sign-in and roles](2026-12-15-sign-in-and-roles.md).

**The spec and its issues are on the board:** spec #322; A #323, B #324, C #325, D #326, E #327, F #328, G #329, H #330, I #331, J #332, K #333, L #334. The comment for #313 is posted, and the text changes to existing issues below are made, except #306, which was already closed. The board clean-up, the gaps and the ideas for bringing people back, which are not about sign-in, are now in [Sprint 2 board clean-up](2026-12-15-sprint-2-board-clean-up.md).

## Timetable

| When | What |
|---|---|
| By 18 December | Record the decision on #313. Ask the teaching team about University accounts. Choose the two owners of the registrations |
| 4 to 8 January | A, then B and C side by side, then D |
| Next sprint | E to L |

This is one design, built in small steps; the order follows what depends on what. The five days in January fit A to D at most. If D does not fit, it is the first thing next sprint, and the passphrase keeps working meanwhile. G must go live within 30 days of D, because that is when the first author details are due to be deleted.

#149 belongs to the owner of #305 and #306, and waits for #300 and #304. Whoever builds sign-in should not start it and #149 at the same time.

## Comment for #313

> **Decision: build**, agreed on #316 on 15 December 2026.
>
> - Research: `docs/research/2026-12-15-sign-in.md`
> - Design: `docs/design/2026-12-15-sign-in-and-roles.md`. Its **Decisions** section is the only list of what we decided.
> - ADR 0003 records what changes in ADR 0002.
>
> In short:
>
> - Nobody needs an account. Anyone may sign in with Google or Microsoft, and we keep an account number, not the email address, full name or photo.
> - Four roles: Visitor, Member, Volunteer, Admin. No separate Maintainer.
> - Volunteers verify states and check changes; their own changes go live at once, and an Admin can undo them.
> - Admins invite, remove roles and suspend. Only the owner deletes an account.
> - The session is a cookie that scripts cannot read, so the web app moves from GitHub Pages to a host that forwards `/api` to the API.
> - No coins or shop for now. Saved places and follows can be kept on the account if the person chooses; routines never.
>
> Still open: which host, who owns the registrations, and whether University accounts may sign in. The issues are on the board under the spec.

## Text to change on existing issues

| Issue | Change |
|---|---|
| #292 | "It uses the team passphrase until sign-in is decided" becomes "Volunteers and Admins sign in (see the sign-in spec). The team passphrase also works until every Team member has signed in as Admin" |
| #292 | "No accounts for students" becomes "Students never need an account, but may have one". Remove "student accounts" from Out of Scope |
| #296 | Add: "A Volunteer's **Verify** settles an Uncertain state at once. That is a separate issue under the sign-in spec" |
| #299 | Add: "Keeping the list on an account is a separate issue. This one stays in the browser" |
| #306, #307 | Add: "Volunteers check these once they can sign in. A Volunteer's or an Admin's own change goes live at once" |
| #308 | Add: "Covers signing in, each role's permissions, Verify, suspending, and removing a role" |
| #149, #309 | When sign-in is live, "The team can undo" becomes "An Admin can undo" |
| #312 | Add: "There is no separate Maintainer role. If the decision is build, Volunteers get the repair list. Please check whether building staff should also be able to approve map changes. Also decide what people can report, and who receives it" |
| #313 | Title: change "Volunteers and maintainers" to "Volunteers and the team". Post the comment above, tick the boxes, and close it once the spec and its issues are on the board |
| #314 | Add: "No coins or shop for now (decided on #316). Look at the kiwi reacting when someone sends an update" |
| #315 | Add: "If the decision is build, posting and claiming use the Member account from the sign-in design. Reported posts go to Admins, who can suspend the author" |

## New issues

The spec and A to D go in the Sprint 2 milestone; E to L go in the next one.

| Draft | Title | Size | Priority | Type | Blocked by |
|---|---|---|---|---|---|
| Spec | Sign in, and give each role its own permissions | - | P0 | - | - |
| A | Choose the host, register with Google and Microsoft, and test University accounts | S | P0 | HITL | - |
| B | Move the web app to a host that forwards `/api` to the API | M | P0 | AFK | A |
| C | Sign in, sign out and delete my account | L | P0 | AFK | A, B |
| D | Invite Volunteers and Admins, and let them check changes with their own account | L | P0 | AFK | C |
| E | Let Volunteers verify a facility's state | M | P1 | AFK | D, #296 |
| F | Let Admins suspend an account | M | P1 | AFK | D |
| G | Delete old accounts and author details automatically | S | P0; within 30 days of D going live | AFK | D |
| H | Show people what happened to the changes they sent | S | P1 | AFK | D, G |
| I | Retire the team passphrase | S | P1 | HITL | D |
| J | Keep saved places and follows on my account | M | P1 | AFK | C, #299, saved places on the phone |
| K | Use both Google and Microsoft on one account | S | P1 | AFK | C |
| L | Let Volunteers choose which alerts they receive | S | P2 | AFK | D |

Not written yet, because they wait for #312: the repair list for Volunteers, and reports.

### Spec: Sign in, and give each role its own permissions

**Labels:** feature

```markdown
## Problem Statement
Everyone on the team shares one passphrase to check changes. We cannot give a Volunteer access without giving them everything, cannot tell who made a decision, and cannot remove or stop one person.

## Solution
Anyone can sign in with Google or Microsoft, and nobody has to. Each role allows certain actions, and the server checks it. Students still need no account for anything that works today.

## User Stories
1. As a student, I want to use the map and send updates without an account.
2. As a Volunteer, I want to sign in with an account I already have, so that I can check changes.
3. As a Volunteer, I want to verify a facility's state, so that students can trust it at once.
4. As a Volunteer, I want my own changes to go live at once, so that I do not wait for someone else.
5. As an Admin, I want to invite a Volunteer with a link, and remove them again.
6. As an Admin, I want to suspend the author of a bad change or post, without seeing who they are.
7. As an account holder, I want to delete my account and what it holds.
8. As a student, I want to see whether my changes were approved.
9. As a student, I want to keep my saved places and the facilities I follow when I change phones.

## Implementation Decisions
See `docs/design/2026-12-15-sign-in-and-roles.md` and ADR 0003.

## Testing Decisions
- Test each role through the API's public behaviour, including refusals.
- Tests use made-up accounts and never contact a sign-in company.

### Acceptance matrix
| ID | Acceptance criterion |
|---|---|
| L-AC01 | Without an account, everything that works today still works. |
| L-AC02 | A person signs in with Google or Microsoft on an iPhone, an Android phone and a laptop, and returns to the same place. |
| L-AC03 | The session is a cookie that scripts cannot read, and a request that changes something from another site is refused. |
| L-AC04 | A Volunteer can approve and reject changes, and verify states. They cannot undo, invite people or suspend. |
| L-AC05 | A Volunteer's or an Admin's own lasting change goes live at once, and an Admin can undo it. |
| L-AC06 | When an Admin removes a role or suspends an account, the person's next request is refused. |
| L-AC07 | A quick update, and a Verify, store no account. |
| L-AC08 | Deleting an account removes its details, and the map stays the same. |
| L-AC09 | We store no email address, photo, or full name from Google or Microsoft. |
| L-AC10 | Saved places and follows reach the server only if a signed-in person turned that on. |

## Out of Scope
A code by email, other ways to sign in, coins and a shop, routines on the account, badges, public profiles, rankings, and Admins deleting accounts.
```

### A: Choose the host, register with Google and Microsoft, and test University accounts

**Labels:** ready-for-human

```markdown
## Parent
<spec issue>

## What to do
Choose where the web app will live, register the app with Google and Microsoft, and find out early whether University accounts can sign in.

## Done when
- [ ] The host is chosen and written on this issue: it can forward `/api` and `/signin-…` to Render with a simple rule, its free plan fits, and it shows a preview of each pull request
- [ ] Two Team members own each registration, and the public contact address is not a personal one
- [ ] The sign-in page has a home page link and a privacy page link
- [ ] Return addresses are set for the new site and for localhost
- [ ] The client secrets are only in Render's settings and in developers' user secrets
- [ ] A University account and a personal account are tried with each company in a small test, and the results are written on this issue
- [ ] The Google app is moved from Testing to Production
- [ ] The teaching team's answer about University accounts and privacy is recorded, without names

## Blocked by
None (can start immediately)

## Needs input from
The teaching team; the whole team for the host
```

### B: Move the web app to a host that forwards `/api` to the API

**Labels:** feature, ready-for-agent

```markdown
## Parent
<spec issue>

## What to do
Publish the web app on the host chosen in A, at the root of its address, and forward `/api/…` and `/signin-…` to the API on Render, so that the browser sees one site.

## Done when
- [ ] Each push to main publishes the web app on the new host, and each pull request gets a preview
- [ ] The web app calls the API at `/api` on its own site, in production as in development
- [ ] The API builds return addresses from a public address set in its settings
- [ ] The host sends a content security policy that limits which scripts can run
- [ ] The old GitHub Pages address points people to the new one
- [ ] The README and the saving guide give the new address
- [ ] Everything that works today still works on an iPhone and an Android phone

## Blocked by
A

## Needs input from
None
```

### C: Sign in, sign out and delete my account

**Labels:** feature, ready-for-agent

```markdown
## Parent
<spec issue>

## What to do
Replace the "Sign in" placeholder under Me with a working sign-in, from the button to the database. Everyone who signs in becomes a Member.

## Done when
- [ ] Anyone can sign in with Google or Microsoft, and returns to the same building, floor and card, with an unfinished form still filled in
- [ ] The sheet says what we keep before the person continues
- [ ] The app never asks anyone to sign in by itself, and #292 says accounts are optional
- [ ] Cancelling, a failure, an ended session and a sleeping API each show a clear message, and the map still works
- [ ] Inside a chat app's browser, the app suggests opening Safari or Chrome
- [ ] The session is an `HttpOnly`, `Secure`, `SameSite=Lax` cookie with the `__Host-` prefix, and lasts 30 days from signing in
- [ ] The account and session are made in `OnTicketReceived`, and no temporary sign-in cookie is set
- [ ] A request that changes something is refused unless its `Origin` is our site, and `returnTo` accepts only paths on our site
- [ ] Starting a sign-in and the sign-in reply are rate-limited
- [ ] Signing out ends the session on the server
- [ ] Deleting the account removes it and its sessions, and its waiting changes stay without an author
- [ ] The database holds only a hash of each session. No email address, photo, or full name from Google or Microsoft is saved or logged
- [ ] Looking at the map and sending updates still need no account

## Blocked by
A, B

## Needs input from
None
```

### D: Invite Volunteers and Admins, and let them check changes with their own account

**Labels:** feature, ready-for-agent

```markdown
## Parent
<spec issue>

## What to do
Add the People screen for Admins, and make the existing checks use the person's role. The first Admin is set directly in the database. The team passphrase still works.

## Done when
- [ ] A short guide says how a Team member sets the first Admin in the database
- [ ] An Admin makes an invitation link for a Volunteer or an Admin. It works once and for 7 days, and the database holds only its hash
- [ ] Accepting an invitation is rate-limited, and the invited person types the name the team will see
- [ ] A Volunteer sees, approves and rejects waiting changes, and is refused for recent updates, undo, and People
- [ ] Waiting changes are shown in the order they arrived, whoever sent them
- [ ] A Volunteer's or an Admin's own lasting change goes live at once, shows in Recent updates, and an Admin can undo it
- [ ] An Admin can do everything the passphrase allows today
- [ ] An Admin sees everyone with a role and can remove one, including another Admin's. The person becomes a Member, their name is deleted, and their next request to check a change is refused
- [ ] No change leaves the app without an Admin
- [ ] Volunteer and Admin sessions last 12 hours from signing in, and getting or losing a role ends the person's other sessions
- [ ] Who sent and who decided a change is kept on the lasting change, never in the update history
- [ ] A quick update sent while signed in stores no account
- [ ] Tests cover every row of the roles table

## Blocked by
C

## Needs input from
None
```

### E: Let Volunteers verify a facility's state

**Labels:** feature, ready-for-agent

```markdown
## Parent
<spec issue>

## What to do
Add **Verify** to a facility card for Volunteers and Admins. They choose the state they see, and it is settled at once.

## Done when
- [ ] Only Volunteers and Admins see Verify, and the server refuses it from anyone else
- [ ] A verified Not working or Absent is not Uncertain, whatever the number of confirmations
- [ ] The event's `Actor` is `volunteer`, and it stores no account
- [ ] Verify is the only event with that actor
- [ ] Recent updates shows verified states, and an Admin can undo them

## Blocked by
D, #296

## Needs input from
None
```

### F: Let Admins suspend an account

**Labels:** feature, ready-for-agent

```markdown
## Parent
<spec issue>

## What to do
Let an Admin stop an account from doing harm, starting from what it did, without seeing who the person is.

## Done when
- [ ] An Admin can suspend from a waiting change, from a lasting change in Recent updates, and from People
- [ ] A change with no author offers no button, and the server refuses it
- [ ] A suspended account's sessions end. It can still sign in, but only to sign out or delete the account
- [ ] Anything that works without an account still works for the person
- [ ] Their waiting changes stay in the queue
- [ ] People lists suspended accounts with the date, and an Admin can lift the suspension
- [ ] An Admin can suspend another Admin, but never the last Admin who is not suspended
- [ ] Every suspension and lifting is recorded with who did it

## Blocked by
D

## Needs input from
None
```

### G: Delete old accounts and author details automatically

**Labels:** feature, ready-for-agent

```markdown
## Parent
<spec issue>

## What to do
Keep the promise about how long we keep things.

## Done when
- [ ] An account nobody has signed in to for 90 days is deleted, suspended or not, except the last Admin
- [ ] Who sent and who decided a lasting change is deleted 30 days after the decision
- [ ] Expired sessions and invitations are deleted
- [ ] The clean-up runs when the API starts and once a day
- [ ] The privacy page says the same times
- [ ] The guide says how to delete all accounts when the project ends

## Blocked by
D

## Needs input from
None
```

### H: Show people what happened to the changes they sent

**Labels:** feature, ready-for-agent

```markdown
## Parent
<spec issue>

## What to do
Show signed-in people what happened to their lasting changes.

## Done when
- [ ] Me lists the lasting changes they sent while signed in, until 30 days after each was decided: Waiting, Approved, Rejected, or Live
- [ ] With no changes yet, it says something welcoming
- [ ] Only the person sees their own list

## Blocked by
D, G

## Needs input from
None
```

### I: Retire the team passphrase

**Labels:** ready-for-human

```markdown
## Parent
<spec issue>

## What to do
When every Team member has signed in as an Admin, remove the passphrase.

## Done when
- [ ] Every Team member has signed in as an Admin
- [ ] The API no longer accepts the passphrase, and the secret is removed from the server
- [ ] The app no longer asks for it
- [ ] The guide says how to set a role in the database if every Admin loses access
- [ ] The README, the glossary and the saving guide are updated

## Blocked by
D

## Needs input from
The whole team
```

### J: Keep saved places and follows on my account

**Labels:** feature, ready-for-agent

```markdown
## Parent
<spec issue>

## What to do
Saved places and followed facilities stay in the browser. Let a signed-in person choose to keep them on their account, so that they work on all their phones.

## Done when
- [ ] Saving places and following still work without an account, exactly as before
- [ ] "Use on all my phones" is off until the person turns it on, and says what is kept
- [ ] After signing in on a second phone, the same lists and alerts appear
- [ ] The same change alerts a person once, not once per phone
- [ ] Following an Official facility with no row yet creates its row, after the same ID check as a first update
- [ ] Turning it off, or deleting the account, deletes the lists from the server
- [ ] Nobody else can see the lists, including Admins
- [ ] Routines, if they exist, are never sent

## Blocked by
C, #299, the issue for saved places on the phone

## Needs input from
None
```

### K: Use both Google and Microsoft on one account

**Labels:** feature, ready-for-agent

```markdown
## Parent
<spec issue>

## What to do
Let one person connect both companies, so that losing one does not lock them out.

## Done when
- [ ] A signed-in person can add the other company under Me, and remove one, but not the only one
- [ ] A company account that already belongs to someone else's Orion account is refused, with a clear message
- [ ] Two accounts are never joined because their email addresses match

## Blocked by
C

## Needs input from
None
```

### L: Let Volunteers choose which alerts they receive

**Labels:** feature, ready-for-agent

```markdown
## Parent
<spec issue>

## What to do
Volunteers see every waiting change at first. Let them narrow it to buildings, facility types or kinds of alert.

## Done when
- [ ] With nothing chosen, a Volunteer sees everything, as before
- [ ] A Volunteer can choose buildings, facility types and kinds of alert, and change them later
- [ ] Changes outside their choice still appear in the full list, so nothing is hidden for good

## Blocked by
D

## Needs input from
None
```
