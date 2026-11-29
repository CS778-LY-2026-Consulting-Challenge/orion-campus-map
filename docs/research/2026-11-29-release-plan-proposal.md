# Orion Campus Map: Release Plan Proposal

Date: 29 November 2026

**Status:** a proposal, confirmed by its author in a planning interview. The team has not agreed to it yet. It is to be presented to the team with its trade-offs.

Background research: [Pain points, solutions and evidence](Orion_Pain_Points_and_Solutions_Prioritised.md)

## Scope

| Stage | Scope |
|---|---|
| **Release 1** | Basic 2D map of campus buildings, with floor and room information from the school APIs |
| **Later, research first** | Crowd status for open study spaces (recorded, labelled or predicted) |
| **Later, research first** | User-marked study spaces, with messages such as "This place is marked as quiet study space by 20 users" |
| **Later** | 2.5D maps, markers and photos, 3D models, upload approval |
| **Not needed** | Class timetables |

The order and release numbers of the later items are not decided.

## Decisions

- Release 1 uses only what the school APIs provide. Gaps are considered later.
- Release 1 does not include crowd reporting, crowd prediction or machine learning.
- Crowd status applies to open study spaces only.
- Students record user-marked study spaces on the map themselves.
- The long-term aim for 2.5D is indoor coverage of all campus buildings.
- Release 1 leaves design space for the later work.

## Terms

| Term | Meaning |
|---|---|
| **Open study space** | A designated study place that students can use. The only kind whose crowd is recorded or predicted. |
| **User-marked study space** | A lesser-known place that students add and label themselves. Preferred over "private space", which sounds like a restricted room. |
| **Marker** | An easily seen facility or object on a floor that helps a user work out where they are on the map. |

**Rule:** prayer rooms, community spaces and disability resource rooms are not listed as spare study seats. This applies to user-marked study spaces too.

## Data use and permission

The author confirmed that this is an internal, non-profit school project and that the team is allowed to use the school's map data.

- [ ] Record who gave this permission: _to be filled in_
- [ ] Record what it covers (private development, public release, redrawn floor plans): _to be filled in_

## Design space to leave

A seam is a place where behaviour can be swapped or added without rewriting its callers.

| Decided later | Room to leave |
|---|---|
| Other or additional map data sources | Map data enters through one adapter |
| Crowd recording, labelling and prediction | Study spaces have stable identities. Each future crowd record stores place, level, time and source. |
| Crowd levels and expiry | Settings, not fixed values |
| 2.5D | Keep floor outlines and floor order |
| Markers, photos and 3D models | A marker can hold different media types |
| User-marked spaces and upload approval | Submissions have a source and a review status |

Building the later features is out of scope for release 1.

## Open for research

### Needed for release 1

- What the school map APIs return, and whether floors and rooms are complete for all buildings.
- Whether the University offers official access or a key for this data.
- Tech stack: web app, PWA or native, and the map library.

### Later

- How to record, label or predict the crowd of open study spaces.
- How to count each user once on a user-marked space, whether sign-in is needed, and privacy.
- Upload approval and privacy in photos.
- 2.5D approach, and how a photo could become a 2.5D or 3D marker.
- Reusing code from campus-world-model.

## Trade-offs to explain to the team

- On 25 November the team ranked the study-space finder (S7) highest. Release 1 now delivers only the map.
- On its own, the release 1 map overlaps the official UoA map and campus-world-model. The proposal needs to say what it adds, or present it as the foundation for later features.
- The agreed priorities link to UoA Maps for directions (S9), wait-list indoor positioning (S11) and call sensor-based occupancy unrealistic for now.

## Findings so far

Checked on 28 and 29 November 2026. These are starting points, not a complete review.

- [campus-world-model](https://github.com/pengqianhan/campus-world-model) is an unofficial 3D map with floors and room search. Its code is MIT-licensed; the licence does not cover the data ([NOTICE](https://github.com/pengqianhan/campus-world-model/blob/main/NOTICE)).
- It requests venues, buildings, categories and locations from `api.mapsindoors.com`, the same anonymous requests the [public UoA map](https://maps.auckland.ac.nz/) makes ([fetch script](https://github.com/pengqianhan/campus-world-model/blob/main/scripts/schools/uoa/fetch-mapsindoors.ts)). This is not an openly licensed API. Only the fetch script, part of the converter, notices and related documents were read.
- It leaves out floors with student accommodation and childcare centres ([data sources](https://github.com/pengqianhan/campus-world-model/blob/main/docs/data-sources.md)). Consider the same rule.
- [TripoSR](https://github.com/VAST-AI-Research/TripoSR) (MIT) makes a draft 3D model from one image. Not tested on campus photos.
- A [UNSW study](https://arxiv.org/abs/2104.10667) estimated classroom occupancy from campus Wi-Fi data and found raw connection counts unreliable.
- How Amap computes indoor crowding is unconfirmed; no official explanation was found.

## Next steps

1. Run `/setup-matt-pocock-skills`.
2. In a new session, run `/grill-with-docs` with the prompt below.
3. In that same session, run `/to-spec`, then `/to-tickets`.
4. Run `/implement` once per ticket, each in a new session.

```text
Read docs/research/. Plan release 1 only. First use the research skill to
check what the school map APIs return, then settle the tech stack.
```
