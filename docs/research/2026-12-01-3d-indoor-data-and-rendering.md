# 3D Indoor Data and Rendering for One Pilot Building

Date: 1 December 2026

**Status:** research for [#92](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/issues/92). The decisions are for the team at [#79](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/issues/79). Nothing here is legal advice.

Related: [Release plan proposal](2026-11-29-release-plan-proposal.md), [#98](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/issues/98) (3D view), [#120](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/issues/120) (phone prototype), [#80](https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/issues/80) (data permission).

## Summary

- **Only one source has full indoor data:** the University's MapsIndoors map behind [maps.auckland.ac.nz](https://maps.auckland.ac.nz/). OpenStreetMap has almost no indoor data for the City Campus. The University does publish floor-plan images for some buildings, including Kate Edger and the General Library. They help us check data, but they are pictures, not map data.
- **Every likely pilot building has floors, floor outlines, room shapes and room codes** in that map. The figures below come from campus-world-model's published snapshot (13 October 2026), not from MapsIndoors directly.
- **Permission is the main blocker, not technology.** The University's copyright page allows non-profit educational use only if content is "not altered". Redrawing floors in 3D alters them, so we need written permission. campus-world-model's data does not avoid this: its NOTICE says that data "remains the University of Auckland's copyright".
- **The official MapsIndoors 3D needs a MapsIndoors API key, the Mapbox map engine, and MapsPeople to switch 3D on.** It does not work with MapLibre. We have no key.
- **A pilot building is small for a phone.** The largest candidate has about 6,400 outline points over 13 floors. Rough load is in the low tens of thousands of triangles (estimate). Real speed is unknown until #120 tests it on phones.

**Recommendation for #79** (a recommendation, not a decision):

| Decision | Recommendation | Main trade-off |
|---|---|---|
| Pilot building | **Kate Edger Information Commons (315)** | Many facilities and study spaces on 6 floors, no hidden floors, and official floor-plan images for Levels 0–4 to check against. But only 10 rooms have published outlines in campus-world-model's data (the other 85 room codes are points), and the public plans stop at Level 4 while the map has Level 5. |
| Data source | **MapsIndoors data, through one map adapter, only after #80 records written permission.** Ask the University for an official export or key at the same time. | Best data, but we cannot publish anything until permission is recorded |
| 3D approach | **MapLibre GL JS `fill-extrusion`**, one floor at a time, for both the outdoor 2D map and the indoor 3D. Move to a Three.js custom layer only if #120 shows `fill-extrusion` is not good enough. | Fastest, one library, no key, but a plain look: solid blocks, flat labels, no see-through walls |

## Questions

1. Which City Campus buildings could be the pilot, and what data does each have?
2. Where can floors, rooms and room codes come from, and what permission does each source need?
3. How do the 3D options compare: MapsIndoors 3D, campus-world-model code, MapLibre and Three.js?
4. How will this perform on mid-range phones and laptops, and what can only testing tell us?
5. What is unknown, and what should #79 decide?

## 1. Candidate pilot buildings

**How we know.** campus-world-model publishes data derived from the University map. Its files are [`public/data/uoa/campus.json`](https://github.com/pengqianhan/campus-world-model/blob/main/public/data/uoa/campus.json), [`rooms-index.json`](https://github.com/pengqianhan/campus-world-model/blob/main/public/data/uoa/rooms-index.json) and `plans/<building>.json`. The snapshot date is 2026-10-13 ([meta.json](https://github.com/pengqianhan/campus-world-model/blob/main/public/data/uoa/meta.json)). We read those files and counted. No data was saved to this repository. The University map itself was not queried.

In campus-world-model's published form:

- **Learning spaces** (lecture theatres, teaching rooms, labs, study spaces, student hubs) have a code, a name and an outline.
- **Other searchable rooms** have a code, a floor and a point, with no outline.
- **Other spaces** have an outline and a type (toilet, stairs, lift, cafe, office and so on), with no code.
- **Floor outlines** exist for every floor. A missing outline is filled from the building footprint, and this is flagged.
- **Floor heights** are not in the source. campus-world-model uses 3.6 m per floor as a display rule ([converter](https://github.com/pengqianhan/campus-world-model/blob/main/scripts/schools/uoa/mapsindoors.ts)).

| Building | Floors (names as on the map) | Rooms with code and outline | Room codes as points | Floor-plan shapes | Notes |
|---|---|---|---|---|---|
| **315 Kate Edger Information Commons** | 6 (0–5) | 10: 2 study, 4 computer labs, 2 student hubs, 2 teaching | 85 | 289 | Shapes include cafes, groceries, pharmacy, post, gym, health and counselling, kitchen, all toilet types, showers, lifts and stairs. campus-world-model also has a detailed exterior model. |
| 109 General Library | 11 (B, G, 1, 1M, 2–8) | 8: 3 lecture theatres, 3 student hubs, 2 labs | 97 | 328 | Exterior model in campus-world-model. Fewer kinds of facility. |
| 301 Science Centre | 12 (B–10) | 12 | 156 | 444 | Floor B outline is the footprint. Floor 10 is partly drawn. |
| 302 Science Centre | 13 (B, G, 1–11) | 34 (26 labs) | 645 | 861 | Mostly labs. Exterior model in campus-world-model. |
| 303 Science Centre | 13 (SB, B, G, 1–8, M8, 9) | 29: 6 lecture theatres, 14 teaching | 75 | 468 | Floor 8 is partly drawn. Exterior model in campus-world-model. |
| 401 Engineering Block 1 | 13 (2–14) | 7 | 33 | 248 | |
| 405 Engineering Block 5 | 12 (1–12) | 36 (8 study, 17 labs) | 162 | 696 | |
| 260 Owen G Glenn Building | 13 (P1–P5, 0–7) | 46 (16 computer labs, 24 teaching) | 130 | 982 | Floor 7 is not drawn. Five parking levels. |

- None of these buildings has a floor that campus-world-model hides for student accommodation or childcare. Its rule ([data sources](https://github.com/pengqianhan/campus-world-model/blob/main/docs/data-sources.md)) hides "Stud Residential Accom" floors and buildings named Early Childhood, Kōhanga Reo or ECE.
- **Official floor-plan images** exist for two candidates: [Kate Edger Levels 0–4](https://www.auckland.ac.nz/en/library/hours/keic-floorplans.html) and the [General Library Levels G, 1, M and 2–6](https://www.auckland.ac.nz/en/library/hours/general-library.html). Both are static images, one per level. Whether they show room codes was not checked. Kate Edger's public plans stop at Level 4, while campus-world-model's data has Levels 0–5; whether Level 5 is open to students is **unconfirmed**. Other partial plans exist for Engineering (401/405) and the Owen G Glenn entrances (from a teammate's map data inventory, 30 November; not checked here).
- **Unknown:** how heavily students use each building. No usage figures were checked. "Students use it heavily" is the team's judgement.
- **Unknown:** what the raw MapsIndoors data holds beyond campus-world-model's published subset. The converter's types suggest that each location has a name, type, floor, geometry and status. It probably has outlines for more rooms than campus-world-model publishes. Not checked.
- **Watch for:** the source has types such as "Disability services" and "Parent Space". Our rule says these, prayer rooms and community spaces are never shown as spare study seats. The adapter must filter by type, not by the "study" kind alone.

## 2. Data sources and permission

| Source | What it has | Access | Terms found | Permission we need |
|---|---|---|---|---|
| **MapsIndoors data behind maps.auckland.ac.nz** | Buildings, floors, floor outlines, room shapes, codes, types | **Official route:** a MapsIndoors API key from MapsPeople, plus a Google Maps or Mapbox key ([prerequisites](https://docs.mapsindoors.com/sdks-and-frameworks/web/tutorial/getting-started/map-engine-provider)). How a third party gets the University's key: unknown. **Unofficial route:** the public page makes anonymous `api.mapsindoors.com/sync/...?solutionId=auckland` requests. No key appears in campus-world-model's [fetch script](https://github.com/pengqianhan/campus-world-model/blob/main/scripts/schools/uoa/fetch-mapsindoors.ts). | **MapsPeople terms of service:** not found in public. Only support and partner terms were found ([partnering terms](https://www.mapspeople.com/legal/general-terms-and-conditions-of-partnering)). **University [copyright page](https://www.auckland.ac.nz/en/admin/footer-links/copyright.html):** allows not-for-profit educational use only if "textual and graphical content are not altered" and ownership is acknowledged. Commercial use needs written permission. The [map help page](https://www.auckland.ac.nz/en/on-campus/our-campuses/campus-maps/maps.html) states no terms or data contact. | Written permission from the University (#80). It should cover development, storing data, redrawing in 3D, screenshots and public release. Whether MapsPeople must also agree: **unconfirmed**. |
| **campus-world-model processed data** | The subset described in section 1 | Public on GitHub | Code is MIT. The data is not: per the [NOTICE](https://github.com/pengqianhan/campus-world-model/blob/main/NOTICE), University-derived data "remains the University of Auckland's copyright". | Same as the row above. No record of University permission was found in its README, NOTICE, data-sources or [design notes](https://github.com/pengqianhan/campus-world-model/blob/main/docs/schools/DESIGN.md). Copying it adds no rights. |
| **OpenStreetMap** | Building outlines, some `building:levels`. Almost no indoor data. | Overpass API, or tiles | [ODbL 1.0](https://www.openstreetmap.org/copyright): credit "OpenStreetMap contributors", and share alike for adapted databases. The [tile policy](https://operations.osmfoundation.org/policies/tiles/) requires attribution and a real User-Agent, offers no SLA, and does not allow offline use. | None. Follow ODbL. Fine for the outdoor base map and building footprints. |
| **University published plans** | The [campus maps page](https://www.auckland.ac.nz/en/on-campus/our-campuses/campus-maps.html) has the digital map and PDF campus maps (City Campus PDF, 7.4 MB). Library pages have floor-plan images per level for [Kate Edger](https://www.auckland.ac.nz/en/library/hours/keic-floorplans.html) (Levels 0–4) and the [General Library](https://www.auckland.ac.nz/en/library/hours/general-library.html). They are images, not map data. | Public pages | Same copyright page; no page-specific terms | Fine for checking our data by eye. Tracing them into 3D alters them, so it needs the same permission as MapsIndoors. Whether the City Campus PDF shows floors: **not checked** (not downloaded). |
| **LINZ NZ Building Outlines** | 2D roof outlines of buildings, nationwide. No building heights. | Public download ([layer](https://data.linz.govt.nz/layer/101290-nz-building-outlines/)) | Creative Commons Attribution 4.0: credit LINZ | None beyond attribution. A good source for building shapes on the outdoor map. LINZ LiDAR elevation layers could give building heights: **not checked**. |
| **Draw it ourselves** | Whatever we draw | Site visit, pacing, photos | Our own work | None for our own drawing. **Tracing the University map counts as using its data**, so it needs the same permission. Effort is high (days per building) and accuracy is low. Use it only as a fallback. |

**OpenStreetMap check.** On 1 December 2026 we ran an Overpass count for the City Campus area (about −36.856 to −36.847, 174.764 to 174.774):

- 19 features with any `indoor=*` tag;
- one `indoor=room` (a lift);
- no room codes;
- 198 buildings with `building:levels`, not all of them University buildings.

OpenStreetMap cannot provide the pilot building's floors or rooms.

## 3. 3D rendering options

| Option | Outdoor map library | Licence, cost, key | What it gives | Rough effort for 2 developers |
|---|---|---|---|---|
| **A. MapsIndoors Web SDK 3D** | **Mapbox GL JS only** for 3D. Google Maps is supported for 2D. MapLibre is not listed. | Needs a MapsIndoors API key and a Mapbox token. 3D needs Web SDK v4.18.0+ and MapsPeople must enable it "for your Solution(s)" ([3D maps](https://docs.mapsindoors.com/sdks-and-frameworks/web/map-visualization/3d-maps)). MapsPeople publishes no list prices ([blog](https://blog.mapspeople.com/how-much-does-an-indoor-navigation-solution-cost)). | 3D walls and room extrusions set in the MapsIndoors CMS. 3D models (.glb, low-poly, about 25–100 KB advised). Floor selector and data in one package. | Low code effort **if** the University gives a key with 3D enabled. Otherwise blocked. Whether the University's solution has 3D enabled: **unknown**. |
| **B. Reuse campus-world-model code** | None. It draws its own scene in local metres, without a map library. | MIT: keep the copyright notice. Stack: Three.js 0.186, Preact, Vite ([package.json](https://github.com/pengqianhan/campus-world-model/blob/main/package.json)). | A cut-away floor view, room outlines, facility icons, and a detailed Kate Edger exterior. Also hidden-floor rules in the converter, and a device tier check ([tier.ts](https://github.com/pengqianhan/campus-world-model/blob/main/src/scene/street/tier.ts)). | High to lift: the scene is one 3,587-line file ([CampusScene.ts](https://github.com/pengqianhan/campus-world-model/blob/main/src/scene/CampusScene.ts)) tied to its own data format. Low as a **reference**: [geometry.ts](https://github.com/pengqianhan/campus-world-model/blob/main/src/scene/geometry.ts), [indoor.ts](https://github.com/pengqianhan/campus-world-model/blob/main/src/shared/indoor.ts), the floor rules and the type lists. |
| **C. MapLibre GL JS `fill-extrusion`** | MapLibre itself, so one library does outdoor 2D and indoor 3D | BSD-3-Clause style licence, no key. Map tiles need a provider: OSM tiles under their policy, or a keyed provider. | Rooms extruded from GeoJSON using `height` and `base_height` ([indoor example](https://maplibre.org/maplibre-gl-js/docs/examples/extrude-polygons-for-3d-indoor-mapping/)). Two-finger rotate, pitch and zoom are built in. Floors are not built in: we filter by level ourselves. Limits: `fill-extrusion-opacity` is not data-driven, and overlapping extrusions do not show through each other ([style spec](https://maplibre.org/maplibre-style-spec/layers/)). A plugin with a level control exists ([maplibre-gl-indoorequal](https://github.com/indoorequal/maplibre-gl-indoorequal), BSD-3). It needs a key or its own tiles, and it targets OSM indoor data. | **Low**: a rough floor in about 1 day, the full feature in 2–3 days (estimate). |
| **D. Three.js** | **Alone:** a separate view next to an outdoor map, using OrbitControls. **Combined:** inside MapLibre through [`CustomLayerInterface`](https://maplibre.org/maplibre-gl-js/docs/API/interfaces/CustomLayerInterface/) ("render directly into the map's GL context using the map's camera"), or the `maplibre-gl-three` helper in MapLibre's [three.js example](https://github.com/maplibre/maplibre-gl-js/blob/main/test/examples/add-3d-tiles-3d-objects-and-models-using-threejs.html). | MIT, no key | Full control: [`ExtrudeGeometry`](https://threejs.org/docs/pages/ExtrudeGeometry.html) walls and floors, transparency, highlight materials, raycaster picking, 3D labels | **Medium** alone (2–4 days, estimate). **Medium-high** as a custom layer, because camera, projection and tap picking must line up with the map. |

**Which outdoor library goes with each option:**

- A goes with Mapbox (3D) or Google (2D).
- B has no outdoor library.
- C is MapLibre.
- D goes with any library when used alone, or MapLibre (or Mapbox) as a custom layer.

**Not checked:**

- whether MapLibre's `queryRenderedFeatures` picks a tapped extrusion reliably on phones;
- whether room-code labels (symbol layers) sit well over extruded floors.

Both are for #120 to test.

## 4. Performance on phones and laptops

**What the data size suggests (estimate).** These counts are outline points, from the published plan files:

| Building | Whole building | Busiest floor |
|---|---|---|
| 315 Kate Edger | 1,827 | 476 |
| 109 General Library | 1,909 | 401 |
| 405 Engineering Block 5 | 4,180 | 453 |
| 302 Science Centre | 4,670 | 523 |
| 260 Owen G Glenn | 6,403 | 1,023 |

An extruded prism costs about 4 triangles per outline point. So even a whole building is in the low tens of thousands of triangles, and one floor is a few thousand. This is a rule-of-thumb estimate, not a measurement. Polygon count is unlikely to be the problem.

**More likely costs** (from [MDN WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices)):

- **Draw calls.** One Three.js mesh per room means hundreds of draw calls. Merge the geometry, or use one layer (MapLibre does this for us). MDN: batching "will generally improve performance".
- **Screen pixels.** High `devicePixelRatio` phones fill many pixels. Rendering at a lower resolution is the usual fix.
- **Memory and context loss.** MDN says to handle `webglcontextlost`, which "can be emitted when the GPU runs out of memory".
- **Safe limits.** Do not rely on more than the "universally supported" limits, for example `MAX_TEXTURE_SIZE` 4096.
- **Labels.** Room-code text, and transparent walls (sorting), cost more than the geometry.
- campus-world-model turns off its effects on phones and software renderers ([tier.ts](https://github.com/pengqianhan/campus-world-model/blob/main/src/scene/street/tier.ts)). This suggests its author found phones short of power. Its numbers are not published.

**Only testing can tell us (#120):**

- frame rate while rotating on the team's real mid-range phones (iOS Safari and Android Chrome);
- whether the page scroll and the map's pinch and rotate gestures conflict;
- whether room-code labels collide or are readable at phone size;
- how reliable tapping is on small rooms such as toilets and lifts;
- load time on mobile data;
- heat and battery after a few minutes.

## 5. Unknowns and gaps

- **Unconfirmed:** whether the University (or MapsPeople) allows a student app to use the map data. The permission record in the release plan is still blank. Who can grant it is unknown. A lead for #80: the map's builder, NGIS, says the system combines Google Maps and MapsIndoors and that the University manages the map content itself ([case study](https://ngis.com.au/case-studies/university-auckland/)), so the data owner is inside the University.
- **Unconfirmed:** whether Kate Edger Level 5 is open to students (it is in the map data but not in the public floor plans).
- **Unconfirmed:** MapsPeople's terms for third parties calling `api.mapsindoors.com` with the University's solution ID. No public terms of service were found.
- **Unknown:** whether the University can give us an official export or key, and whether its solution has 3D enabled.
- **Unknown:** what the raw MapsIndoors data holds beyond campus-world-model's published subset. This includes outlines for non-learning rooms and accurate floor heights. The source has no floor heights.
- **Unknown:** how heavily students use each candidate building.
- **Not checked:** whether the City Campus PDF map contains any floor detail.
- **Not checked:** MapLibre tap picking and label placement on extrusions, and real phone frame rates.
- **Gap:** floor names differ between buildings (0–5, B/G/1, P1–P5, mezzanines such as M8). The floor switcher must show the map's own names, in the map's order.
- **Gap:** the data snapshot is from October 2026. It may change, and the source has no change feed.

## Findings so far

Checked on 1 December 2026. These are starting points, not a full review.

- **Read:**
  - campus-world-model's NOTICE, LICENSE, data-sources, package.json, MapsIndoors fetch script and the first part of its converter, data types, and the headers of its scene, interior and indoor files;
  - its UoA data files, for counting only;
  - MapsIndoors Web SDK pages on 3D and prerequisites;
  - MapLibre's indoor example, style spec, `CustomLayerInterface` page, and its three.js example source;
  - the University's copyright, campus maps and map help pages, and the Kate Edger and General Library floor-plan pages;
  - the LINZ NZ Building Outlines layer page;
  - a teammate's UoA map data inventory (30 November 2026), which pointed to the floor-plan pages, LINZ and the NGIS case study;
  - the OSM copyright and tile policy pages;
  - MDN's WebGL best practices.
- **Ran:** one Overpass count query.
- **Not done:**
  - no request to `api.mapsindoors.com`;
  - no University map data or key copied into this repository;
  - the University map was not inspected in a browser;
  - no prototype was built.

## Sources

- campus-world-model: [repository](https://github.com/pengqianhan/campus-world-model), [NOTICE](https://github.com/pengqianhan/campus-world-model/blob/main/NOTICE), [data sources](https://github.com/pengqianhan/campus-world-model/blob/main/docs/data-sources.md), [fetch script](https://github.com/pengqianhan/campus-world-model/blob/main/scripts/schools/uoa/fetch-mapsindoors.ts), [converter](https://github.com/pengqianhan/campus-world-model/blob/main/scripts/schools/uoa/mapsindoors.ts), [types](https://github.com/pengqianhan/campus-world-model/blob/main/src/shared/types.ts), [meta.json](https://github.com/pengqianhan/campus-world-model/blob/main/public/data/uoa/meta.json)
- MapsIndoors: [3D maps](https://docs.mapsindoors.com/sdks-and-frameworks/web/map-visualization/3d-maps), [managing 3D maps](https://docs.mapsindoors.com/sdks-and-frameworks/web/map-visualization/3d-maps/managing-your-3d-maps), [map engine provider](https://docs.mapsindoors.com/sdks-and-frameworks/web/tutorial/getting-started/map-engine-provider), [pricing blog](https://blog.mapspeople.com/how-much-does-an-indoor-navigation-solution-cost), [partnering terms](https://www.mapspeople.com/legal/general-terms-and-conditions-of-partnering)
- University of Auckland: [Maps](https://maps.auckland.ac.nz/), [campus maps](https://www.auckland.ac.nz/en/on-campus/our-campuses/campus-maps.html), [map help](https://www.auckland.ac.nz/en/on-campus/our-campuses/campus-maps/maps.html), [copyright](https://www.auckland.ac.nz/en/admin/footer-links/copyright.html), [Kate Edger floor plans](https://www.auckland.ac.nz/en/library/hours/keic-floorplans.html), [General Library floor plans](https://www.auckland.ac.nz/en/library/hours/general-library.html)
- NGIS: [University of Auckland case study](https://ngis.com.au/case-studies/university-auckland/)
- LINZ: [NZ Building Outlines](https://data.linz.govt.nz/layer/101290-nz-building-outlines/)
- OpenStreetMap: [copyright and ODbL](https://www.openstreetmap.org/copyright), [tile usage policy](https://operations.osmfoundation.org/policies/tiles/), [Overpass API](https://overpass-api.de/)
- MapLibre: [indoor extrusion example](https://maplibre.org/maplibre-gl-js/docs/examples/extrude-polygons-for-3d-indoor-mapping/), [style spec layers](https://maplibre.org/maplibre-style-spec/layers/), [CustomLayerInterface](https://maplibre.org/maplibre-gl-js/docs/API/interfaces/CustomLayerInterface/), [three.js example source](https://github.com/maplibre/maplibre-gl-js/blob/main/test/examples/add-3d-tiles-3d-objects-and-models-using-threejs.html), [maplibre-gl-indoorequal](https://github.com/indoorequal/maplibre-gl-indoorequal)
- Three.js: [ExtrudeGeometry](https://threejs.org/docs/pages/ExtrudeGeometry.html)
- MDN: [WebGL best practices](https://developer.mozilla.org/en-US/docs/Web/API/WebGL_API/WebGL_best_practices)
