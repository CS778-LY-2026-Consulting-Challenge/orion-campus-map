// What the 3D view's tilt buttons and compass do (#275), apart from how they look (CameraButtons.tsx).
import type maplibregl from 'maplibre-gl'
import { MAX_PITCH } from './buildingInteractions'

/** Degrees one press of a tilt button turns the view. */
const TILT_STEP = 15
const MOVE_MS = 300

/** Tilt the view up or down one step, within 0° and MAX_PITCH. */
export function tiltBy(map: maplibregl.Map, step: 'up' | 'down', reduced: boolean) {
  const pitch = Math.min(MAX_PITCH, Math.max(0, map.getPitch() + (step === 'up' ? TILT_STEP : -TILT_STEP)))
  if (reduced) map.jumpTo({ pitch })
  else map.easeTo({ pitch, duration: MOVE_MS })
}

/** Within this many degrees of north, the view already faces north. */
const NORTH_DEG = 1

/** Turn the view to face north, keeping its tilt, zoom and place; if it already faces north, reset the view. */
export function compassTap(map: maplibregl.Map, reduced: boolean, reset: () => void) {
  if (Math.abs(map.getBearing()) < NORTH_DEG) return reset()
  if (reduced) map.jumpTo({ bearing: 0 })
  else map.easeTo({ bearing: 0, duration: MOVE_MS })
}
