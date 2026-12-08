// The diorama's time of day and weather: how far each effect has come in, and
// the sky, light and ground colours that follow. Pure numbers, so a change of
// time or weather eases in over a few seconds instead of jumping.

export type TimeOfDay = 'day' | 'dusk' | 'night'
export type Weather = 'clear' | 'rain' | 'snow'

/**
 * How far each effect has come in, from 0 to 1. `cover` is the snow lying on
 * the island, which builds up and melts more slowly than snow falls.
 */
export type Atmosphere = { dusk: number; night: number; cloud: number; rain: number; snow: number; cover: number }

export function atmosphereGoal(time: TimeOfDay, weather: Weather): Atmosphere {
  return {
    dusk: time === 'dusk' ? 1 : 0,
    night: time === 'night' ? 1 : 0,
    cloud: weather === 'clear' ? 0 : weather === 'snow' ? 0.6 : 1,
    rain: weather === 'rain' ? 1 : 0,
    snow: weather === 'snow' ? 1 : 0,
    cover: weather === 'snow' ? 1 : 0,
  }
}

/** About how many seconds each effect takes to come in. */
const SECONDS: Atmosphere = { dusk: 2.4, night: 2.4, cloud: 2, rain: 1.5, snow: 1.5, cover: 5 }
const KEYS = Object.keys(SECONDS) as (keyof Atmosphere)[]

export const still = (): Atmosphere => ({ dusk: 0, night: 0, cloud: 0, rain: 0, snow: 0, cover: 0 })

/**
 * One frame closer to the goal. Each effect moves on a critically damped
 * spring: it starts gently, settles without overshooting, and keeps its speed
 * when the goal changes halfway, so a quick change of mind never jerks. An
 * effect that has all but arrived snaps there, so the easing ends.
 * Returns the new values and their speeds.
 */
export function stepAtmosphere(now: Atmosphere, speed: Atmosphere, goal: Atmosphere, dt: number): [Atmosphere, Atmosphere] {
  const next = { ...now }
  const nextSpeed = { ...speed }
  for (const key of KEYS) {
    // A rate that brings the spring 95% of the way in about SECONDS[key].
    const w = 4.7 / SECONDS[key]
    const d = now[key] - goal[key]
    const e = Math.exp(-w * dt)
    const k = speed[key] + w * d
    const x = goal[key] + (d + k * dt) * e
    const v = (speed[key] - w * k * dt) * e
    const done = Math.abs(goal[key] - x) < 0.001 && Math.abs(v) < 0.01
    next[key] = done ? goal[key] : x
    nextSpeed[key] = done ? 0 : v
  }
  return [next, nextSpeed]
}

export const settled = (a: Atmosphere, b: Atmosphere) => KEYS.every((k) => a[k] === b[k])

export type RGB = [r: number, g: number, b: number]
/** A direction in the island's plan: x east, y north, z up. */
export type Direction = [x: number, y: number, z: number]

const hex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as RGB
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/**
 * Day, dusk and night each have their own value; in between, each counts by
 * how far it has come in. Weighted this way, going from dusk to night never
 * passes back through day.
 */
function byTime<T extends number | number[]>(a: Atmosphere, day: T, dusk: T, night: T): T {
  const wDay = Math.max(0, 1 - a.dusk - a.night)
  const total = wDay + a.dusk + a.night || 1
  const at = (d: number, k: number, n: number) => (d * wDay + k * a.dusk + n * a.night) / total
  if (typeof day === 'number') return at(day, dusk as number, night as number) as T
  return (day as number[]).map((d, i) => at(d, (dusk as number[])[i], (night as number[])[i])) as T
}

/**
 * The sky behind the island: a gradient from the top of the screen to the
 * bottom, and a soft glow behind the island, like a lamp over a model on a
 * table. By day it is pale with a hint of lilac, at dusk lilac and rose, at
 * night deep indigo; clouds and rain grey it, snow pales it.
 */
const SKY = {
  day: { top: hex('#C9D8E8'), mid: hex('#E2E2EE'), bottom: hex('#F4F0E9'), glow: hex('#FFFDF8') },
  dusk: { top: hex('#9EA2D4'), mid: hex('#D6C3DE'), bottom: hex('#F0DCD6'), glow: hex('#FBE9E1') },
  night: { top: hex('#121833'), mid: hex('#262650'), bottom: hex('#41385E'), glow: hex('#5A4E86') },
}
const OVERCAST = {
  day: { top: hex('#BCC2C9'), mid: hex('#CFD2D6'), bottom: hex('#DEDDDA'), glow: hex('#ECEBE8') },
  dusk: { top: hex('#8E8FA8'), mid: hex('#B5ADB9'), bottom: hex('#CDBFBD'), glow: hex('#DED2CF') },
  night: { top: hex('#151A2A'), mid: hex('#1F2333'), bottom: hex('#2D2E40'), glow: hex('#3A3A52') },
}
const WHITE = hex('#FFFFFF')
const SNOW = hex('#F2F5F8')

