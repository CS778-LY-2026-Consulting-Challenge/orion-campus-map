// The 3D view's colours (#212), taken from the design tokens (#110, #112) in
// web/src/theme/tokens.css. MapLibre paint cannot read CSS variables, so the
// values are copied here, each next to its token's name: change both together.
import type { RoomKind } from '../../shared/types'

/** Each colour and the token it comes from. */
export const PALETTE_TOKENS = {
  background: ['--map-ground', '#EEEAE1'],
  slab: ['--building-floor', '#F7F4EE'],
  edge: ['--building-slab-left', '#B9A4E6'],
  /** The outline of the floor in view. */
  edgeCurrent: ['--floor-active-edge', '#1F7A4E'],
  /** The outline of the other floors. */
  edgeOther: ['--floor-above-stroke', '#9D93B2'],
  wall: ['--room-wall', '#FFFFFF'],
  wallTop: ['--room-wall-stroke', '#B7ADC9'],
  glass: ['--building-mullion', '#C2B0E6'],
  roof: ['--building-glass', '#F4EEFF'],
  selected: ['--room-selected', '#B9A4E6'],
  selectedWall: ['--building-selected-outline', '#7B5CB8'],
  hover: ['--map-building-side', '#D7CEE9'],
  /** A room that matches the facility filter (#160). */
  match: ['--accent-star', '#FED24D'],
  /** Rooms that do not match while the filter is on (#94: the rest fade). */
  dimmed: ['--room-dimmed', '#F3F0F5'],
  /** A walk inside the building: its band and end, its start, and the dashed approach from a chosen spot. */
  route: ['--primary', '#1F7A4E'],
  routeStart: ['--brand-plum', '#351942'],
  routeApproach: ['--ink-muted', '#6B5B5B'],
} as const satisfies Record<string, readonly [string, string]>

/** Room colours by kind, from the #112 room tokens. */
export const ROOM_TOKENS = {
  study: ['--room-study', '#D2F3E0'],
  teaching: ['--room-seminar', '#FFE1C7'],
  lab: ['--room-booths', '#D7ECFF'],
  toilet: ['--room-toilet', '#E8E4F8'],
  food: ['--room-kitchen', '#FEF0BF'],
  service: ['--room-core', '#ECE7E1'],
  office: ['--room-meeting', '#EBE4F6'],
  lift: ['--room-core', '#ECE7E1'],
  stairs: ['--room-core', '#ECE7E1'],
  other: ['--room-dimmed', '#F3F0F5'],
} as const satisfies Record<RoomKind, readonly [string, string]>

type Colours<T extends Record<string, readonly [string, string]>> = { [K in keyof T]: T[K][1] }
const values = <T extends Record<string, readonly [string, string]>>(tokens: T) =>
  Object.fromEntries(Object.entries(tokens).map(([k, [, hex]]) => [k, hex])) as Colours<T>

export const PALETTE = values(PALETTE_TOKENS)
export const ROOM_PALETTE: Record<RoomKind, string> = values(ROOM_TOKENS)
