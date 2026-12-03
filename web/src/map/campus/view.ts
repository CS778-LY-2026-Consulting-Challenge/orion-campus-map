import type { LngLat } from '../../shared/types'

/** Where the outdoor map is looking. Kept by the app so the map can come back to it (#126). */
export type CampusView = { center: LngLat; zoom: number; bearing: number; pitch: number }

/** The map opens on the City Campus, where the pilot building is. */
export const START_VIEW: CampusView = { center: [174.7697, -36.8517], zoom: 16, bearing: 0, pitch: 0 }

/** Building tags have zero opacity at this zoom and fade in above it. */
export const BUILDING_CODES_FROM = 14.5
