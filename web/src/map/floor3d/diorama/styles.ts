// Style presets for the diorama, so buildings do not all look alike. Each
// preset sets the outside of the building, its roof, the stone of the island
// and what grows on it. A building gets its preset from the list below, or
// one picked from its code, so any building has a look with no extra work.

export type FacadeKind = 'glass' | 'masonry' | 'concrete' | 'timber'
export type RoofKind = 'solar' | 'garden' | 'slate'
export type TreeKind = 'cherry' | 'green' | 'pohutukawa' | 'jacaranda' | 'golden'

export type BuildingStyle = {
  id: 'glass' | 'heritage' | 'concrete' | 'timber'
  facade: FacadeKind
  /** Cladding, stone or concrete. */
  wall: string
  /** Mullions, fins or window frames. */
  frame: string
  glass: string
  /** How see-through the glass is from outside, when the floors are together. */
  glassOpacity: number
  roof: RoofKind
  roofColour: string
  /** The entrance canopy and the sign's stripe. */
  accent: string
  /** The island's stone sides: blocks, mortar. */
  stone: [string, string]
  trees: TreeKind[]
  flowers: string[]
}

export const STYLES: Record<BuildingStyle['id'], BuildingStyle> = {
  glass: {
    id: 'glass', facade: 'glass', wall: '#EFE8DC', frame: '#3F444D', glass: '#7F9DB2', glassOpacity: 0.62,
    roof: 'solar', roofColour: '#DCD8D1', accent: '#8A5A3B', stone: ['#5F5953', '#3F3B38'],
    trees: ['cherry', 'cherry', 'green'], flowers: ['#F4A6B8', '#FFFFFF', '#F2D16B', '#C9A7E8'],
  },
  heritage: {
    id: 'heritage', facade: 'masonry', wall: '#EADFC8', frame: '#FBF8F1', glass: '#5E7484', glassOpacity: 0.9,
    roof: 'slate', roofColour: '#5A6270', accent: '#7A2E2A', stone: ['#8E7F6A', '#5C5145'],
    trees: ['pohutukawa', 'green', 'green'], flowers: ['#D6455A', '#FFFFFF', '#F2D16B', '#F49AC1'],
  },
  concrete: {
    id: 'concrete', facade: 'concrete', wall: '#D6D3CC', frame: '#C9C5BD', glass: '#4C5B67', glassOpacity: 0.8,
    roof: 'solar', roofColour: '#C9C6C0', accent: '#2F5D7C', stone: ['#77746F', '#4A4845'],
    trees: ['golden', 'green', 'golden'], flowers: ['#F2C14E', '#E8833A', '#FFFFFF', '#9AC0E0'],
  },
  timber: {
    id: 'timber', facade: 'timber', wall: '#F3EEE4', frame: '#B07A4A', glass: '#86A6B6', glassOpacity: 0.55,
    roof: 'garden', roofColour: '#93AE6C', accent: '#5C7F45', stone: ['#7A6552', '#4D3F33'],
    trees: ['jacaranda', 'green', 'jacaranda'], flowers: ['#B490E0', '#FFFFFF', '#F4A6B8', '#F2D16B'],
  },
}

/** The preset chosen for a building on purpose. */
const BY_CODE: Record<string, BuildingStyle['id']> = { '315': 'glass', '105': 'heritage', '109': 'concrete', '311': 'timber' }

export function styleFor(code: string): BuildingStyle {
  const chosen = BY_CODE[code]
  if (chosen) return STYLES[chosen]
  const ids = Object.keys(STYLES) as BuildingStyle['id'][]
  const hash = [...code].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7)
  return STYLES[ids[hash % ids.length]]
}

/** Canopy colours for each kind of tree: leaves, then blossom (if it flowers). */
export const TREE_TONES: Record<TreeKind, { leaves: string[]; blossom?: string[] }> = {
  cherry: { leaves: ['#F4B8C8', '#EFA6BB', '#F8CAD6', '#EB9CB3', '#FBD9E2'] },
  green: { leaves: ['#6FA35C', '#7DB06A', '#5E9150', '#8BBE74'] },
  pohutukawa: { leaves: ['#3F6B45', '#4B7A4F', '#355E3C'], blossom: ['#C8202F', '#E03A3E', '#B3172A'] },
  jacaranda: { leaves: ['#A88BDB', '#B79BE6', '#9678CC', '#C4ADEE'] },
  golden: { leaves: ['#E2B13C', '#D89A2B', '#EAC45A', '#C98B2A'] },
}

/** Trees that drop petals or leaves you can watch fall. */
export const SHEDS: Record<TreeKind, string | null> = {
  cherry: '#F6C2D0', green: null, pohutukawa: '#D8333F', jacaranda: '#B79BE6', golden: '#E0A93A',
}
