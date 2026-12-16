import type { LngLat } from '../../shared/types'

/** Where the outdoor map is looking. Kept by the app so the map can come back to it (#126). */
export type CampusView = { center: LngLat; zoom: number; bearing: number; pitch: number }

/** The map opens on the City Campus, where the pilot building is. */
export const START_VIEW: CampusView = { center: [174.7697, -36.8517], zoom: 16, bearing: 0, pitch: 0 }

/** Building tags have zero opacity at this zoom and fade in above it. */
export const BUILDING_CODES_FROM = 14.5

/** How much of the screen's shorter side the whole globe fills, zoomed right out: Apple Maps leaves a margin round it. */
const GLOBE_FILLS = 0.86
/** MapLibre's camera: its vertical field of view, in radians. */
const FIELD_OF_VIEW = 0.6435011087932844

/**
 * The zoom at which the whole globe just fits the map with a margin round it, as in Apple Maps,
 * when the map is looking at the equator: on a phone it fits the width, on a computer the height.
 *
 * MapLibre's camera is 0.5 / tan(fov / 2) heights from the globe's surface, so the globe is
 * seen in perspective and looks smaller than its radius: this finds the radius that looks the
 * right size. Looking at the equator, the globe's radius is 512 / 2π pixels at zoom 0.
 */
export function globeFitZoom(width: number, height: number) {
  const camera = (0.5 / Math.tan(FIELD_OF_VIEW / 2)) * height
  const seen = (GLOBE_FILLS * Math.min(width, height)) / 2 / camera
  const sine = seen / Math.hypot(1, seen)
  const radius = (sine * camera) / (1 - sine)
  return Math.log2((2 * Math.PI * radius) / 512)
}

/**
 * How far out the map can zoom while looking at a latitude, for the globe to look as big as at
 * `fitZoom` on the equator: MapLibre scales the globe up by 1 / cos(latitude) at the same zoom,
 * so that features at the centre are the same size as on the flat map.
 */
export function lowestZoom(fitZoom: number, latitude: number) {
  return fitZoom + Math.log2(Math.cos((latitude * Math.PI) / 180))
}
