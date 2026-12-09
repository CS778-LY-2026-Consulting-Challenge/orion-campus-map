# Map filter review checks

PR: https://github.com/CS778-LY-2026-Consulting-Challenge/orion-campus-map/pull/265

## Proposed clarification of S2-AC07

This wording preserves the confirmed low-density design. It is a proposal for
spec #78 and implementation tasks #101 and #156; their issue bodies have not
been changed.

Default markers are quiet and limited by viewport size, zoom and collisions.
Facilities hidden by that budget remain reachable through filters and lists.
Filtering prioritises matching places and hides unrelated markers, including
when there are zero matches. Hover or keyboard focus exposes a reported
facility state in words; selected or highlighted facility markers show a state
word or icon as well as colour, and details show the full state. The legend
explains the states. University-map rooms show their type, not a reported
working state.

## Manual checks

- [ ] On a desktop and phone, open an unfiltered floor. Background markers are
  quiet, limited and do not overlap. Zooming in allows more background markers.
- [ ] With both an Other room and Other facilities present, open the picker.
  Room and Other facility show independent counts. Toggle each individually,
  then together; each retains its own selection in the home chips and results.
- [ ] Select a place, then apply a type with zero matches. The panel says
  No matches here; neither background markers nor the old nonmatching selected
  marker remains visible. No unrelated facilities are implied by the map.
- [ ] Remove that last filter. The quiet default markers return.
- [ ] Filter a type with matches. Matching places are emphasised and unrelated
  markers are hidden; floor counts and the results list agree.
- [ ] Hover over a facility or focus it by keyboard. Its state is available in
  words. Open its details and confirm condition, presence and report time.
- [ ] Select a toilet, lift or stairs. The official room type is shown without
  presenting it as a reported Working facility.
