# 3D view touch gestures QA plan

**Status:** run on 10 December 2026 by the owner on iPhone and laptop: every test passed. Android not run.

**Spec:** #275, part of #158. **Branch:** `goal/3d-touch-gestures`.

This plan checks the 3D building view's new controls: two-finger tilt, pan, zoom and twist; the tilt buttons; the compass; double-tap and double-click zoom; the 2D view; the hints; and reduced motion. The outdoor campus map is not part of this change.

## How to test

| Tester | Devices |
|---|---|
| blackEgg1969 | iPhone (Safari) |
| | Android phone (Chrome) |
| blackEgg1969 | Laptop with a mouse (any browser) |

1. Fill in [Before testing](#before-testing) and your row in [Test runs](#test-runs).
2. Do the steps. Change one box to `☒` in your device's column. `—` means the test does not apply to that device.
3. If a test fails, create an issue linked to #275 and add a row to the [Failure log](#failure-log). Do not put names or photos of people in notes or screenshots.
4. If you cannot run a test, leave both boxes blank and write why in the failure log.
5. After a fix, test again and record the retest. Keep the first result in the log, then update the box.

**Testing is complete** when every box that applies shows Pass, or the failure has an issue linked to #275 and a team decision.

## Before testing

| Item | Value |
|---|---|
| How to open the app | On the branch, run `npm run dev:phone` in `web`, as in the README's **Open on a phone**. After merging, the live app. |
| Frame-rate readout | Add `?fps` to the address |
| Building | Kate Edger Information Commons, building 315 |
| Reduced motion, iPhone | Settings → Accessibility → Motion → Reduce Motion |
| Reduced motion, Android | Settings → Accessibility → Remove animations |
| Reduced motion, Mac | System Settings → Accessibility → Display → Reduce motion |

## Tests

Open building 315 in 3D before each section.

### A. Two fingers, 3D view

| # | Steps | Expected | iPhone | Android |
|---|---|---|---|---|
| A1 | Put two fingers side by side and move both up together. | The view tilts steeper. Zoom and rotation do not change. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail |
| A2 | Move two fingers down together. | The view tilts flatter. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail |
| A3 | Put two fingers one above the other and move both up together. | The view tilts, as in A1. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail |
| A4 | Keep tilting up, then keep tilting down. | Tilt stops at the steepest view and at straight down, and does not jump. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail |
| A5 | Pinch two fingers apart, then together. | The view zooms in, then out, around the point between your fingers. It does not tilt. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail |
| A6 | Twist two fingers. | The view turns with your fingers, around the point between them. It does not tilt. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail |
| A7 | Drag two fingers sideways. | The view pans with your fingers. It does not tilt. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail |
| A8 | Pinch and twist at the same time. | Zoom and rotation both follow your fingers, with no wait and no jump. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail |
| A9 | Start a tilt (A1), then, without lifting, pinch. | The gesture stays a tilt until you lift your fingers. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail |
| A10 | Drag one finger up, down and sideways. | The view pans in every direction. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail |
| A11 | Tap a floor to go into it, then repeat A1, A5 and A6. | They work the same inside a floor. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail |
| A12 | Use `?fps`. Rotate and tilt for 10 seconds. | No visible freezing. Write the frame rate in the notes. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail |
| A13 | Tap with two fingers at once. | Nothing happens: no zoom, no selection. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail |
| A14 | Pinch on the map. | The browser page itself does not zoom; only the map does. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail |

### B. Tilt buttons and compass

| # | Steps | Expected | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| B1 | Look at the map controls row. | The compass and the tilt up and tilt down buttons sit next to 2D, the same size and style as the other map buttons. Nothing overlaps on a 375 px wide phone. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | ☒ Pass ☐ Fail |
| B2 | Tap Tilt up once. | The view tilts 15° steeper, smoothly. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | ☒ Pass ☐ Fail |
| B3 | Tap Tilt up until it stops. | The button fades and stops working at the steepest view. Tilt down still works. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | ☒ Pass ☐ Fail |
| B4 | Tap Tilt down until it stops. | The button fades and stops working at straight down. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | ☒ Pass ☐ Fail |
| B5 | Twist the view (or right-drag on a laptop). Watch the compass. | The needle's filled half keeps pointing north as the view turns. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | ☒ Pass ☐ Fail |
| B6 | With the view turned, tap the compass. | The view turns to face north. Tilt, zoom and position stay the same. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | ☒ Pass ☐ Fail |
| B7 | Tap the compass again. | The view resets to how the building or floor first opened. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | ☒ Pass ☐ Fail |
| B8 | With a screen reader (VoiceOver or TalkBack), move to the compass before and after B6. | It is read as "Face north" when turned, and "Reset view" when it faces north. The tilt buttons are read as "Tilt up" and "Tilt down". | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | — |
| B9 | Select a room so its card opens. Tilt with the buttons, then close and reopen a panel. | The tilt you set stays; the view does not snap back. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | ☒ Pass ☐ Fail |

### C. Double-tap and taps inside a floor

| # | Steps | Expected | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| C1 | Inside a floor, double-tap (double-click on a laptop) on a room. | The view zooms in one level under your finger or pointer. The room is **not** selected and no card opens. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | ☒ Pass ☐ Fail |
| C2 | Double-tap on empty space outside the floor. | The view zooms in. It does **not** leave the floor. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | ☒ Pass ☐ Fail |
| C3 | Tap a room once. | Its card opens after a short wait (about a third of a second). | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | ☒ Pass ☐ Fail |
| C4 | Tap empty space outside the floor once. | After the short wait, the view goes back to the whole building. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | ☒ Pass ☐ Fail |
| C5 | Tap one room, then quickly tap another room far away. | Each tap acts as a single tap; nothing zooms. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | ☒ Pass ☐ Fail |
| C6 | Tap a room once and immediately start dragging the map. | The room is not selected. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | ☒ Pass ☐ Fail |
| C7 | Tap a room once and immediately press the back button. | The view goes back and no room on the old floor is selected. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | ☒ Pass ☐ Fail |
| C8 | In the whole-building view, double-tap a floor. | No zoom. On a phone the first tap previews the floor and the second goes in, at once, as before. On a laptop a click goes in. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | ☒ Pass ☐ Fail |
| C9 | Start adding a facility, then tap the floor to place it. | The pin is placed at once, with no wait. Double-tapping does not zoom. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | ☒ Pass ☐ Fail |
| C10 | Double-tap repeatedly until it stops zooming. | Zoom stops at the closest level without jumping. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | ☒ Pass ☐ Fail |

### D. 2D view

| # | Steps | Expected | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| D1 | Inside a floor, tap 2D. | The tilt buttons disappear. The compass stays. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | ☒ Pass ☐ Fail |
| D2 | Move two fingers up together, then twist. | Nothing tilts or turns. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | — |
| D3 | Pinch, drag with one finger, and double-tap. | The plan zooms and pans. Double-tap zooms in. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | — |
| D4 | Tap 3D. | The tilt buttons come back. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | ☒ Pass ☐ Fail |

### E. Hints

| # | Steps | Expected | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| E1 | Look at the hint at the bottom of the 3D view. | Phone: "Twist to rotate · Two fingers up/down to tilt". Laptop: "Left drag to pan · Right drag to orbit · Scroll or double-click to zoom". | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | ☒ Pass ☐ Fail |
| E2 | Open 2D and look again. | Phone: "Pinch or double-tap to zoom". Laptop: "Left drag to pan · Scroll or double-click to zoom". | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | ☒ Pass ☐ Fail |
| E3 | On the narrowest phone you have, portrait. | Each phone hint fits on one line and does not cover controls. Write the screen width in the notes. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | — |

### F. Reduced motion

Turn reduced motion on (see [Before testing](#before-testing)) and reload the app.

| # | Steps | Expected | iPhone | Android | Laptop |
|---|---|---|---|---|---|
| F1 | Tap Tilt up. | The view jumps to the new tilt, with no animation. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | ☒ Pass ☐ Fail |
| F2 | Turn the view, then tap the compass twice. | Each tap jumps, with no animation. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | ☒ Pass ☐ Fail |
| F3 | Inside a floor, double-tap. | The view jumps one level closer, with no animation. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | ☒ Pass ☐ Fail |
| F4 | Pinch, twist and tilt with two fingers. | They follow your fingers as without reduced motion. | ☒ Pass ☐ Fail | ☐ Pass ☐ Fail | — |

Turn reduced motion off when done.

### G. Mouse, unchanged

| # | Steps | Expected | Laptop |
|---|---|---|---|
| G1 | Left drag, right drag, and scroll. | Pan, orbit and zoom work as before. Right drag stops tilting at the steepest view and at straight down. | ☒ Pass ☐ Fail |

## Test runs

| Date | Tester | Device and browser | Screen width | Build (commit) |
|---|---|---|---|---|
| 2026-12-10 | blackEgg1969 (owner) | iPhone, Safari | Not recorded | 44b0b93 (same code as 3d6aa75) |
| 2026-12-10 | blackEgg1969 (owner) | Laptop with a mouse | — | 44b0b93 (same code as 3d6aa75) |

## Failure log

| Test | Device | What happened | Issue | Retest result |
|---|---|---|---|---|
| All | Android | Not run: no Android phone was tested. No teammate ran the plan, so the owner ran it. | — | — |
