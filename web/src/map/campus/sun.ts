import type { LngLat } from '../../shared/types'

const RADIANS = Math.PI / 180
/** The Julian date of 1 January 2000, 12:00 UTC. */
const J2000 = 2451545
const DAY = 86_400_000
/** Unix time 0 as a Julian date. */
const UNIX_EPOCH = 2440587.5

/**
 * Where the sun is straight overhead at a moment: [longitude, latitude] in degrees.
 * The low-precision solar formulas of the Astronomical Almanac, good to about a hundredth
 * of a degree: far finer than the soft line between day and night on the globe.
 */
export function subsolarPoint(at: Date): LngLat {
  const n = at.getTime() / DAY + UNIX_EPOCH - J2000
  const meanLongitude = 280.46 + 0.9856474 * n
  const meanAnomaly = (357.528 + 0.9856003 * n) * RADIANS
  const eclipticLongitude = (meanLongitude + 1.915 * Math.sin(meanAnomaly) + 0.02 * Math.sin(2 * meanAnomaly)) * RADIANS
  const obliquity = (23.439 - 0.0000004 * n) * RADIANS
  const declination = Math.asin(Math.sin(obliquity) * Math.sin(eclipticLongitude))
  const rightAscension = Math.atan2(Math.cos(obliquity) * Math.sin(eclipticLongitude), Math.cos(eclipticLongitude))
  const siderealTime = 280.46061837 + 360.98564736629 * n
  return [wrap(rightAscension / RADIANS - siderealTime), declination / RADIANS]
}

/**
 * A point on MapLibre's globe as a unit vector: x towards 90°E, y towards the North Pole,
 * z towards 0°, 0°. The day and night shaders use the same axes.
 */
export function onGlobe([lng, lat]: LngLat): [number, number, number] {
  const across = Math.cos(lat * RADIANS)
  return [Math.sin(lng * RADIANS) * across, Math.sin(lat * RADIANS), Math.cos(lng * RADIANS) * across]
}

function wrap(lng: number) {
  return ((((lng + 180) % 360) + 360) % 360) - 180
}
