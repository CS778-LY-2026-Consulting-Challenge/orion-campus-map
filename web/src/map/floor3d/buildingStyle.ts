// Shared settings for the 3D view: the map's empty style (the diorama draws
// everything you see), its background, the view inside a floor, and the
// height of the room tiles. The whole-building view (OVERVIEW) lives with the
// island in diorama/layout.ts, which uses it to plant its trees.
import type maplibregl from 'maplibre-gl'
import { PALETTE } from './palette'
import { SLAB } from './scene'

export const BACKGROUND = PALETTE.background
/** The view inside a floor, turned from the building's own direction like the whole-building view. */
export const INSIDE = { pitch: 50, bearing: -24 }
export const TILE_TOP = SLAB + 0.08

export const STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {},
  layers: [{ id: 'background', type: 'background', paint: { 'background-color': BACKGROUND } }],
}
