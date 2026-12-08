// Plants and stones on the island, as instanced parts: trees with branching
// trunks and layered canopies, grass blades, flower beds, rocks and fallen
// petals. Pure functions of a seeded random source, so each island grows the
// same way on every visit.
import type { XY } from '../frame'
import type { Part } from './furniture'
import { TREE_TONES, type TreeKind } from './styles'
import type { Shedder } from './trees'

type Random = () => number
const pick = <T>(rnd: Random, list: readonly T[]) => list[Math.floor(rnd() * list.length)]

export type Tree = { parts: Part[] }

/** Mix two #RRGGBB colours, `t` of the way from `a` to `b`. */
export function mixHex(a: string, b: string, t: number) {
  const ch = (h: string, i: number) => parseInt(h.slice(i, i + 2), 16)
  return `#${[1, 3, 5].map((i) => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * t).toString(16).padStart(2, '0')).join('')}`
}

/** A normally distributed number, mostly between -2 and 2. */
const gauss = (rnd: Random) => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd())

/**
 * A tree: a tapered trunk with two or three branches, and a canopy of many
 * small leafy balls, light on top, mid-toned round the middle and dark
 * underneath, so it reads as a rounded crown with depth rather than one blob.
 * Flowering trees carry small blossoms on the outside of the crown. A soft
 * shadow lies on the grass beneath.
 */
export function tree(rnd: Random, x: number, y: number, kind: TreeKind, scale = 1): Tree {
  const parts: Part[] = []
  const h = (8.5 + rnd() * 3.5) * scale
  const bark = '#5E4232'
  parts.push({ shape: 'cyl', x, y, z: h * 0.18, sx: 0.95 * scale, sy: 0.95 * scale, sz: h * 0.36, rot: 0, colour: bark })
  parts.push({ shape: 'cyl', x, y, z: h * 0.45, sx: 0.65 * scale, sy: 0.65 * scale, sz: h * 0.3, rot: 0, colour: '#6B4C39' })
  const branches = 2 + Math.floor(rnd() * 2)
  for (let b = 0; b < branches; b++) {
    const a = rnd() * Math.PI * 2
    const len = h * 0.3
    const lean = 0.6 + rnd() * 0.35
    // A branch leans out from the trunk; its centre sits halfway along it.
    parts.push({
      shape: 'cyl', x: x + Math.cos(a) * Math.sin(lean) * len * 0.5, y: y + Math.sin(a) * Math.sin(lean) * len * 0.5,
      z: h * 0.5 + Math.cos(lean) * len * 0.5, sx: 0.4 * scale, sy: 0.4 * scale, sz: len, rot: a + Math.PI / 2, tilt: lean, colour: bark,
    })
  }
  const tones = TREE_TONES[kind]
  const light = tones.leaves.slice(0, 2)
  const mid = tones.leaves.slice(0, -1)
  const dark = tones.leaves[tones.leaves.length - 1]
  // Some green trees grow tall and narrow, like a poplar, for a varied skyline.
  const tall = kind === 'green' && rnd() < 0.4
  const crown = h * (tall ? 0.85 : 0.72)
  const spread = (tall ? 2.5 : 3.6) * scale
  const stretch = tall ? 1.7 : 0.72
  const puffs = 28 + Math.floor(rnd() * 10)
  const balls: { x: number; y: number; z: number; r: number; up: number }[] = []
  for (let k = 0; k < puffs; k++) {
    // Points in a squashed ball, more of them near the surface.
    const u = rnd() * Math.PI * 2
    const v = Math.acos(2 * rnd() - 1)
    const d = 0.55 + 0.45 * Math.sqrt(rnd())
    const px = Math.sin(v) * Math.cos(u) * d
    const py = Math.sin(v) * Math.sin(u) * d
    const pz = Math.cos(v) * d
    const r = (1.1 + rnd() * 0.9) * scale
    const shade = pz < -0.2 ? dark : pick(rnd, pz > 0.3 ? light : mid)
    const ball = { x: x + px * spread, y: y + py * spread, z: crown + pz * spread * stretch, r, up: pz }
    balls.push(ball)
    parts.push({ shape: 'leaf', x: ball.x, y: ball.y, z: ball.z, sx: r * 2, sy: r * 2, sz: r * 1.7, rot: rnd() * 6, colour: shade })
  }
  if (tones.blossom) {
    for (let k = 0; k < 18; k++) {
      const u = rnd() * Math.PI * 2
      const v = Math.acos(rnd() * 1.6 - 0.6)
      const r = 0.45 * scale
      parts.push({
        shape: 'leaf', x: x + Math.sin(v) * Math.cos(u) * spread * 1.02, y: y + Math.sin(v) * Math.sin(u) * spread * 1.02,
        z: crown + Math.cos(v) * spread * 0.74, sx: r * 2, sy: r * 2, sz: r * 1.6, rot: rnd() * 6, colour: pick(rnd, tones.blossom),
      })
    }
  }
  if (tones.blooms) {
    // Blossoms on the outer, upper face of the balls, facing out: paler where they face the sky.
    const outer = balls.filter((b) => b.up > -0.25)
    for (let k = 0; k < 170 && outer.length; k++) {
      const b = pick(rnd, outer)
      const ox = (b.x - x) / spread
      const oy = (b.y - y) / spread
      let dx = gauss(rnd) * 0.6 + ox * 0.9
      let dy = gauss(rnd) * 0.6 + oy * 0.9
      let dz = gauss(rnd) * 0.6 + 0.55
      const len = Math.hypot(dx, dy, dz) || 1
      dx /= len
      dy /= len
      dz /= len
      const size = (0.34 + rnd() * 0.22) * scale
      const colour = dz > 0.55 ? tones.blooms[0] : pick(rnd, tones.blooms)
      parts.push({
        shape: 'bloom', x: b.x + dx * b.r * 0.98, y: b.y + dy * b.r * 0.98, z: b.z + dz * b.r * 0.85, sx: size, sy: size, sz: size,
        rot: Math.atan2(dy, dx) + Math.PI / 2, tilt: Math.acos(Math.max(-1, Math.min(1, dz))), colour,
      })
    }
  }
  // A soft shadow on the grass under the crown.
  parts.push({ shape: 'blob', x, y, z: 0.03, sx: spread * 1.9, sy: spread * 1.9, sz: 1, rot: 0, colour: '#FFFFFF' })
  return { parts }
}

