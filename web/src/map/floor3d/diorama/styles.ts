// How the diorama looks, in two parts that mix freely: a building's outside
// (its style, chosen to match the real building) and the island it stands on
// (its scenery, picked from its code so it is the same on every visit).

export type TreeKind = 'cherry' | 'green' | 'pohutukawa' | 'jacaranda' | 'golden'

export type BuildingStyle = {
  id: 'glass' | 'metal' | 'concrete' | 'heritage' | 'brick' | 'timber' | 'clocktower'
  /** Cladding, stone, brick or concrete. */
  wall: string
  /** Bands, sills and edges; a little lighter than the wall if not given. */
  trim?: string
  /** Mullions, fins or window frames. */
  frame: string
  glass: string
  /** How see-through the glass is from outside, when the floors are together. */
  glassOpacity: number
  /** A flat roof with its plant and solar panels, the ClockTower's, or a pitched one: how far it overhangs and how steeply it rises. */
  roof: 'flat' | 'clocktower' | { eave: number; pitch: number; run: number }
  roofColour: string
  /** The flat parts of a pitched roof, if they are not its colour. */
  deck?: string
  /** How far the roof stands above the top floor, in metres, for the view to leave room for. */
  rise: number
  /** The sign's stripe. */
  accent: string
}

export type Scenery = {
  id: 'cherry' | 'pohutukawa' | 'golden' | 'jacaranda'
  /** The island's stone sides: blocks, mortar. */
  stone: [string, string]
  trees: TreeKind[]
  flowers: string[]
}

export const STYLES: Record<BuildingStyle['id'], BuildingStyle> = {
  glass: {
    id: 'glass', wall: '#EFE8DC', frame: '#3F444D', glass: '#7F9DB2', glassOpacity: 0.62,
    roof: 'flat', roofColour: '#DCD8D1', rise: 2, accent: '#8A5A3B',
  },
  metal: {
    id: 'metal', wall: '#D3DAE0', frame: '#DDE3E8', glass: '#4F6B7E', glassOpacity: 0.8,
    roof: 'flat', roofColour: '#B9C0C6', rise: 2, accent: '#3B5566',
  },
  concrete: {
    id: 'concrete', wall: '#D6D3CC', frame: '#8F918F', glass: '#4C5B67', glassOpacity: 0.8,
    roof: 'flat', roofColour: '#C9C6C0', rise: 2, accent: '#2F5D7C',
  },
  heritage: {
    id: 'heritage', wall: '#FAF8F3', frame: '#FFFFFF', glass: '#5E7484', glassOpacity: 0.9,
    roof: { eave: 0.9, pitch: 0.55, run: 8 }, roofColour: '#5A6270', rise: 2, accent: '#7A2E2A',
  },
  brick: {
    id: 'brick', wall: '#CB7C5E', trim: '#EBDCC3', frame: '#F1E6D3', glass: '#4F6470', glassOpacity: 0.9,
    roof: { eave: 1, pitch: 0.45, run: 8 }, roofColour: '#B9573C', rise: 2, accent: '#8A3B2A',
  },
  timber: {
    id: 'timber', wall: '#CDA077', trim: '#F1E9DA', frame: '#F1E9DA', glass: '#6D8794', glassOpacity: 0.85,
    roof: { eave: 1.7, pitch: 0.5, run: 9 }, roofColour: '#B4C4A2', rise: 2, accent: '#5C7F45',
  },
  // The ClockTower (105), the campus's landmark: see clockTower.ts.
  clocktower: {
    id: 'clocktower', wall: '#F8F7FB', frame: '#F5F3F9', glass: '#4E5C68', glassOpacity: 0.92,
    roof: 'clocktower', roofColour: '#CB6B42', deck: '#DEDAD2', rise: 18, accent: '#7A2E2A',
  },
}

export const SCENERIES: Record<Scenery['id'], Scenery> = {
  cherry: {
    id: 'cherry', stone: ['#5F5953', '#3F3B38'],
    trees: ['cherry', 'cherry', 'green'], flowers: ['#F4A6B8', '#FFFFFF', '#F2D16B', '#C9A7E8'],
  },
  pohutukawa: {
    id: 'pohutukawa', stone: ['#8E7F6A', '#5C5145'],
    trees: ['pohutukawa', 'green', 'green'], flowers: ['#D6455A', '#FFFFFF', '#F2D16B', '#F49AC1'],
  },
  golden: {
    id: 'golden', stone: ['#77746F', '#4A4845'],
    trees: ['golden', 'green', 'golden'], flowers: ['#F2C14E', '#E8833A', '#FFFFFF', '#9AC0E0'],
  },
  jacaranda: {
    id: 'jacaranda', stone: ['#7A6552', '#4D3F33'],
    trees: ['jacaranda', 'green', 'jacaranda'], flowers: ['#B490E0', '#FFFFFF', '#F4A6B8', '#F2D16B'],
  },
}

/** The buildings that open in 3D, each in the style the real one looks. */
const BUILDINGS: Record<BuildingStyle['id'], string[]> = {
  glass: ['110N', '260', '303S', '315', '439', '620'],
  metal: ['201', '302', '310', '405', '431', '432', '433'],
  concrete: [
    '107', '109', '110', '113', '114', '301', '303', '305', '311', '401', '402', '408', '409', '421E', '421W', '422', '423', '435',
    '619', '801', '802', '803', '804',
  ],
  heritage: ['102', '103', '104', '105S', '106', '119', '130', '212', '215', '216', '250', '322'],
  brick: ['118', '132', '206', '207', '219', '220', '810', '820'],
  timber: ['225', '226', '240', '251', '252', '253', '273', '275'],
  clocktower: ['105'],
}
const STYLE_OF = new Map(Object.entries(BUILDINGS).flatMap(([id, codes]) => codes.map((code) => [code, id as BuildingStyle['id']] as const)))

