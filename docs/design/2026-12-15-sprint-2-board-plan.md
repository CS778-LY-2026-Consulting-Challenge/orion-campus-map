# Sprint 2 board and issue plan: sign-in and clean-up

Date: 15 December 2026. For the team to review before anyone changes GitHub.

**No issue or card has been changed yet.** The issue texts below are drafts to paste after the team decides on #313. The design is in [Sign-in and roles](2026-12-15-sign-in-and-roles.md).

## Suggested timetable

| When | What |
|---|---|
| By 18 December | Share the research on #313. The team decides. Ask the teaching team about University accounts |
| By 18 December | Finish #305 and #306, which sign-in builds on |
| 4 to 8 January | A and B, then C |
| Next sprint | D to I |

This is one design, built in small steps; the order follows what depends on what. All of it does not fit in the five days in January. B is useful alone only to test sign-in, so aim for C, and keep the passphrase working meanwhile. D must follow within 30 days of C, because that is when the first details are due to be deleted.

#149 also belongs to the owner of #305 and #306, and waits for #300 and #304. Whoever builds sign-in should not start it and #149 at the same time.

## Part 1: clean up the board

State on 15 December: 32 cards are not Done.

| # | Change | Why |
|---|---|---|
| 1 | #313: assign an owner, add to the Sprint 2 milestone, move to In progress | It is P0, due this week, and has no owner |
| 2 | #306: move together with #305 | Both are built on one branch |
| 3 | Add the Sprint 2 milestone to every open sub-issue of #292 and #293 | Only #292, #293 and #312 have it, so the milestone shows almost no work |
| 4 | Move #149, #289 and #290 to Sprint 2 | Their milestones ended last week |
| 5 | After step 4, close the four older milestones | They will have no open issues |
| 6 | Find owners for #299, #301, #303, #307 and #308 | They are Sprint 2 work with no owner. Start #308 (QA plan) early |
| 7 | Add P0, P1 and P2 to the Priority field and use it | The field has no options; the priority is hidden in titles and text |
| 8 | Set a Size on the Sprint 2 cards | Only #281, #284 and #149 have an estimate |
| 9 | Move cards with no blocker, such as #300 and #308, to Ready | Nearly everything is in Backlog, so it is hard to see what can start |

#258 and #264 are small clean-ups that anyone can take. Keep them in Backlog.

### Text to change on existing issues

Only if the team agrees to the design:

| Issue | Change |
|---|---|
| #292 | "It uses the team passphrase until sign-in is decided" becomes "Volunteers and Admins sign in (see the sign-in spec). The team passphrase also works until everyone on the team has signed in" |
| #292 | "No accounts for students" becomes "Students never need an account, but may have one". Remove "student accounts" from Out of Scope |
| #308 | Add: "Covers signing in, each role's permissions, and removing a role" |
| #299 | Add: "Keeping the list on an account is a separate issue. This one stays in the browser" |
| #306, #307 | Add: "Volunteers can check these once they can sign in" |
| #149, #309 | When sign-in is live, "The team can undo" becomes "An Admin can undo" |
| #312 | Add: "There is no separate Maintainer role. If the decision is build, Volunteers get the repair list. Please check whether building staff should also be able to approve map changes" |
| #313 | Title: change "Volunteers and maintainers" to "Volunteers and the team" |
| #315 | Add: "If the decision is build, posting and claiming use the Member account from the sign-in design" |

## Part 2: comment for #313

> Research: `docs/research/2026-12-15-sign-in.md`. Draft design: `docs/design/2026-12-15-sign-in-and-roles.md`.
>
> **Recommendation: build.**
>
> - Students still need no account to look at the map, update a state, follow a facility or send a change.
> - Anyone may sign in, with Google or Microsoft. We keep only an account number from them, not the email address, full name or photo.
> - Signing in lets a student see whether their changes were approved, and keep the facilities they follow on all their phones.
> - One Volunteer role checks changes and follows up broken facilities. There is no separate Maintainer role.
> - An Admin invites Volunteers with a one-time link and can remove them.
> - The team passphrase keeps working until everyone on the team has signed in.
>
> Please answer by 18 December:
>
> 1. Build, change or drop?
> 2. May any student have an optional account? This changes "No accounts for students" in #292. Suggestion: yes.
> 3. Do a Volunteer's own changes also wait for someone else to check? Suggestion: yes.
> 4. May a signed-in person choose to keep the facilities they follow on their account? Suggestion: yes.
> 5. Is one Volunteer role right, with no separate Maintainer? Suggestion: yes.
> 6. Which two people will own the Google and Microsoft registrations?
>
> Still open: whether University accounts may sign in to our app. We will ask the teaching team.