/** A fallen flower or petal at x, y: fresh, pale or faded, a trumpet lying on its side. */
export function fallen(rnd: Random, shed: Shedder, x: number, y: number, z: number): Part {
  const trumpet = shed.shape === 'trumpet'
  const s = trumpet ? 0.3 + rnd() * 0.12 : 0.26 + rnd() * 0.16
  const t = rnd()
  const colour = t < 0.35 ? mixHex(shed.colour, '#FFFFFF', 0.3 + rnd() * 0.35) : t < 0.5 ? mixHex(shed.colour, '#B9A79B', 0.45) : shed.colour
  return {
    shape: shed.shape, x, y, z: z + (trumpet ? s * 0.25 : 0.03), sx: s, sy: s, sz: trumpet ? s * 0.8 : s,
    rot: rnd() * 6, tilt: trumpet ? Math.PI / 2 + (rnd() - 0.5) * 0.35 : (rnd() - 0.5) * 0.3, colour,
  }
}

/**
 * Flowers already lying under a tree that sheds them: thick near the trunk and
 * thinning out, as real fallen blossom lies. `ground` gives the height of the
 * surface at a point.
 */
export function fallenUnder(rnd: Random, shed: Shedder, ground: (x: number, y: number) => number, count: number): Part[] {
  return Array.from({ length: count }, () => {
    const spreadOut = rnd() < 0.3 ? 0.45 : 0.8
    const x = shed.x + gauss(rnd) * shed.r * spreadOut
    const y = shed.y + gauss(rnd) * shed.r * spreadOut
    return fallen(rnd, shed, x, y, ground(x, y))
  })
}

const GRASS = ['#6E9F57', '#7EAE63', '#5F9150', '#8BBA6B', '#76A35C']

