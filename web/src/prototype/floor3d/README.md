# PROTOTYPE #120: rough 3D floor (throwaway)

This branch only. Not for `main`. It answers: can MapLibre GL JS `fill-extrusion` show one floor of a building in 3D well enough on phones and laptops, or do we need Three.js?

Uses a **made-up three-floor building** near longitude 0, latitude 0. No University data.

## Run

```bash
cd web
npm ci
npm run prototype
```

Open the printed URL. On a phone on the same Wi-Fi, open the "Network" URL. The page's building list needs the C# API; without it, that panel shows an error, which does not affect the prototype.

- `?variant=D` (default) **MapLibre, polished**: B's cut-away style in a product-like screen with search, floor picker, rotate and 2D/3D buttons, a room card with a made-up state, and fly-to on select
- `?variant=E` **Three.js, same screen**: the same building and screen drawn with Three.js: lighting, soft shadows on laptops, see-through walls, floors that lift apart
- `?variant=A` solid blocks inside the page's map panel, vertical floor buttons
- `?variant=B` full-screen cut-away: flat floor tiles, thin walls, floor tabs on top, bottom sheet
- `?variant=C` stacked floors: current floor solid, others faded
- `&coop=1` cooperative gestures (two fingers to move the map on phones, Ctrl/Cmd + wheel on laptops)
- `&labels=all` show every room-code label, even overlapping

The bottom bar (or ← →) switches variants. The dark panel at the top left shows floor, selected room, FPS, camera and device pixel ratio.

## Findings so far (1 December 2026, laptop browser and 375 px phone emulation)

| Question | Finding | Still to check on a real phone |
|---|---|---|
| Clear enough to recognise rooms? | Yes for A and B. **B (cut-away walls) reads best**: rooms look like rooms. A's solid blocks hide what is behind them. C is readable on a laptop but tiny on a phone. | Readability in daylight |
| Smooth? | 45–60 FPS in the laptop browser for all variants. | FPS while rotating on a mid-range phone |
| Gestures vs page scroll | B is full-screen, so no page to scroll. A and C sit in a scrolling page, so map gestures may fight page scroll; `&coop=1` is the fix to try. | Pinch, rotate and scroll on a phone, with and without `&coop=1` |
| Small rooms tappable? | A 2.5 m lift was selectable and highlighted with a mouse click in phone emulation. | With a finger |
| Room-code labels | Labels on small rooms (toilets, lift, stairs) collide; MapLibre hides some (P003, P005 hidden at phone size). Fine for larger rooms. | Whether hidden labels matter to users |
| Floor switching | Buttons work in all variants. In C, **tapping a faded floor does not select it** (MapLibre does not pick the faint extrusion), so stacked floors need buttons. | — |
| Laptop mouse | Left drag pans; scroll zooms. Rotation is right-drag or Ctrl + drag (MapLibre default), which users may not find. | Whether to add rotate buttons or remap left drag |

## D (MapLibre) vs E (Three.js), same screen

| | D · MapLibre | E · Three.js |
|---|---|---|
| Look | Clean and flat; walls read clearly | Richer: light, shadows, see-through walls, floors lift apart when switching |
| Labels | Avoid each other automatically; small rooms show WC, Lift, Stairs | Overlap on small rooms; would need our own collision handling |
| Laptop rotate | Right-drag or the rotate buttons | Left-drag rotates (more natural for a 3D model) |
| Outdoor map | Same library, so the campus map and the building join up | Separate scene; joining the outdoor map is extra work |
| Search, card, fly-to | Built in this prototype | Same screen; fly-to is a smooth target move |
| Code to keep up | Less: styling through layer settings | More: scene, camera, picking, labels, disposal |

Both run at 45–60 FPS in a laptop browser. Phone FPS is still to be measured.

## Early verdict (to confirm on phones)

MapLibre `fill-extrusion` is enough for the MVP. Variant B's cut-away style is the strongest direction. Keep floor buttons; give small rooms bigger tap targets or a list; consider rotate buttons on laptops. Three.js is not needed unless real phones show poor FPS or tapping.