## Part 3: new issues

Create these only after the decision. The spec and A to C go in the Sprint 2 milestone; D to I go in the next one.

| Draft | Title | Size | Priority | Blocked by |
|---|---|---|---|---|
| Spec | Sign in, and give each role its own permissions | - | P0 | #313 |
| A | Set up Google and Microsoft sign-in, and test University accounts | S | P0 | #313 |
| B | Sign in, sign out and delete my account | L | P0 | A |
| C | Invite Volunteers, and let them check changes with their own account | L | P0 | B, #306 |
| D | Delete old accounts and author details automatically | S | P0; within 30 days of C going live | C |
| E | Show people what happened to the changes they sent | S | P1 | C, D |
| F | Limit the team passphrase to emergencies | S | P1 | C |
| G | Keep followed facilities on my account | M | P1 | B, #299 |
| H | Use both Google and Microsoft on one account | S | P1 | B |
| I | Show Volunteers a repair list | To be decided | P1 | #312, #296, C |

### Spec: Sign in, and give each role its own permissions

**Labels:** feature

```markdown
## Problem Statement
Everyone on the team shares one passphrase to check changes. We cannot give a Volunteer access without giving them everything, cannot tell who made a decision, and cannot remove one person.

## Solution
Anyone can sign in with Google or Microsoft, and nobody has to. Each role allows certain actions, and the server checks it. Students still need no account for anything that works today.

## User Stories
1. As a student, I want to use the map and send updates without an account.
2. As a Volunteer, I want to sign in with an account I already have, so that I can check changes.
3. As an Admin, I want to invite a Volunteer with a link, and remove them again.
4. As an account holder, I want to delete my account and what it holds.
5. As a student, I want to see whether my changes were approved.
6. As a student, I want to keep the facilities I follow when I change phones.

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
| L-AC03 | A Volunteer can approve and reject changes, except their own. They cannot undo, or invite people. |
| L-AC04 | When an Admin removes a role, the person's next request is refused. |
| L-AC05 | A quick update sent while signed in is not linked to the account. |
| L-AC06 | Deleting an account removes its details, and the map stays the same. |
| L-AC07 | We store no email address, photo, or full name from Google or Microsoft. |
| L-AC08 | Following works without an account. A followed list reaches the server only if a signed-in person turned that on. |

## Out of Scope
A code by email, other ways to sign in, badges, public profiles, rankings, and accounts for lost & found.
```

### A: Set up Google and Microsoft sign-in, and test University accounts

**Labels:** ready-for-human

```markdown
## Parent
<spec issue>

## What to do
Register the app with Google and Microsoft, and find out early whether University accounts can sign in.

## Done when
- [ ] Two Team members own each registration, and the public contact address is not a personal one
- [ ] The sign-in page has a home page link and a privacy page link
- [ ] Return addresses are set for the live API and for localhost
- [ ] The client secrets are only in Render's settings and in developers' user secrets
- [ ] A University account and a personal account are tried with each company in a small test, and the results are written on this issue
- [ ] The teaching team's answer about University accounts and privacy is recorded, without names
- [ ] ADR 0003 records the decision and what it changes in ADR 0002

## Blocked by
#313

## Needs input from
The teaching team
```

### B: Sign in, sign out and delete my account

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
- [ ] Signing out ends the session on the server
- [ ] Deleting the account removes it and its sessions. The last Admin is refused
- [ ] The database holds only a hash of each session. No email address, photo, or full name from Google or Microsoft is saved or logged
- [ ] A one-time code cannot be used twice, or after it expires
- [ ] A content security policy limits which scripts can run
- [ ] Looking at the map and sending updates still need no account

## Blocked by
A

