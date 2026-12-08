import type maplibregl from 'maplibre-gl'
import { PALETTE } from './palette'
import { SLAB } from './scene'

export const BACKGROUND = PALETTE.background
export const OVERVIEW = { pitch: 58, bearing: -32 }
export const INSIDE = { pitch: 50, bearing: -24 }
const SELECTED = ['boolean', ['feature-state', 'selected'], false] as maplibregl.ExpressionSpecification
const HOVER = ['boolean', ['feature-state', 'hover'], false] as maplibregl.ExpressionSpecification
const MATCH = ['boolean', ['feature-state', 'match'], false] as maplibregl.ExpressionSpecification
export const TILE_TOP = SLAB + 0.08

export const STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {},
  layers: [{ id: 'background', type: 'background', paint: { 'background-color': BACKGROUND } }],
}

// Each floor's parts sit `o` metres up; the selected room's tile lifts a little.
const SELECTED_TILE = ['all', SELECTED, ['==', ['get', 'part'], 'tile']] as maplibregl.ExpressionSpecification
export const heights = (o: number) => ({
  'fill-extrusion-base': ['+', ['get', 'b'], o] as maplibregl.ExpressionSpecification,
  'fill-extrusion-height': ['+', ['get', 'h'], o, ['case', SELECTED_TILE, 0.3, 0]] as maplibregl.ExpressionSpecification,
})
// The selected room's tile and walls stand out; a hovered tile is lightly tinted.
// While the facility filter is on (#160), matching rooms are yellow and the
// others fade, as in the #94 design.
export const colour = (filtering: boolean) => ['case',
  SELECTED, ['match', ['get', 'part'], 'tile', PALETTE.selected, 'wall', PALETTE.selectedWall, ['get', 'c']],
  MATCH, ['match', ['get', 'part'], 'tile', PALETTE.match, ['get', 'c']],
  HOVER, ['match', ['get', 'part'], 'tile', PALETTE.hover, ['get', 'c']],
  filtering ? ['match', ['get', 'part'], 'tile', PALETTE.dimmed, ['get', 'c']] : ['get', 'c'],
] as maplibregl.ExpressionSpecification
export const COLOUR = colour(false)
export const EDGE = PALETTE.edgeOther
