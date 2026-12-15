# Sprint 2 board clean-up, gaps, and bringing people back

Date: 15 December 2026. Moved out of the sign-in plan after the review on #316, so that it can be discussed on its own. The sign-in issues are in the [sign-in issue plan](2026-12-15-sign-in-issue-plan.md).

**The three cards under [Coming back](#coming-back) are on the board** as #335, #336 and #337. Nothing else here has been changed. Check the board again before changing it: this was its state on 15 December.

## Clean up the board

| # | Change | Why |
|---|---|---|
| 1 | #313: assign an owner, add to the Sprint 2 milestone, and close it once the sign-in spec and its issues are on the board | It is P0 and has no owner |
| 2 | Add the Sprint 2 milestone to every open sub-issue of #292 and #293 | Only #292, #293 and #312 have it, so the milestone shows almost no work |
| 3 | Move #149 to Sprint 2 | Its milestone ended last week |
| 4 | After step 3, close the older milestones that have no open issues | They are finished |
| 5 | Find owners for #299, #301, #303, #307 and #308 | They are Sprint 2 work with no owner. Start #308 (QA plan) early |
| 6 | Add P0, P1 and P2 to the Priority field and use it | The field has no options; the priority is hidden in titles and text |
| 7 | Set a Size on the Sprint 2 cards | Only a few cards have an estimate |
| 8 | Move cards with no blocker, such as #300 and #308, to Ready | Nearly everything is in Backlog, so it is hard to see what can start |

#264 is a small clean-up that anyone can take. Keep it in Backlog.

## Coming back

A campus map stops being useful once you know the way. What keeps changing is what Orion has and other maps do not: whether the microwave works, whether the printer is broken, whether there are seats. If that is fresh, students have a reason to open Orion before every lunch, print or study session. The team agreed on #316 to spend the effort here rather than on coins. None of these needs an account.

| # | Idea | Where it goes |
|---|---|---|
| 1 | **Open fast.** Keep the API awake during campus hours | New card, below |
| 2 | **Add to Home Screen.** Make the web app installable | New card, below |
| 3 | **Answer on the first screen.** Show what works near the student now, with how long ago each was updated | Topic for the next sprint planning; needs a design |
| 4 | **Ask at the right moment.** A one-tap "Still working?" on a card whose state is old, where it cannot be missed | New card, below; builds on #296 |
| 5 | **Show the difference it made.** "Your update helped 12 people today", and thanks | Already #297 and #298 |
| 6 | **Let the kiwi react** when someone sends an update | #314 looks at this, without a shop |
| 7 | **A campus count.** "Today 37 students updated 52 facilities", counted from the anonymous events | Topic for the next sprint planning |

### Keep the API awake during campus hours

**Labels:** ready-for-human, then ready-for-agent

```markdown
## What to do
After Render's free service sleeps, the first visit waits about a minute, which may lose more students than anything else. Keep the API awake during campus hours with a scheduled request.

## Done when
- [ ] Render's free limits and terms are checked, and the answer is written on this issue: how many hours a month, and whether a scheduled request is allowed
- [ ] If allowed: a scheduled request reaches `/api/health` often enough that the API does not sleep between 7 am and 7 pm, New Zealand time, on weekdays
- [ ] Outside those hours it is left to sleep
- [ ] The architecture guide says so

## Blocked by
None (can start immediately)
```

### Make the web app installable

**Labels:** feature, ready-for-agent

```markdown
## What to do
Let students add Orion to their Home Screen, so that it opens in one tap like an app.

## Done when
- [ ] The web app has a manifest, a name, and icons for iPhone and Android
- [ ] "Add to Home Screen" on an iPhone and "Install" on an Android phone open the map full screen
- [ ] The map still loads its data from the network, so nothing shown is out of date
- [ ] Me says how to add it, in one line

## Blocked by
The sign-in issue that moves the web app to its new host, because the address changes
```

### Ask "Still working?" when a card's state is old

**Labels:** feature, ready-for-agent

```markdown
## What to do
Asking someone standing next to a facility works better than waiting for them to report. When someone opens a card whose state is old, show a one-tap "Still working?" where it cannot be missed.

## Done when
- [ ] A card whose latest update is older than a set time shows the question at the top
- [ ] One tap confirms, as "Still right?" does (#296); another opens the normal update
- [ ] It is never shown twice for the same update on one phone
- [ ] It does not cover the map or the directions
- [ ] A screen reader reads it

## Blocked by
#296
```

## Gaps to discuss

No open issue covers these. They are topics for the next sprint planning, not new tickets.

| Gap | Today |
|---|---|
| Saved places on the phone | **Saved places** under Me is a placeholder. Sign-in issue J needs it first |
| Emergency equipment, such as defibrillators (AEDs) | Not on the map, and not a type people can add |
| State of toilets, lifts and other official facilities | Planned in ADR 0002. The API only accepts added facilities |
| Step-free routes outdoors | Idea S12 in the pain-points research. #311 covers routes without stairs inside Kate Edger only |
| How many people a room holds | Not shown |
| More than the pilot building | Only building 315 accepts shared updates |