## Needs input from
None
```

### C: Invite Volunteers, and let them check changes with their own account

**Labels:** feature, ready-for-agent

```markdown
## Parent
<spec issue>

## What to do
Add the People screen for Admins, and make the existing checks use the person's role. The first Admin gets access with an invitation made with the team passphrase, which still works.

## Done when
- [ ] An Admin makes an invitation link for a Volunteer or an Admin. It works once and for 7 days, and the database holds only its hash
- [ ] The invited person types the name the team will see
- [ ] A Volunteer sees, approves and rejects waiting changes, and is refused for recent updates, undo, and People
- [ ] A Volunteer cannot check a change they sent while signed in
- [ ] An Admin can do everything the passphrase allows today
- [ ] An Admin sees everyone with a role and can remove one. The person becomes a Member, their name is deleted, and their next request to check a change is refused
- [ ] The last Admin cannot be removed
- [ ] Who sent and who decided a change is kept on the waiting change, never in the update history
- [ ] A quick update sent while signed in stores no account
- [ ] Tests cover every row of the roles table

## Blocked by
B, #306

## Needs input from
None
```

### D: Delete old accounts and author details automatically

**Labels:** feature, ready-for-agent

```markdown
## Parent
<spec issue>

## What to do
Keep the promise about how long we keep things.

## Done when
- [ ] An account nobody has signed in to for 90 days is deleted, except the last Admin
- [ ] Who sent and who decided a change is deleted after 30 days
- [ ] Expired sessions and invitations are deleted
- [ ] The clean-up runs when the API starts and once a day
- [ ] The privacy page says the same times
- [ ] The guide says how to delete all accounts when the project ends

## Blocked by
C

## Needs input from
None
```

### E: Show people what happened to the changes they sent

**Labels:** feature, ready-for-agent

```markdown
## Parent
<spec issue>

## What to do
Show signed-in people what happened to their lasting changes.

## Done when
- [ ] Me lists the lasting changes they sent in the last 30 days while signed in: Waiting, Approved or Rejected
- [ ] With no changes yet, it says something welcoming
- [ ] Only the person sees their own list

## Blocked by
C, D

## Needs input from
None
```

### F: Limit the team passphrase to emergencies

**Labels:** ready-for-agent

```markdown
## Parent
<spec issue>

## What to do
When every Team member has signed in as an Admin, stop accepting the passphrase for checking and undo.

## Done when
- [ ] Every Team member has signed in as an Admin
- [ ] The passphrase can only create an Admin invitation
- [ ] The passphrase is changed on the server
- [ ] The app no longer asks for it when checking changes
- [ ] The README, the glossary and the saving guide are updated

## Blocked by
C

## Needs input from
The whole team
```

### G: Keep followed facilities on my account

**Labels:** feature, ready-for-agent

```markdown
## Parent
<spec issue>

## What to do
#299 keeps followed facilities in the browser. Let a signed-in person choose to keep them on their account, so that they work on all their phones.

## Done when
- [ ] Following still works without an account, exactly as in #299
- [ ] "Use on all my phones" is off until the person turns it on, and says what is kept
- [ ] After signing in on a second phone, the same list and alerts appear
- [ ] The same change alerts a person once, not once per phone
- [ ] Turning it off, or deleting the account, deletes the list from the server
- [ ] Nobody else can see the list, including Admins

## Blocked by
B, #299

## Needs input from
None
```

### H: Use both Google and Microsoft on one account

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
B

## Needs input from
None
```

### I: Show Volunteers a repair list

Do not write this issue yet. It depends on the decision on #312. It needs no new role and no new table: the list is every facility whose current state is a confirmed Not working or Absent (#296).

## Part 4: gaps to discuss

No open issue covers these. They are topics for the next sprint planning, not new tickets.

| Gap | Today |
|---|---|
| Emergency equipment, such as defibrillators (AEDs) | Not on the map, and not a type people can add |
| State of toilets, lifts and other official facilities | Planned in ADR 0002. The API only accepts added facilities |
| Step-free routes outdoors | Idea S12 in the pain-points research. #311 covers routes without stairs inside Kate Edger only |
| How many people a room holds | Not shown |
| More than the pilot building | Only building 315 accepts shared updates |
