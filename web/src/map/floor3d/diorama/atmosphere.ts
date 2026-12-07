// The diorama's time of day and weather: how far each effect has come in, and
// the sky, light and ground colours that follow. Pure numbers, so a change of
// time or weather eases in over a few seconds instead of jumping.

export type TimeOfDay = 'day' | 'night'
export type Weather = 'clear' | 'cloudy' | 'rain' | 'snow'

/**
 * How far each effect has come in, from 0 to 1. `cover` is the snow lying on
 * the island, which builds up and melts more slowly than snow falls.
 */
export type Atmosphere = { night: number; cloud: number; rain: number; snow: number; cover: number }

export function atmosphereGoal(time: TimeOfDay, weather: Weather): Atmosphere {
  return {
    night: time === 'night' ? 1 : 0,
    cloud: weather === 'clear' ? 0 : weather === 'snow' ? 0.6 : 1,
    rain: weather === 'rain' ? 1 : 0,
    snow: weather === 'snow' ? 1 : 0,
    cover: weather === 'snow' ? 1 : 0,
  }
}

/** About how many seconds each effect takes to come in. */
const SECONDS: Atmosphere = { night: 3, cloud: 2, rain: 1.5, snow: 1.5, cover: 5 }
const KEYS = Object.keys(SECONDS) as (keyof Atmosphere)[]

/** One frame closer to the goal; an effect within 0.001 of it snaps there, so the easing ends. */
export function stepAtmosphere(now: Atmosphere, goal: Atmosphere, dt: number): Atmosphere {
  const next = { ...now }
  for (const key of KEYS) {
    const v = now[key] + (goal[key] - now[key]) * (1 - Math.exp((-3 * dt) / SECONDS[key]))
    next[key] = Math.abs(goal[key] - v) < 0.001 ? goal[key] : v
  }
  return next
}

export const settled = (a: Atmosphere, b: Atmosphere) => KEYS.every((k) => a[k] === b[k])

export type RGB = [r: number, g: number, b: number]

const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as RGB
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

const SKY = {
  day: { clear: hex('#D9E3EB'), cloud: hex('#CFCAC3'), rain: hex('#B9BFC5'), snow: hex('#E1E6EB') },
  night: { clear: hex('#1B2337'), cloud: hex('#1F2432'), rain: hex('#191E28'), snow: hex('#232B3B') },
}
const WHITE = hex('#FFFFFF')
const SNOW = hex('#F2F5F8')

/** Everything the diorama draws differently with time and weather. Colours are sRGB, from 0 to 1. */
export type Look = {
  sky: RGB
  /** The sun by day and the moon by night. */
  sunColour: RGB
  sun: number
  hemiSky: RGB
  hemiGround: RGB
  hemi: number
  /** Lit windows and lamps, from 0 (off) to 1. */
  glow: number
  grass: RGB
  paving: RGB
  roof: RGB
  /** How white the leaves and the top of the island are with snow, from 0 to 1. */
  frost: number
  /** Wet surfaces are shinier, from 0 to 1. */
  wet: number
  cloudColour: RGB
}

export function lookOf(a: Atmosphere): Look {
  const skyOf = (s: typeof SKY.day) => mix(mix(mix(s.clear, s.cloud, a.cloud), s.rain, a.rain), s.snow, a.snow * 0.7)
  const day = 1 - a.night
  return {
    sky: mix(skyOf(SKY.day), skyOf(SKY.night), a.night),
    sunColour: mix(hex('#FFF0D8'), hex('#A9BDFF'), a.night),
    sun: lerp(2.4 * (1 - 0.6 * a.cloud), 0.22 * (1 - 0.5 * a.cloud), a.night),
    hemiSky: mix(WHITE, hex('#5B6C98'), a.night),
    hemiGround: mix(mix(hex('#B8C4A8'), hex('#E8EDF2'), a.cover), hex('#2B303C'), a.night),
    hemi: lerp(0.62 + 0.3 * a.cloud, 0.11, a.night),
    glow: Math.min(1, a.night ** 1.5 + 0.12 * a.cloud * day),
    grass: mix(mix(hex('#8CAA66'), hex('#728F57'), a.rain), SNOW, a.cover),
    paving: mix(mix(hex('#E2D9CA'), hex('#BDB6AA'), a.rain * 0.8), SNOW, a.cover * 0.9),
    roof: mix(hex('#DCD8D1'), SNOW, a.cover),
    frost: a.cover,
    wet: a.rain,
    cloudColour: mix(mix(WHITE, hex('#A7ADB4'), a.cloud * 0.55), hex('#3D4659'), a.night),
  }
}