/** Grass blades scattered over open ground, leaning a little this way and that. */
export function grass(rnd: Random, count: number, spot: () => XY | null): Part[] {
  const parts: Part[] = []
  for (let k = 0; k < count; k++) {
    const p = spot()
    if (!p) continue
    // Blades grow in small clumps of three to five.
    const blades = 3 + Math.floor(rnd() * 3)
    for (let b = 0; b < blades; b++) {
      const h = 0.45 + rnd() * 0.5
      parts.push({
        shape: 'blade', x: p[0] + (rnd() - 0.5) * 0.35, y: p[1] + (rnd() - 0.5) * 0.35, z: h / 2, sx: 0.16, sy: 0.08, sz: h,
        rot: rnd() * 6, tilt: (rnd() - 0.5) * 0.7, colour: pick(rnd, GRASS),
      })
    }
  }
  return parts
}

/** A flower: a stem, two leaves and a head in one of the bed's colours. */
function flower(rnd: Random, x: number, y: number, colours: string[], parts: Part[]) {
  const h = 0.55 + rnd() * 0.35
  parts.push({ shape: 'blade', x, y, z: h / 2, sx: 0.07, sy: 0.07, sz: h, rot: 0, colour: '#4F8A45' })
  parts.push({ shape: 'blade', x: x + 0.08, y, z: 0.15, sx: 0.12, sy: 0.05, sz: 0.3, rot: rnd() * 6, tilt: 0.6, colour: '#5C9A4F' })
  const r = 0.14 + rnd() * 0.07
  parts.push({ shape: 'leaf', x, y, z: h + r * 0.4, sx: r * 2.4, sy: r * 2.4, sz: r * 1.4, rot: rnd() * 6, colour: pick(rnd, colours) })
}

/** Wild flowers dotted through the grass. */
export function wildFlowers(rnd: Random, count: number, colours: string[], spot: () => XY | null): Part[] {
  const parts: Part[] = []
  for (let k = 0; k < count; k++) {
    const p = spot()
    if (p) flower(rnd, p[0], p[1], colours, parts)
  }
  return parts
}

/** A low shrub of a few leafy clumps, sometimes dotted with flowers. */
export function shrub(rnd: Random, x: number, y: number, flowers: string[] | null): Part[] {
  const parts: Part[] = []
  const clumps = 3 + Math.floor(rnd() * 4)
  const green = pick(rnd, ['#5E9150', '#6C9F59', '#577F48', '#7AA862'])
  for (let k = 0; k < clumps; k++) {
    const r = 0.45 + rnd() * 0.45
    const a = rnd() * Math.PI * 2
    const d = rnd() * 0.9
    const px = x + Math.cos(a) * d
    const py = y + Math.sin(a) * d
    parts.push({ shape: 'leaf', x: px, y: py, z: r * 0.7, sx: r * 2.2, sy: r * 2.2, sz: r * 1.6, rot: rnd() * 6, colour: green })
    if (flowers) {
      for (let f = 0; f < 4; f++) {
        const fa = rnd() * Math.PI * 2
        parts.push({ shape: 'leaf', x: px + Math.cos(fa) * r * 0.8, y: py + Math.sin(fa) * r * 0.8, z: r * 1.05 + rnd() * 0.3, sx: 0.28, sy: 0.28, sz: 0.2, rot: 0, colour: pick(rnd, flowers) })
      }
    }
  }
  return parts
}

/** Rough stones of a few sizes. */
export function rocks(rnd: Random, count: number, spot: () => XY | null): Part[] {
  const parts: Part[] = []
  for (let k = 0; k < count; k++) {
    const p = spot()
    if (!p) continue
    const s = 0.35 + rnd() * 0.75
    parts.push({ shape: 'rock', x: p[0], y: p[1], z: s * 0.25, sx: s * 1.3, sy: s, sz: s * 0.7, rot: rnd() * 6, tilt: (rnd() - 0.5) * 0.4, colour: pick(rnd, ['#9C978F', '#8A857D', '#B3ADA3']) })
  }
  return parts
}