/** Buildings that open in 3D. */
export const BUILDINGS_IN_3D: ReadonlySet<string> = new Set(STYLE_OF.keys())

/** What sets a building apart from the rest of its style: its own colours, or its roof. */
const OWN: Record<string, Partial<Omit<BuildingStyle, 'id'>>> = {
  // The ClockTower's wings share its orange tiles; the merchants' houses have blue-grey iron.
  '105S': { roofColour: '#CB6B42' },
  '119': { roofColour: '#CB6B42' },
  '106': { wall: '#F0E8DA', roof: 'flat', roofColour: '#CFC9BE' },
  '212': { wall: '#F3EBDD', roofColour: '#76879A' },
  '215': { wall: '#F5F0E6', roofColour: '#76879A' },
  '216': { wall: '#EFE7D8', roofColour: '#76879A' },
  '250': { wall: '#E6CD92', roof: 'flat', roofColour: '#D9CFB8' },
  // Dark glass, and bronze.
  '110N': { glass: '#5F7688', glassOpacity: 0.84 },
  '260': { glass: '#5F7688', glassOpacity: 0.84 },
  '439': { glass: '#85735F', glassOpacity: 0.84, frame: '#4C4239' },
  '620': { glass: '#85735F', glassOpacity: 0.84, wall: '#E8DECD', frame: '#4C4239' },
  '201': { wall: '#EDF0F2' },
  '405': { wall: '#B4BDC4' },
  '432': { wall: '#E9ECEE', roofColour: '#E4E7E9' },
  '433': { wall: '#EDEFF0', roofColour: '#E4E7E9' },
  '110': { trim: '#A06350' },
  '113': { wall: '#EFEEEA', roofColour: '#E2E2E0' },
  '114': { wall: '#EFEEEA', roofColour: '#E2E2E0' },
  '301': { wall: '#B89F8C' },
  '303': { wall: '#EAE8E3' },
  '305': { wall: '#AE9582' },
  '409': { wall: '#DFD2BC' },
  '421E': { wall: '#EFECE6', roof: { eave: 0.6, pitch: 0.4, run: 6 }, roofColour: '#8F6E56' },
  '421W': { wall: '#EFECE6', roof: { eave: 0.6, pitch: 0.4, run: 6 }, roofColour: '#8F6E56' },
  '423': { roof: { eave: 1.4, pitch: 0.35, run: 9 }, roofColour: '#D6C8AE' },
  '435': { wall: '#EDEBE6' },
  '802': { roof: { eave: 0.8, pitch: 0.45, run: 7 }, roofColour: '#7C9C86' },
  '803': { wall: '#F0EADE' },
  '804': { wall: '#EBE9E4' },
  '207': { wall: '#E2CBA6', trim: '#F4EBDA' },
  '810': { wall: '#A5644F', roof: 'flat', roofColour: '#C9BBAE' },
  '820': { roof: 'flat', roofColour: '#CDBFB0' },
  '240': { roofColour: '#A9C0CE' },
  '273': { roofColour: '#9CA4A9' },
  // Fale Pasifika: a great dark roof, like the thatch of a Samoan fale.
  '275': { roof: { eave: 1.6, pitch: 0.95, run: 9 }, roofColour: '#5B5A58' },
}

/** The first buildings in 3D keep the scenery they opened with. */
const SCENERY_OF: Record<string, Scenery['id']> = { '105': 'pohutukawa', '109': 'golden', '311': 'jacaranda', '315': 'cherry' }

export function styleFor(code: string): BuildingStyle {
  return { ...STYLES[STYLE_OF.get(code) ?? 'concrete'], ...OWN[code] }
}

export function sceneryFor(code: string): Scenery {
  const chosen = SCENERY_OF[code]
  if (chosen) return SCENERIES[chosen]
  const all = Object.values(SCENERIES)
  const hash = [...code].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7)
  return all[hash % all.length]
}

/**
 * Canopy colours for each kind of tree, lightest first and darkest last: the
 * top of a crown takes the light tones and its underside the dark one, so it
 * reads as a rounded mass lit from above. Flowering trees also carry small
 * blossoms on the outside of the crown, paler where they face the sky.
 */
export const TREE_TONES: Record<TreeKind, { leaves: string[]; blossom?: string[]; blooms?: string[] }> = {
  cherry: { leaves: ['#F8CAD6', '#F4B8C8', '#EFA6BB', '#E39CB2'], blooms: ['#FFEDF2', '#FBD9E2', '#F6C7D5'] },
  green: { leaves: ['#8BBE74', '#7DB06A', '#6FA35C', '#4F7F45'] },
  pohutukawa: { leaves: ['#4B7A4F', '#3F6B45', '#3A6340', '#2E5235'], blossom: ['#C8202F', '#E03A3E', '#B3172A'], blooms: ['#F0484C', '#E03A3E', '#FF6A5E'] },
  jacaranda: { leaves: ['#C4ADEE', '#B79BE6', '#A88BDB', '#7C66BF'], blooms: ['#D9CCF7', '#CBBAF3', '#BCA7EE'] },
  golden: { leaves: ['#EAC45A', '#E2B13C', '#D89A2B', '#B37A24'] },
}

