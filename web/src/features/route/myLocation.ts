// Where the student is, for a walking route's start (#161), on a phone or a
// computer: asked for only when they tap Use my location, through the
// browser's own permission prompt. The position stays in the browser: it is
// used to find the route and is never sent or saved.
import type { LngLat } from '../../shared/types'

export type Located = { point: LngLat; accuracy: number }

/** Why there is no position: not allowed, not found, too slow, too rough, or a browser that cannot tell. */
export type LocateFailure = 'denied' | 'unavailable' | 'timeout' | 'rough' | 'unsupported'

/**
 * A position less sure than this, in metres, is no use as a start: the student
 * taps the map instead. Computers place themselves by Wi-Fi, often to within
 * tens of metres, so a rougher position is still used, with its circle on the map.
 */
export const ROUGH = 1000
/** Beyond this, in metres, the panel says the start may be off. */
export const UNSURE = 50

/** The phone's position, or the reason there is none. */
export function locate(geolocation: Geolocation | undefined = globalThis.navigator?.geolocation): Promise<Located> {
  return new Promise((resolve, reject: (reason: LocateFailure) => void) => {
    if (!geolocation) return reject('unsupported')
    geolocation.getCurrentPosition(
      ({ coords }) => {
        if (coords.accuracy > ROUGH) reject('rough')
        else resolve({ point: [coords.longitude, coords.latitude], accuracy: coords.accuracy })
      },
      (error) => reject(error.code === error.PERMISSION_DENIED ? 'denied' : error.code === error.TIMEOUT ? 'timeout' : 'unavailable'),
      { enableHighAccuracy: true, timeout: 15_000, maximumAge: 30_000 },
    )
  })
}

export const LOCATE_MESSAGES: Record<LocateFailure, string> = {
  denied: 'Location is not allowed for this site. Tap the map where you are instead, or allow location in your browser’s settings.',
  unavailable: 'Your location could not be found. Tap the map where you are instead.',
  timeout: 'Finding your location took too long. Try again, or tap the map where you are.',
  rough: 'Your location is not exact enough to start from. Tap the map where you are instead.',
  unsupported: 'This browser cannot share your location. Tap the map where you are instead.',
}

/**
 * Keeps sending the student's position as they move, each fix as it comes:
 * the circle tightens as the phone's GPS settles, and the dot follows a walk.
 * Rough fixes are skipped. Returns a function that stops it.
 */
export function followLocation(onFix: (located: Located) => void, geolocation: Geolocation | undefined = globalThis.navigator?.geolocation): () => void {
  if (!geolocation) return () => {}
  const id = geolocation.watchPosition(
    ({ coords }) => { if (coords.accuracy <= ROUGH) onFix({ point: [coords.longitude, coords.latitude], accuracy: coords.accuracy }) },
    // A lost fix leaves the dot where it was; the next fix moves it again.
    () => {},
    { enableHighAccuracy: true, maximumAge: 0 },
  )
  return () => geolocation.clearWatch(id)
}

/** The compass events phones send, with Safari's own heading. */
type CompassEvent = DeviceOrientationEvent & { webkitCompassHeading?: number }
type CompassPermission = { requestPermission?: () => Promise<'granted' | 'denied'> }

/**
 * Asks for the phone's compass where the browser wants a tap to allow it
 * (Safari on iPhone). Call it straight from the tap. True where the compass
 * may be read; computers have none, and send nothing.
 */
export async function askForCompass(): Promise<boolean> {
  if (typeof DeviceOrientationEvent === 'undefined') return false
  const { requestPermission } = DeviceOrientationEvent as unknown as CompassPermission
  if (!requestPermission) return true
  return (await requestPermission().catch(() => 'denied')) === 'granted'
}

/**
 * Keeps sending which way the phone faces, in degrees clockwise from north.
 * Returns a function that stops it.
 */
export function followHeading(onHeading: (degrees: number) => void, target: Window = window): () => void {
  const screenTurn = () => target.screen?.orientation?.angle ?? 0
  // Safari gives the compass heading; other browsers give an absolute alpha, counterclockwise from north.
  const onSafari = (event: Event) => {
    const { webkitCompassHeading } = event as CompassEvent
    if (webkitCompassHeading !== undefined && webkitCompassHeading !== null) onHeading((webkitCompassHeading + screenTurn()) % 360)
  }
  const onAbsolute = (event: Event) => {
    const { alpha, absolute } = event as DeviceOrientationEvent
    if (alpha !== null && absolute) onHeading((360 - alpha + screenTurn()) % 360)
  }
  target.addEventListener('deviceorientation', onSafari)
  target.addEventListener('deviceorientationabsolute', onAbsolute)
  return () => {
    target.removeEventListener('deviceorientation', onSafari)
    target.removeEventListener('deviceorientationabsolute', onAbsolute)
  }
}
