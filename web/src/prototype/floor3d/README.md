# PROTOTYPE #120: 3D floor of one building (throwaway)

This branch only. Not for `main`. It answers: can MapLibre GL JS `fill-extrusion` show one floor of a building in 3D well enough on phones and laptops, or do we need Three.js?

Uses a **made-up three-floor building** near longitude 0, latitude 0. No University data.

Live demo: https://cs778-ly-2026-consulting-challenge.github.io/orion-campus-map/ (deployed from this branch on every push).

## Run locally

```bash
cd web
npm ci
npm run prototype
```

Open the printed URL. On a phone on the same Wi-Fi, open the "Network" URL. The page's building list needs the C# API; without it, that panel shows an error, which does not affect the prototype.

| Variant | What it is |
|---|---|
| `?variant=A` (default) | **MapLibre, polished**: floor tiles and half-height walls in a product-like screen (search, floor picker, rotate and 2D/3D buttons, room card with a made-up state) |
| `?variant=B` | **Three.js, same screen**: the same building and screen with lighting, soft shadows on laptops, see-through walls, floors that lift apart |
| `?variant=C` | Rough: solid blocks inside the page's map panel |
| `?variant=D` | Rough: stacked floors inside the page's map panel, other floors faded |

Options: `&coop=1` cooperative gestures (two fingers to move the map on phones, Ctrl/Cmd + wheel on laptops); `&labels=all` show every label even when they overlap (C and D).

The bottom bar (or ← →) switches variants. The small dark panel shows floor, selected room, FPS, camera and device pixel ratio.

## Core differences

| | Tech | Layout | Look | Key difference |
|---|---|---|---|---|
| **A** | MapLibre | Full-screen app | Floor tiles, half-height walls | Same library as the outdoor map; quickest to build |
| **B** | Three.js | Full-screen app | Light, shadows, see-through walls | Best looking; more code, labels overlap |
| **C** | MapLibre | In the page | Solid blocks | Blocks hide the rooms behind them |
| **D** | MapLibre | In the page | Stacked floors | Too small on a phone |

## Findings so far (1 December 2026, laptop browser and 375 px phone emulation)

- **Look:** the cut-away style (A) reads best of the MapLibre options; solid blocks (C) hide rooms; stacked floors (D) are too small on a phone. B looks richest.
- **Speed:** 45–60 FPS in a laptop browser for all variants.
- **Taps:** in A, taps on walls select the room they belong to, nearest first, so the selected room is the one seen. A 2.5 m lift is selectable at phone size.
- **Labels:** A hides colliding labels and shows WC, Lift, Stairs for small rooms. B's labels overlap on small rooms.
- **Floors:** buttons work everywhere. In D, tapping a faded floor does not select it, so stacked floors need buttons.
- **Laptop mouse:** in A, rotation is right-drag or the rotate buttons; in B, left-drag rotates.
- **In the page vs full screen:** C and D sit in a scrolling page, so map gestures may fight page scroll; `&coop=1` is the fix to try.

## Still to test on real phones

1. FPS while rotating and zooming (A and B)
2. Tapping small rooms with a finger
3. Whether rooms, corridor and toilets are easy to tell apart
4. Knowing which floor you are on; switching floors
5. Search (for example P104)
6. Finding how to rotate on a laptop
7. Which of A and B the team prefers, and why

## Early verdict (to confirm on phones)

MapLibre (A) is enough for the MVP and joins the outdoor map with no extra work. Take B's nicer touches (floors lifting apart, lighting) later if time allows. Three.js is only needed if real phones show poor FPS or tapping with A.