/** Everything the diorama draws differently with time and weather. Colours are sRGB, from 0 to 1. */
export type Look = {
  /** The sky from the top of the screen to the bottom, and the glow behind the island. */
  skyTop: RGB
  skyMid: RGB
  skyBottom: RGB
  glowColour: RGB
  glowAmount: number
  /** The sun by day and dusk, and the moon by night. */
  sunColour: RGB
  sun: number
  /** Where the sun shines from: high by day, low in the west at dusk, so shadows grow long. */
  sunFrom: Direction
  /** Light from the sky and the ground. A cool sky tints the shadows blue-lilac, as in a painting. */
  hemiSky: RGB
  hemiGround: RGB
  hemi: number
  exposure: number
  /** Lamps, from 0 (off) to 1. */
  glow: number
  /** Lit windows, from 0 to 1: a few floors light up at dusk, almost all of them at night. */
  windows: number
  grass: RGB
  paving: RGB
  roof: RGB
  /** How white the leaves and the top of the island are with snow, from 0 to 1. */
  frost: number
  /** Wet surfaces are shinier, from 0 to 1. */
  wet: number
  cloudColour: RGB
  /** How strongly the wind blows the trees and grass, 1 on a calm day. */
  wind: number
}

export function lookOf(a: Atmosphere): Look {
  const day = 1 - a.night
  const sky = (key: keyof typeof SKY.day): RGB => {
    const clear = byTime(a, SKY.day[key], SKY.dusk[key], SKY.night[key])
    const grey = byTime(a, OVERCAST.day[key], OVERCAST.dusk[key], OVERCAST.night[key])
    const wet = mix(mix(clear, grey, a.cloud), mix(grey, hex('#9FA6AE'), 0.25 * day), a.rain * 0.5)
    return mix(wet, mix(SNOW, grey, a.night), a.snow * 0.45 * day)
  }
  const glow = byTime(a, 0, 0.7, 1)
  return {
    skyTop: sky('top'),
    skyMid: sky('mid'),
    skyBottom: sky('bottom'),
    glowColour: sky('glow'),
    glowAmount: byTime(a, 0.85, 0.8, 0.55) * (1 - 0.35 * a.cloud),
    sunColour: byTime(a, hex('#FFF2DE'), hex('#FFC9A0'), hex('#A9BDFF')),
    sun: byTime(a, 2.5, 1.65, 0.24) * (1 - 0.6 * a.cloud),
    sunFrom: byTime<Direction>(a, [-0.52, 0.42, 0.74], [-0.86, 0.3, 0.33], [0.42, 0.5, 0.75]),
    hemiSky: byTime(a, hex('#E4E8F7'), hex('#A7A8DD'), hex('#5D64B8')),
    hemiGround: mix(mix(byTime(a, hex('#D9CDB8'), hex('#BBA6BB'), hex('#2B2A44')), hex('#E8EDF2'), a.cover * day), hex('#C9CED4'), a.rain * 0.4 * day),
    hemi: byTime(a, 0.75, 0.78, 0.16) + 0.25 * a.cloud * day,
    exposure: byTime(a, 1, 0.98, 1.06),
    glow: Math.min(1, glow + 0.12 * a.cloud * day),
    windows: Math.min(1, byTime(a, 0, 0.55, 1) + 0.12 * a.cloud * day),
    grass: mix(mix(hex('#9AB078'), hex('#7A9160'), a.rain), SNOW, a.cover),
    paving: mix(mix(hex('#E4DBCC'), hex('#BDB6AA'), a.rain * 0.8), SNOW, a.cover * 0.9),
    roof: mix(hex('#DCD8D1'), SNOW, a.cover),
    frost: a.cover,
    wet: a.rain,
    cloudColour: mix(mix(byTime(a, WHITE, hex('#F6E4E4'), WHITE), hex('#A7ADB4'), a.cloud * 0.55), hex('#3D4659'), a.night),
    wind: lerp(1, 1.5, a.rain) * (1 - 0.35 * a.snow),
  }
}
