# Stage 1 QA plan

**Status:** draft. No test has been run.

**Spec:** #77. **QA ticket:** #134, part of #91.

This plan checks what Stage 1 builds: the outdoor map and building details, opening the pilot building in 3D, the floor switcher, and the facility and room cards. Tapping rooms in 3D to open a card is [tested in Stage 2](#moved-to-stage-2).

## How to test

| Tester | Devices | Ticket |
|---|---|---|
| xiyunliu610 | iPhone (Safari), including section A | #135 |
| xiyunliu610 | Android phone (Chrome) and laptop | #136 |

1. Fill in [Before testing](#before-testing) and your row in [Test runs](#test-runs).
2. Test each story as soon as its build ticket reaches Review / QA. Do not wait for the whole app. A story marked **Waiting for** cannot be tested until those tickets land.
3. Do the steps. Change one box to `☒` in your device's column. `—` means the test does not apply to that device.
4. If a test fails, create an issue linked to #77 and add a row to the [Failure log](#failure-log). Put map and 3D faults under #189, and card and app faults under #190. Do not put names or photos of people in notes or screenshots.
5. If you cannot run a test, leave both boxes blank and write why in the failure log.
6. After a fix, test again and record the retest. Keep the first result in the log, then update the box.

**† Proposed expected result.** The spec and tickets do not say what should happen. The team can change it. If a † test fails, agree whether it is a fault before fixing it.

**Testing is complete** when every box that applies shows Pass, or the failure has an issue linked to #77 and a team decision.

## Before testing

| Item | Value |
|---|---|
| How to open the app | The live app on GitHub Pages (link at the top of the README). For an unmerged change, run `npm run dev:phone` as in the README's **Open on a phone**. |
| Frame-rate readout, if needed | Add `?fps` to the address |
| Pilot building | Kate Edger Information Commons, building 315 (6 floors, 319 rooms) |
| Entrance floor | Write down the floor the 3D view opens on during the first run: |
| Floors a student should see | Write down the floors in the switcher during the first run, then check them against the official indoor map: |
| Floors that must never appear | Any floor with student accommodation. Childcare centres never appear on the outdoor map. |
| State values (#79) | Condition: Unknown / Working / Not working. Presence: Unknown / Present / Absent. |
| Facility types | Drinking water, microwave, toilet, study space |
| Seed facilities (#106, #130) | About 12–20. Seed data file: to be added when #130 is done |
| A room or facility with **no** recorded condition or presence | To be chosen from the seed data |
| A facility with a recorded condition or presence, its value and date. If there is none, say so | To be chosen from the seed data |

Permission to use, publish, screenshot and redraw the University map data is recorded in #80.

## Test runs

| Device | Model | OS and browser version | App version (commit) | Tester | Date |
|---|---|---|---|---|---|
| iPhone | | | | | |
| Android (mid-range) | | | | | |
| Laptop | | | | | |

## Tests by user story

"Tap" means click on a laptop.

### Story 1: see campus buildings on a phone map

S1-AC01. Build tickets: #125, #208.

| ID | Steps | Expected result | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| 1.1 | Open the app. | "Loading the campus map…" shows, then the campus map shows buildings. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 1.2 | Move and zoom the map. | The map follows your fingers or mouse. Buildings stay in the right places†. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 1.3 | Look at the map on the laptop in a full-size window. | The map fills the wider screen, with the side menu on the left. | — | — | ☐ Pass ☐ Fail |
| 1.4 | Look at the bottom of the map. | The OpenStreetMap credit can be seen. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 1.5 | **Slow network:** use a slow connection, and a private window or cleared site data, then open the app. | "Loading the campus map…" shows until the map is ready. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 1.6 | **No network, first visit:** in a private window or with site data cleared, turn off the network and open the app. | "The campus map could not be loaded. Check your connection and reload the page." shows, or the browser's own offline page if the app itself cannot load†. No blank screen or made-up data. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 1.7 | **No network, return visit:** open the app normally once, turn off the network, then reload. | Map data is saved on the device for a day, so the map may still show. Either the map shows, or the message in 1.6 shows†. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 1.8 | Look for a childcare centre that is on the official campus map. | It does not appear on the map. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |

### Story 2: tap a building for its name and code

S1-AC01. Build tickets: #125, #209 (the new building panel, when it lands).

| ID | Steps | Expected result | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| 2.1 | Tap three different buildings. Compare each with the official campus map. | Each shows the correct name and building code. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 2.2 | Tap a building on the laptop. | The details use the laptop layout from the design (#84). | — | — | ☐ Pass ☐ Fail |
| 2.3 | **Not the pilot:** tap a building other than 315. | Its name and code show. There is no "View floors in 3D" button. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 2.4 | **Empty space:** tap where there is no building. | No building details open for the wrong place, and nothing breaks†. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 2.5 | Close the building details with the close button. On the laptop, also try Esc. | The details close and the map stays where it was. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 2.6 | Type a building name, then a building code, in the search bar. | Matching buildings are listed, at most eight. The list says room-code search is coming later. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 2.7 | Search for something that matches no building. | "No building matches …" shows. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |

### Story 3: open the pilot building in 3D

S1-AC02. Build tickets: #122, #126.

| ID | Steps | Expected result | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| 3.1 | Tap building 315, then **View floors in 3D**. | On a slow load, Kiwi says "Just a moment…" over the campus map. The 3D view fades in on the entrance floor. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 3.2 | Move and zoom the outdoor map, open 315 in 3D, go back to all levels, then tap **Back to the campus map**. On the laptop, also try Esc twice. | The outdoor map returns at the same place. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 3.3 | Open the 3D view again, then use the browser's Back button or gesture. | The browser may leave the app; this is accepted (team decision, 4 December). Opening the app link again shows the campus map, with no blank or frozen screen. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 3.4 | Compare the entrance floor with the official indoor map. | You can recognise the floor and its main rooms†. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 3.5 | **Reload:** reload the page while in 3D. | The app loads again without a blank or frozen screen†. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 3.6 | **No network:** in a private window, open the campus map, turn off the network, then open 315 in 3D. | "The building could not be loaded. Check your connection and try again." shows, with **Back to the campus map**, which works. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 3.7 | Double-click the pilot building outline or label. Then return to the campus map and double-click an area with no pilot building. | The pilot opens directly in 3D without zooming the outdoor map. Elsewhere double-click still zooms the map. | — | — | ☐ Pass ☐ Fail |
| 3.8 | With a slow connection, open 315 and tap **Back to the campus map** while Kiwi is still waiting. | The overlay closes, the outdoor map stays in place, and the building does not open later. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |

### Story 4: rotate and zoom the building

S1-AC03, S1-AC08. Build tickets: #122, #124. Test 4.4 [moved to Stage 2](#moved-to-stage-2). Test 4.3 runs early in Stage 1 (team decision, 4 December): the speed work for #124 is merged.

| ID | Steps | Expected result | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| 4.1 | Phone: drag with one finger, then twist with two fingers. Laptop: drag with the left button, then with the right button. | The first gesture pans the view. The second rotates it without opening the browser menu. Neither gesture selects a room. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 4.2 | Phone: pinch in and out. Laptop: use the mouse wheel or trackpad. | The view zooms in and out. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 4.3 | Rotate without stopping for 30 seconds, zooming in between. Add `?fps` to the address to see the frame rate, and write it in the failure log if it drops. | No visible freezing. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 4.5 | Drag and pinch inside the 3D view, including near its edges. | Only the 3D view moves. The web page does not scroll or zoom†. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | — |
| 4.6 | **Extremes:** pan, zoom fully in and out, and rotate as far as the view allows. Then tap **Reset view**. | Reset returns to the default view of the current level or the whole building†. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 4.7 | Tap the floor plan button, then tap it again. | The view switches to a flat floor plan, then back to 3D†. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |

### Story 5: switch floors and know which floor you are on

S1-AC03, S1-AC04. Build ticket: #123. Test 5.4 [moved to Stage 2](#moved-to-stage-2).

| ID | Steps | Expected result | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| 5.1 | Use the floor switcher to visit every floor. | Each floor shows its own rooms. The current floor is named on screen. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 5.2 | Compare the floors in the switcher with the official indoor map. | Every public floor is there, top floor first, named as signed in the building†. No floor with student accommodation appears. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 5.3 | **Fast switching:** change floors several times quickly, including the top and bottom floors. | The floor name always matches the rooms shown†. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 5.5 | Tap **Back to all levels**. On a phone, tap a floor once, then tap it again. On the laptop, point at a floor, then click it. | All floors show together. The first tap (or pointing) picks out a floor; the second tap (or the click) goes into it†. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 5.6 | Inside a floor, tap empty space outside the building. | The view goes back to all levels†. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |

### Story 6: see room codes

S1-AC04. Build tickets: #121, #122.

| ID | Steps | Expected result | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| 6.1 | Visit every floor. | Rooms show as shapes, and each room with a code shows its room code. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 6.2 | Compare five room codes on two floors with door signs or the official indoor map. | Each code matches and is on the correct room. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 6.3 | Zoom and rotate on a floor with many small rooms. | Codes can be read when zoomed in, and you can tell which room each belongs to†. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |

### Story 7: see a room or facility card

S1-AC06. Build tickets: #210, #133.

**Waiting for:** #210 (the cards), #133 (seed facilities), and #124 (tapping a room in 3D opens its card). Tapping a room in 3D does nothing yet, and the app has no facilities. Tests 7.1, 7.2, 7.5 and 7.7 [moved to Stage 2](#moved-to-stage-2).

| ID | Steps | Expected result | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| 7.3 | Open a room card and a facility card, and read both. | Each shows name and type, building, floor, room code, details, condition, presence and last updated (no date when both are Unknown). | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 7.4 | Compare three seed facilities with the seed data file. | The cards match the file. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 7.6 | Close the card. | The card closes and you return to where you opened it†. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 7.8 | **Long text:** open the card with the longest name or details, with the phone upright. | All text can be read, by scrolling if needed, and the card can still be closed†. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 7.9 | Look for prayer rooms, community spaces and disability resource rooms, and open any card you find. | None is shown as a study seat or study space. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |

### Story 8: see the condition, presence and when they were last updated

S1-AC06, S1-AC07. Build tickets: #210, #133. **Waiting for:** the same tickets as story 7.

| ID | Steps | Expected result | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| 8.1 | Open the facility with a recorded condition or presence. | The card shows both values and the last-updated date, matching the seed data. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 8.2 | Read the date. | A student can tell which day it means without guessing the date format†. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |

### Story 9: "Unknown" when there is no recorded condition or presence

S1-AC07. Build ticket: #210. **Waiting for:** the same tickets as story 7.

| ID | Steps | Expected result | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| 9.1 | Open the room or facility with no recorded condition or presence. | The card says Unknown for each and shows no last-updated date. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 9.2 | If a facility has only one of the two values recorded, open its card. | The missing value says Unknown. The recorded value shows as recorded†. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 9.3 | Compare Unknown with "Not working" and "Absent" examples, if there are any. | Unknown has its own word, icon or style. It does not look like "Not working" or "Absent". | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |

### Story 10: read states without relying on colour

S1-AC07. Build tickets: #207, #210, #133. More accessibility checks are in [section A](#a-accessibility-checks).

| ID | Steps | Expected result | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| 10.1 | Turn the screen to greyscale. Open a card for each of the six state values you can find. | You can name each value from its word or icon. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 10.2 | Check text colours on the map, 3D view and cards with a contrast checker. | WCAG AA: at least 4.5:1 for normal text and 3:1 for large text. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |

Test 10.1 waits for the cards. Test 10.2 can start on the map and 3D view now.

### Story 11: use the map in a phone browser without installing

S1-AC08. Build tickets: #118, #208, then every Stage 1 step. 3D speed is test 4.3.

| ID | Steps | Expected result | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| 11.1 | Open the app link in Safari (iPhone), Chrome (Android) or a desktop browser. | It works without installing anything. It does not ask you to sign in or share your location. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 11.2 | In one visit: tap building 315, open it in 3D, switch floors, then go back to the campus map. When the cards land, also open and read a card. | Every step works. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 11.3 | Repeat 11.2 with the phone upright. | Everything fits the width. No button or text is cut off or hidden by browser bars. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | — |
| 11.4 | Turn the phone sideways during the 3D view, then back. | The view resizes and stays usable†. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | — |
| 11.5 | Switch to another app for a minute, then return. | The app is still usable, or reloads cleanly†. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | — |
| 11.6 | On first opening, read the kiwi welcome, then dismiss it. | "Nice to meet you" shows and closes with its close button. It does not cover the buildings you need†. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |
| 11.7 | Open Contribute and Me from the menu, then close each. | Each says **Coming soon**, and nothing in it pretends to work. Each closes with its close button or Esc. | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail | ☐ Pass ☐ Fail |

## A. Accessibility checks

Keyboard use comes from #123, #210 and #135. The screen reader check comes from #135.

On iPhone, tests A1 and A2 need an external keyboard with Full Keyboard Access turned on. Tests A3 and A4 use VoiceOver.

| ID | Steps | Expected result | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| A1 | In the 3D view, use only the keyboard: arrow keys to switch floors, then Esc to go back to all levels and then to the campus map. | All three work. | ☐ Pass ☐ Fail | — | ☐ Pass ☐ Fail |
| A2 | Move through the controls with the Tab key. | You can always see which control is selected, reach each one in a sensible order and never get stuck†. | ☐ Pass ☐ Fail | — | ☐ Pass ☐ Fail |
| A3 | With the screen reader on, move to the back button and the floor switcher. Switch floors. | Each control is announced with a clear name, such as "Back to the campus map" and "Level 1", and you can tell which floor is current†. | ☐ Pass ☐ Fail | — | — |
| A4 | With the screen reader on, read an open card and close it. **Waiting for** the cards. | Every card field is read, including both state words, and the card can be closed†. | ☐ Pass ☐ Fail | — | — |
| A5 | Using only the keyboard, close an open card. **Waiting for** the cards. | The card closes. | ☐ Pass ☐ Fail | — | ☐ Pass ☐ Fail |

**Open question†:** the spec does not say how a keyboard or screen reader user selects a building on the outdoor map or a room in 3D. Note what happens, and ask the team whether Stage 1 must support it.

## Failure log

| Test ID | Device | What happened | Issue | Team decision | Retest date | Retest result |
|---|---|---|---|---|---|---|
| | | | | | | |

## Moved to Stage 2

#77 moves the 3D part of S1-AC05 (select) to Stage 2, with #124. Add these tests to the Stage 2 QA plan (#163). Do not mark them here.

| ID | Steps | Expected result |
|---|---|---|
| 4.4 | Start a drag on top of a room. | The building rotates. No card opens by accident†. |
| 5.4 | Open a room's card, then switch floors. | The card closes, or still clearly names the room's own floor†. |
| 7.1 | Tap a room in 3D. | The room is highlighted and its card opens. |
| 7.2 | Tap a facility in 3D. | The facility is highlighted and its card opens. |
| 7.5 | Tap one room, then quickly tap another. | The highlight and the card both show the second room†. |
| 7.6 | Close a card opened from 3D. | The card closes and you stay on the same floor and view†. |
| 7.7 | Tap a part of the floor with no room or facility. | No wrong card opens, and nothing breaks†. |
| 11.2 | Do the whole journey: outdoor map → building 315 → 3D → switch floor → tap a room → read the card → back. | Every step works in one visit. |

## Not covered by this plan

| Item | Checked by |
|---|---|
| S1-AC09: one validated map adapter, rejection of invalid data, no key or copied University data in the repository | Automated tests (#119, #121) and code review. Permission is recorded in #80. |
| S1-AC10: pull request checks, reviews and the stage review | Pull requests and the stage review in #77 |
| Matching the Figma design | Design checks #193 and #194 |
| Automated accessibility check | #133 |
| Facility type chips and filters, adding or updating information | Stage 2 (#103) |
| Room code search, routes | Sprint 3 |
