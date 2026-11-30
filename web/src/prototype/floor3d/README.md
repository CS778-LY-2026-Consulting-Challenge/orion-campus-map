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

## Early verdict (to confirm on phones)

MapLibre `fill-extrusion` is enough for the MVP. Variant B's cut-away style is the strongest direction. Keep floor buttons; give small rooms bigger tap targets or a list; consider rotate buttons on laptops. Three.js is not needed unless real phones show poor FPS or tapping.
