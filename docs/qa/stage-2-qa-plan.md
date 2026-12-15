# Stage 2 QA plan and release check

**Status:** plan ready, 14 December 2026. The release check is done and found [two problems with credits](#release-check), fixed on 15 December (#289, #290). No result from a phone or laptop test is recorded here yet.

**Spec:** #78. **QA ticket:** #163, part of #103.

This plan checks what Stage 2 builds: updating a facility, adding one, seeing other people's updates, team undo, states in 3D, filters, floor check-ins and the kiwi. It also has the tests [moved from Stage 1](#3d-selection-moved-from-stage-1).

## How to test

| Tester | Devices | Ticket |
|---|---|---|
| xiyunliu610 | iPhone (Safari), including section A | #164 |
| 77777up | Android phone (Chrome) and laptop, and the two-phone tests | #165 |

1. Fill in your row in [Test runs](#test-runs).
2. Read [Test data](#test-data). **The live app saves for everyone.**
3. Do the steps. Change one box to `☒` in your device's column. `—` means the test does not apply to that device.
4. If a test fails, create an issue linked to #78 and add a row to the [Failure log](#failure-log). Put map and 3D faults under #191, and saving and editing faults under #192. Do not put names or photos of people in notes or screenshots.
5. If you cannot run a test, leave both boxes blank and write why in the failure log.
6. After a fix, test again and record the retest (#167). Keep the first result in the log, then update the box.

**† Proposed expected result.** The spec does not say what should happen. If a † test fails, agree whether it is a fault before fixing it.

**Testing is complete** when every box that applies shows Pass, or the failure has an issue linked to #78 and a team decision.

#164 was closed on 11 December, before this plan existed, with no result for each test. The iPhone boxes stay blank until the tester marks them.

## Before testing

| Item | Value |
|---|---|
| How to open the app | The live app on GitHub Pages (link at the top of the README) |
| Wake the server | Open `https://orion-campus-map.onrender.com/api/health/database` a few minutes before. After 15 quiet minutes, the first request can take about a minute. |
| Pilot building | Kate Edger Information Commons, building 315. Facilities can be added only here. |
| Facility types | Microwave, printer, vending machine, water, other facility (#245) |
| Team passphrase | Ask Zachary-8023. Never write it in this file, an issue or a screenshot. |

### Test data

- Use your own test facility for every test that saves. In building 315, add an **Other facility** named `QA test 1` with a total of 1, and one named `QA test group` with a total of 4.
- Do not report on, edit, delete or undo real facilities.
- New facilities and corrections wait for the team's check (#305, #306). Check only your own test changes on the team screen; other testers' changes are theirs.
- When you finish, remove your test facilities: **Fix wrong details → Ask to remove this record**, then approve the request on the team screen. Check that they are gone from the map.
- Do not test during a demo or a usability session.

## Test runs

| Device | Model | OS and browser version | App version (commit) | Tester | Date |
|---|---|---|---|---|---|
| iPhone | | | | | |
| Android | | | | | |
| Laptop | | | | | |
| Two phones | | | | | |

## Tests by user story

"Tap" means click on a laptop.

### Stories 1 and 2: update a facility and see that it worked

S2-AC01. Build ticket: #146.

| ID | Steps | Expected result | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| 1.1 | Open `QA test 1` and tap **Is it working? Tell others**, **Working**, then **Share update**. Count the taps. | The card shows "Working" and "just now". It took three taps; see [difference 1](#differences-from-the-spec). | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 1.2 | Update it to **Not working**, then to **It is not here**. | Each new report replaces the one before. After the second, the card says "Not found here" and the facility stays on the map. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 1.3 | Open **Is it working? Tell others**, choose an answer, then go back without sharing. | Nothing is saved. The card shows the earlier report. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 1.4 | **Group:** open `QA test group`, choose **Partly available** and enter 3 working. | The card says "Partly available · 3 of 4 working" and "1 not checked". | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 1.5 | **Bad input:** in the same form, enter 0, then 4, then nothing. | "Enter how many work, from 1 to 3." shows each time. Nothing is saved. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |

### Story 3: know when a change was not saved

S2-AC05. Build tickets: #146, #150, #151.

| ID | Steps | Expected result | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| 3.1 | Open the update form on `QA test 1` and choose an answer. Turn off the network, then tap **Share update**. | "Not saved yet. Your answer is kept. Check your connection and try again." shows. No thanks message shows. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 3.2 | Turn the network on and tap **Retry submission**. | It saves. The team's list in test 8.1 shows this update once, not twice. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 3.3 | Fill in the add form. Turn off the network and tap **Save**. Then turn it on and tap **Retry saving**. | "Not saved. What you entered is kept. Please retry." shows first. After the retry there is one new facility, not two. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |

### Story 4: see other people's updates

S2-AC02. Build ticket: #147. Use two phones, A and B, both with building 315 open in 3D.

| ID | Steps | Expected result | Two phones |
|---|---|---|---|
| 4.1 | B opens the card of `QA test 1`. A updates it. B waits without touching the phone. | B's card shows A's report within about 30 seconds. | ☐ Pass ☐ Fail |
| 4.2 | A adds a facility. B waits. | It appears on B's map and lists within about 30 seconds. | ☐ Pass ☐ Fail |
| 4.3 | B switches to another app. A makes an update. B comes back to the map. | B shows the update soon after coming back. | ☐ Pass ☐ Fail |
| 4.4 | **Same time:** A and B both open the update form on `QA test 1`. A shares first, then B shares. | B sees "Someone else changed this facility just now. Check what it shows now, then save again." A's report is not overwritten until B shares again. | ☐ Pass ☐ Fail |

### Story 5 (P1): update a room's details and state

S2-AC03. **Not built.** #149 moved to Sprint 2 on 11 December, so there is no test.

### Stories 6 and 7: add a missing facility

S2-AC04, S2-AC05, S2-AC08. Build tickets: #150, #151, #168.

| ID | Steps | Expected result | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| 6.1 | Inside a floor, tap **Add a facility**, tap the map to place the pin, then tap **Add here**. | The form names the floor and the room, or "Open floor area". | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 6.2 | Choose **Microwave**, leave **Not checked**, and save. | The new card opens and says "Usage not checked yet", with no report time, and "Unconfirmed". The marker is where you put the pin. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 6.3 | Open a room's card and tap **Add a facility here**. | The form opens with that room already chosen. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 6.4 | Go to **Contribute → Add a facility**. | "Select a building on the map, then choose a floor to add a facility." shows, and you can finish adding in building 315. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 6.5 | **Bad input:** save with no type. Then choose **Other facility** with no name. Then enter a total of 0. | Each shows a message that says what to fix. Nothing is saved. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 6.6 | Add the same type in a room that already has one. | The form says the place already has a record. **Save** works only after you view it, or tick that yours is a different group. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 6.7 | **Change the place:** fill in the form, tap **Change location**, and move the pin. | What you filled in is kept. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 6.8 | Open a building other than 315 in 3D. | There is no way to add a facility there. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |

### Story 8: the team sees recent updates and undoes one

S2-AC06. Build tickets: #148, #151. Open **Me → For the Orion team**, then **Recent updates**.

| ID | Steps | Expected result | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| 8.1 | Enter the team passphrase and tap **Recent updates**. | The newest updates show first. Each has the facility, what changed, "By a student" or "By the team", and how long ago. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 8.2 | **Wrong passphrase:** enter a wrong one. | "That passphrase is not right. Check it with the team and try again." shows. No updates show. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 8.3 | Update `QA test 1` twice. Tap **Undo** on the newer update, then **Undo for everyone**. | "Undone: QA test 1…" shows. The card returns to the earlier report and its earlier time. The list adds "Undone by the team". | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 8.4 | **Wrong order:** update it twice again, then try to undo the older one first. | "This facility has a newer update. Undo that one first." shows, and nothing changes. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 8.5 | Tap **Undo**, then **Keep**. | Nothing changes. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 8.6 | Tap **Lock**. Unlock again, then reload the page. | The passphrase is asked for both times. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |

| ID | Steps | Expected result | Two phones |
|---|---|---|---|
| 8.7 | A adds a facility. B sees it. A undoes the addition on the team screen. | It disappears from B within about 30 seconds. | ☐ Pass ☐ Fail |
| 8.8 | A asks to remove `QA test 1` and approves the request on the team screen. B sees it go. A undoes the approval. | It comes back on B, with the same report as before. The request waits for a check again; reject it. | ☐ Pass ☐ Fail |

### The team checks changes

Build tickets: #305, #306. Use two phones: A is the student, and B is the team, with the team screen unlocked.

| ID | Steps | Expected result | Two phones |
|---|---|---|---|
| 8.9 | A adds an **Other facility** named `QA test 2`. B is on the campus map. | A sees it at once, marked Unconfirmed on the card and in lists, with a dotted edge on the map. Within about a minute B sees "1 new change is waiting for a check." | ☐ Pass ☐ Fail |
| 8.10 | B taps **Review** and approves it. | It leaves the waiting list. "Unconfirmed" disappears for A within about 30 seconds. | ☐ Pass ☐ Fail |
| 8.11 | A changes the total, details and place of `QA test 2` in one edit. | A sees "1 change is waiting for a check" and still sees the old values. B sees the old and new value of each, the place, and how long it has waited. | ☐ Pass ☐ Fail |
| 8.12 | Before B decides, A changes the details again, to something else. B approves both, the older first. | B sees two changes. After each, everyone sees its values; neither is lost. | ☐ Pass ☐ Fail |
| 8.13 | A asks to remove `QA test 2`. B rejects it. | It stays on the map the whole time. | ☐ Pass ☐ Fail |
| 8.14 | A adds `QA test 3` with a name. B taps **Reject**, then **Reject** again. | B is told that the typed name is deleted. It leaves the map for A, and `QA test 3` is nowhere in B's recent updates. | ☐ Pass ☐ Fail |
| 8.15 | **Same time:** two team phones show the same change. One approves it, then the other does. | The second sees "This change was already checked." | ☐ Pass ☐ Fail |

### Story 9: see states on the 3D floor

S2-AC07. Build tickets: #101, #156, #157.

| ID | Steps | Expected result | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| 9.1 | Select a facility on the floor. | Its marker has a state icon as well as a colour. The card gives the state in words. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 9.2 | Point at a facility marker that is not selected. | Its name and state show in words. | — | — | ☐ Pass ☐ Fail |
| 9.3 | Tap **Legend**, then both tabs. | It explains Working, Partly available, Some faulty, Not working, Unknown and Not there. The second tab explains the place icons. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 9.4 | Change the state of `QA test 1` and look at its marker. | The marker changes without a reload. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 9.5 | Turn the screen to greyscale and select facilities in different states. | You can tell the states apart by icon or word. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |

### Story 10: no sign-in, and places that must stay hidden

S2-AC08.

| ID | Steps | Expected result | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| 10.1 | In a private window, open the app, update `QA test 1` and add a facility. | It never asks for an account, name, email or location. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 10.2 | Open **Me**. | "Sign in" is listed as "Soon" and does nothing. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 10.3 | Choose **Study space** in building 315 and read the whole list. | No prayer room, community space, disability resource room or restricted room is listed. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 10.4 | Compare the floors of building 315, and of one building with student accommodation, with the official map. | No floor with student accommodation shows. No childcare centre shows on the campus map. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |

### Story 12 (P1): filter by several facility types

S2-AC10. Build ticket: #160. The map's marker rules are also in [the map filter checks](map-filter-review.md).

| ID | Steps | Expected result | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| 12.1 | In building 315, tap **Combined search**, then choose **Microwave** and **Water**. | The button counts the places, such as "Show 8 locations". The list has the same number. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 12.2 | Read the results. | Each place says which of the two it has. Places with both come first and say "Has all selected categories". | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 12.3 | Turn on **Has working units**. | Only facilities reported working or partly available stay. If there are none, "No devices here have been confirmed working yet." shows. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 12.4 | Open a result, then go back. | You return to the same results. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 12.5 | Clear the filter. | All categories and the usual markers return. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |

### Story 14: see where help is needed

S2-AC15. Build ticket: #179. The app shows which records need checking, not "Basics known x/4"; see [difference 2](#differences-from-the-spec).

| ID | Steps | Expected result | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| 14.1 | Open a floor that has facilities and read the guardian's line. | It says how many places to confirm or update, or "Recorded information is up to date". | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 14.2 | Tap **Review**. | The list has places that were never checked, only partly checked, or last checked more than a day ago. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 14.3 | In a room with no facilities, add one with **Not checked**, then report it as **Working**. | The number to confirm goes up by one, then down by one. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 14.4 | Hide the guardian, then reload. | It stays hidden, and the counts still show. You can show it again. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 14.5 | Read the line on every floor. | It never says a floor is complete. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |

### Story 15: the kiwi welcomes and thanks

S2-AC17.

| ID | Steps | Expected result | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| 15.1 | Open the app in a private window. | The kiwi says "Nice to meet you". It does not cover the search or the menu. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 15.2 | Close the welcome, then reload. | It does not come back (#231). | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 15.3 | Share an update. Then add a facility. | A short thanks shows each time, in readable text, and goes away by itself. Write down whether the kiwi is in it; see [difference 3](#differences-from-the-spec). | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |

### 3D selection, moved from Stage 1

S2-AC16. Build ticket: #124. The old Stage 1 test number is in brackets. Two-finger gestures, tilt and the compass have [their own plan](3d-touch-gestures-qa-plan.md), where Android is still untested.

| ID | Steps | Expected result | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| 16.1 (4.4) | Start a drag on top of a room. | The view moves. No card opens. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 16.2 (5.4) | Open a room's card, then switch floors. | The card closes, or still clearly names its own floor†. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 16.3 (7.1) | Tap a room in 3D. | The room is highlighted and its card opens. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 16.4 (7.2) | Tap a facility in 3D. | The facility is highlighted and its card opens. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 16.5 (7.5) | Tap one room, then quickly tap another. | The highlight and the card both show the second room†. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 16.6 (7.6) | Close a card opened from 3D. | You stay on the same floor†. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 16.7 (7.7) | Tap a part of the floor with no room or facility. | No wrong card opens†. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |

### Full journey

S2-AC12, and Stage 1 test 11.2.

| ID | Steps | Expected result | Two phones |
|---|---|---|---|
| 17.1 | A: campus map → building 315 → **Explore building** → a floor → `QA test 1` → share an update. B: wait for it. A: undo it on the team screen. B: wait again. A: go back to the campus map. | Every step works in one visit. B sees the update, then the earlier report. | ☐ Pass ☐ Fail |
| 17.2 | Swap the phones and repeat 17.1, so an iPhone and an Android phone each do both parts. | The same. | ☐ Pass ☐ Fail |

### Built beyond the spec

These are on `main` but have no story in #78.

| ID | Steps | Expected result | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| 18.1 | Edit the details and the location of `QA test 1` (#261), then approve the change on the team screen. | Both change after the approval. The report and its time stay the same. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 18.2 | Change the total of `QA test group`, then approve it. | A warning shows before sending. After the approval, the usage is not checked. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 18.3 | Search for a room code, such as `315-315`, then for one that does not exist (#159). | The first opens the room on its floor. The second says "No room matches …". | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 18.4 | Open three buildings other than 315 in 3D (#287). | Each opens, shows its own floors and goes back to the campus map. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |

## A. Accessibility checks

S2-AC14. On iPhone, A1 needs an external keyboard with Full Keyboard Access on.

| ID | Steps | Expected result | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| A1 | With the keyboard only, open a facility card, share an update and close the card. | Every step works. You can always see which control is selected. | ☐ Pass ☐ Fail | — | ☐ Pass ☐ Fail |
| A2 | With the keyboard only, add a facility. Press Enter to place the pin. | Every step works. | ☐ Pass ☐ Fail | — | ☐ Pass ☐ Fail |
| A3 | With the screen reader on (VoiceOver or TalkBack), read a facility card and share an update. | The state, the choices, the saving message and the thanks are all read out. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | — |
| A4 | With the screen reader on, make a save fail, as in 3.1. | The "Not saved yet" message is read out. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | — |
| A5 | Check the text colours on the card, the forms, the legend and the team screen with a contrast checker. | At least 4.5:1 for normal text and 3:1 for large text. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| A6 | Open the forms with the phone upright and the on-screen keyboard showing. | The field you type in and the save button can both be reached. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | — |

## Release check

S2-AC13. Checked on 14 December 2026 on `main` at 24aeff8, in the code and the live app. The app is already public on GitHub Pages, so fix the open items first.

| Check | Result | What was found |
|---|---|---|
| Permission to use the University map data | ☒ Recorded | #80 records who gave it and what it covers: public deployment, screenshots and redrawing. The checklist in the [release plan](../research/2026-11-29-release-plan-proposal.md#data-use-and-permission) is still blank and should link to #80. |
| OpenStreetMap credit, laptop | ☒ Pass | "OpenFreeMap © OpenMapTiles Data from OpenStreetMap" shows at the bottom right. |
| OpenStreetMap credit, phone | ☒ Pass | Failed on 14 December: the bottom menu covered the whole credit. Retested on 15 December (#289) at 375 × 812 and 360 × 740: the credits sit above the menu, the welcome card sits above them, and the links can be tapped. Zoomed out to the globe, NASA's credit is added and everything still fits. |
| Credit for the University map data | ☒ Pass | Added on 15 December (#290): the campus map credits start with "Building and room data: University of Auckland (MapsIndoors)", and the 3D view shows the same line at the foot of its legend. The team agreed the wording on #290; #80 sets no rule for the credit. |
| No raw map data in the repository | ☒ Pass | No map data file is tracked. The app reads the data while it runs. |
| No secrets in the repository | ☒ Pass | A search of `main` and its history for common key and connection-string patterns found only test values. |
| Team screen is protected | ☒ Pass | The live server refuses the updates list without the passphrase (401). |
| What an update stores | ☒ Pass | Place, values and time, plus "student" or "team", and a random ID that stops double saves. The database has no account, device, IP address or name of the person. |
| The live server is up to date | ☒ Pass | It runs 6200a55, which includes the newest change to `api/`. |
| Tracking | ☒ Pass | No cookies, analytics or location request. The browser keeps two display choices, and a copy of the map data for a day. |
| Other services the app contacts | ☒ Listed | MapsIndoors, OpenFreeMap, Google Fonts, Render (our server) and GitHub Pages. |

Two points for the team:

- **Free text.** A student can type anything in a facility's name or details, including someone's name. Rejecting the change deletes the text (#306). Undo alone takes it off the map, but the text stays in the saved history.
- **How the app reads map data.** [ADR 0001](../adr/0001-read-only-mapsindoors-data-through-an-adapter.md) is still proposed. It says only our server reads MapsIndoors, with a short-lived cache. Today each browser reads it directly and keeps a copy for a day (#124). Confirm that the permission covers this copy, and settle the ADR.

## Differences from the spec

The app changed after #78 was agreed. For each one, the team either accepts it and updates #78, or files an issue.

| # | #78 says | The app does | Team decision |
|---|---|---|---|
| 1 | S2-AC01: one or two taps, then "updated just now" | Three taps, then "just now". Usability testing also found the Update button unclear (#281). | |
| 2 | S2-AC15: "Basics known x/4" and a guardian that matches it | Shows how many records to confirm or update. Toilets and study spaces are now rooms, not facility types (#245). | |
| 3 | S2-AC17: the kiwi thanks the student | A thanks message shows, with a contribute icon instead of the kiwi. The welcome shows only until it is closed (#231). | |
| 4 | S2-AC07: rooms and facilities show their state on the 3D floor | Facilities show it when selected, highlighted or pointed at. Rooms have no state. [A new wording](map-filter-review.md) is proposed. | |
| 5 | S2-AC08: updates store only the place, the new value and the time | Added and edited facilities also store a name, details and a total. The name and details are deleted if the team rejects the change (#306). | |
| 6 | S2-AC03 (P1): room details and state | Moved to Sprint 2 (#149). | Moved, 11 December |

## Failure log

| Test ID | Device | What happened | Issue | Team decision | Retest date | Retest result |
|---|---|---|---|---|---|---|
| | | | | | | |

## Not covered by this plan

| Item | Checked by |
|---|---|
| Server rules: bad values, repeated saves, two changes at once, undo order | API tests in `api/Orion.Api.Tests`, run on every pull request |
| S2-AC14: pull request checks and reviews | Pull requests |
| S2-AC09 and S2-AC11: room search and the route to the entrance | Sprint 2. Room search is already built (test 18.3). |
| Real facility states on site | #166 |
