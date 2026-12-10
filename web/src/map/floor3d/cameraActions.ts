// What the 3D view's tilt buttons and compass do (#275), apart from how they look (CameraButtons.tsx).
import type maplibregl from 'maplibre-gl'
import { clampPitch } from './buildingInteractions'

/** How a button moves the view: eased, or at once with reduced motion; `onMove` first marks it moved by hand and stops any camera move under way. */
export type Motion = { reduced: boolean; onMove: () => void }

/** Degrees one press of a tilt button turns the view. */
const TILT_STEP = 15
const MOVE_MS = 300

/** Tilt the view up or down one step, within 0° and MAX_PITCH (buildingInteractions.ts). */
export function tiltBy(map: maplibregl.Map, step: 'up' | 'down', { reduced, onMove }: Motion) {
  onMove()
  const pitch = clampPitch(map.getPitch() + (step === 'up' ? TILT_STEP : -TILT_STEP))
  if (reduced) map.jumpTo({ pitch })
  else map.easeTo({ pitch, duration: MOVE_MS })
}

/** Within this many degrees of north, the view already faces north. */
const NORTH_DEG = 1
export const facesNorth = (bearing: number) => Math.abs(bearing) < NORTH_DEG

/** Turn the view to face north, keeping its tilt, zoom and place; if it already faces north, reset the view. */
export function compassTap(map: maplibregl.Map, reset: () => void, { reduced, onMove }: Motion) {
  if (facesNorth(map.getBearing())) return reset()
  onMove()
  if (reduced) map.jumpTo({ bearing: 0 })
  else map.easeTo({ bearing: 0, duration: MOVE_MS })
}
