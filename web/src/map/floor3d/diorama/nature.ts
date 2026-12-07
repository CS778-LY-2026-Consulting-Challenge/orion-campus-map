// Plants and stones on the island, as instanced parts: trees with branching
// trunks and layered canopies, grass blades, flower beds, rocks and fallen
// petals. Pure functions of a seeded random source, so each island grows the
// same way on every visit.
import type { XY } from '../frame'
import type { Part } from './furniture'
import { SHEDS, TREE_TONES, type TreeKind } from './styles'

type Random = () => number
const pick = <T>(rnd: Random, list: readonly T[]) => list[Math.floor(rnd() * list.length)]

/** Where a tree drops its petals or leaves from, for the falling-petal effect. */
export type Shedder = { x: number; y: number; z: number; r: number; colour: string }

export type Tree = { parts: Part[]; shed: Shedder | null }

/**
 * A tree: a tapered trunk with two or three branches, and a canopy of many
 * small leafy balls, darker underneath and lighter on top, so it reads as a
 * rounded crown with depth rather than one blob.
 */
export function tree(rnd: Random, x: number, y: number, kind: TreeKind, scale = 1): Tree {
  const parts: Part[] = []
  const h = (8.5 + rnd() * 3.5) * scale
  const bark = '#6B4A36'
  parts.push({ shape: 'cyl', x, y, z: h * 0.18, sx: 0.95 * scale, sy: 0.95 * scale, sz: h * 0.36, rot: 0, colour: bark })
  parts.push({ shape: 'cyl', x, y, z: h * 0.45, sx: 0.65 * scale, sy: 0.65 * scale, sz: h * 0.3, rot: 0, colour: '#74513B' })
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
  // Some green trees grow tall and narrow, like a poplar, for a varied skyline.
  const tall = kind === 'green' && rnd() < 0.4
  const crown = h * (tall ? 0.85 : 0.72)
  const spread = (tall ? 2.5 : 3.6) * scale
  const stretch = tall ? 1.7 : 0.72
  const puffs = 28 + Math.floor(rnd() * 10)
  for (let k = 0; k < puffs; k++) {
    // Points in a squashed ball, more of them near the surface.
    const u = rnd() * Math.PI * 2
    const v = Math.acos(2 * rnd() - 1)
    const d = 0.55 + 0.45 * Math.sqrt(rnd())
    const px = Math.sin(v) * Math.cos(u) * d
    const py = Math.sin(v) * Math.sin(u) * d
    const pz = Math.cos(v) * d
    const r = (1.1 + rnd() * 0.9) * scale
    // Darker below, lighter above: the lowest third uses the darker half of the tones.
    const shade = pz < -0.2 ? tones.leaves[tones.leaves.length - 1] : pick(rnd, tones.leaves.slice(0, -1))
    parts.push({ shape: 'leaf', x: x + px * spread, y: y + py * spread, z: crown + pz * spread * stretch, sx: r * 2, sy: r * 2, sz: r * 1.7, rot: rnd() * 6, colour: shade })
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
  const colour = SHEDS[kind]
  return { parts, shed: colour ? { x, y, z: crown, r: spread, colour } : null }
}

/** Petals already lying on the grass under a tree that sheds them. */
export function fallenPetals(rnd: Random, shed: Shedder, count = 38): Part[] {
  return Array.from({ length: count }, () => {
    const a = rnd() * Math.PI * 2
    const d = Math.sqrt(rnd()) * shed.r * 1.3
    const s = 0.22 + rnd() * 0.16
    return { shape: 'disc', x: shed.x + Math.cos(a) * d, y: shed.y + Math.sin(a) * d, z: 0.03, sx: s, sy: s * 0.7, sz: 1, rot: rnd() * 6, colour: shed.colour }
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

/** A raised bed of flowers inside a rectangle, with a dark soil top and a timber edge. */
export function flowerBed(rnd: Random, x0: number, y0: number, x1: number, y1: number, colours: string[]): Part[] {
  const parts: Part[] = []
  const cx = (x0 + x1) / 2
  const cy = (y0 + y1) / 2
  const w = x1 - x0
  const d = y1 - y0
  parts.push({ shape: 'box', x: cx, y: cy, z: 0.18, sx: w, sy: d, sz: 0.36, rot: 0, colour: '#7A5A43' })
  parts.push({ shape: 'box', x: cx, y: cy, z: 0.37, sx: w - 0.24, sy: d - 0.24, sz: 0.04, rot: 0, colour: '#5A4334' })
  const n = Math.round((w * d) / 0.12)
  for (let k = 0; k < n; k++) {
    const fx = x0 + 0.2 + rnd() * (w - 0.4)
    const fy = y0 + 0.2 + rnd() * (d - 0.4)
    const before = parts.length
    flower(rnd, fx, fy, colours, parts)
    for (let i = before; i < parts.length; i++) parts[i].z += 0.38
  }
  return parts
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
