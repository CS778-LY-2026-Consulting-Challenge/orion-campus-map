# PROTOTYPE #120: 3D floor of one building (throwaway)

This branch only. Not for `main`. It answers: can MapLibre GL JS `fill-extrusion` show one floor of a building in 3D well enough on phones and laptops, or do we need Three.js?

Uses made-up buildings near longitude 0, latitude 0 (three floors in A to C, seven in D). No University data.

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
| `?variant=A` | **MapLibre, polished**: floor tiles and half-height walls in a product-like screen (search, floor picker, rotate and 2D/3D buttons, room card with a made-up state) |
| `?variant=B` | **Three.js, same screen**: the same building and screen with lighting, soft shadows on laptops, see-through walls, floors that lift apart |
| `?variant=C` | Rough: solid blocks inside the page's map panel |
| `?variant=D` (default) | **Stacked floors, polished** (MapLibre): a seven-storey building with furnished rooms; see below |

Options: `&coop=1` cooperative gestures (two fingers to move the map on phones, Ctrl/Cmd + wheel on laptops); `&labels=all` show every label even when they overlap (C and D).

The bottom bar (or ← →) switches variants. The small dark panel shows floor, selected room, FPS, camera and device pixel ratio.

## Core differences

| | Tech | Layout | Look | Key difference |
|---|---|---|---|---|
| **A** | MapLibre | Full-screen app | Floor tiles, half-height walls | Same library as the outdoor map; quickest to build |
| **B** | Three.js | Full-screen app | Light, shadows, see-through walls | Best looking; more code, labels overlap |
| **C** | MapLibre | In the page | Solid blocks | Blocks hide the rooms behind them |
| **D** | MapLibre | Full-screen app | Stacked floors, Lego-style furniture | Floors spread on hover; picks floors and rooms by its own geometry |

## Variant D (chosen direction)

Three states:

1. **Whole building**: the floors sit together under a roof; no floor is picked.
2. **Preview**: point at the building (or scroll, or hover the level list) and it comes apart into an exploded view, a 5 m gap between floors. The floor under the pointer is solid and furnished, and the floors above and below it part a further 8 m, so moving up and down flips through the floors. The camera does not move. Move to an empty area and the building closes up again. On touch, the first tap previews.
3. **Inside**: click the floor (or a level in the list) to zoom in on it. The other floors move much further away (18 m gaps, up and down) and stay as faint ghosts. The **2D** button shows the floor as a flat plan from straight above (other floors hidden); **3D** goes back. Rooms and facilities open a card (seats, hours, what the room has, facility states; all made up). Moving to an empty area keeps you inside; clicking an empty area, the back button or Esc returns to the whole building.

Notes for whoever builds the real thing:

- The camera centre is raised to the floor's height (`elevation`) so the floor stays centred. MapLibre's `queryRenderedFeatures` and symbol labels do not follow that height, so D picks floors, rooms and facilities by projecting the plan with the camera matrix (`project3d`), and draws room labels as HTML at the floor's height.
- `easeTo` leaves the centre's height alone, and changing the height during an `easeTo` stops it, so D animates the camera itself with `jumpTo`.
- The building floats 120 m above the (invisible) ground so floors below the picked one have room to move down. MapLibre loads tiles for the ground it sees, which is then away from the building, so D's sources stop at zoom 16 (one tile holds the building) and the origin is moved so the building sits mid-tile; otherwise parts of a floor go undrawn when zoomed in.
- Each floor is six `fill-extrusion` layers (slab, edge, tiles, furniture, walls, facade); floors move by changing the base and height expressions.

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
