// The walls of a floor, read from the University's floor-plan picture.
//
// The map data gives each room's outline, but not where its walls stand: a
// room edge can be a wall, a doorway, or an opening into the next space. The
// floor plan draws the real walls as dark grey lines on the same outlines, with
// gaps for doors. So each room edge stands a wall only where the plan draws
// one, and a door-sized gap between walls is a door.
//
// The plan draws a thick wall as two lines with grey between them. The data
// leaves most of these out (the rooms either side stop at its faces) and lists
// some as narrow rooms. So each wall is as thick as the plan's grey across it,
// and a narrow room the plan fills grey stands solid: neither becomes a
// walled-in corridor to nowhere.
import type { XY } from './frame'
import { inPolygon } from './scene'

/** A picture's RGBA pixels, row by row. */
export type Raster = { width: number; height: number; data: ArrayLike<number> }
export type Segment = [XY, XY]
/**
 * A wall along a room edge: `line` on the edge, reaching `across` metres either side of it
 * (to the left of `line`'s direction is positive).
 */
export type Wall = { line: Segment; across: [number, number] }

export type FloorWalls = {
  /** Lengths of room edge the plan draws as wall, as thick as it draws them. */
  walls: Wall[]
  /** Door-sized gaps between walls on a room edge. */
  doors: Segment[]
  /** Rooms that are solid wall: narrow spaces the plan fills grey (each a room's polygons). */
  solid: XY[][][][]
  /** The share of the room edges' length drawn as wall; a low share means the plan does not match the rooms. */
  coverage: number
}

/** Metres between samples along an edge. */
const STEP = 0.05
/** How far either side of an edge a wall line can be drawn, in metres. */
const REACH = 0.24
/** A shorter break between walls is the drawing's soft edge, not a gap. */
const BREAK = 0.25
/** A shorter piece of wall is a mark, not a wall. */
const STUB = 0.3
/** Gaps of this width, in metres, are doors; wider ones are openings. */
const DOOR = [0.6, 2.6] as const
/** A line of only pieces shorter than this, three or more, is dashed: glass or a balustrade. */
const DASH = 0.8
/** Cells for edges already read, so an edge two rooms share is read once. */
const CELL = 0.1
/** How far either side of an edge a thick wall can reach, in metres; grey going on further is a filled area. */
const THICK = 0.8
/** Metres between the places a wall's thickness is measured. */
const GAUGE = 0.25
/** Spaces narrower than this, in metres, that the plan fills grey are solid wall. */
const SOLID_WIDTH = 2
/** The share of a space's inside the plan must fill grey for it to be solid. */
const SOLID_FILL = 0.6

/** The plan's wall lines are dark, even grey; room fills are lighter or coloured. */
function isWall(raster: Raster, [px, py]: XY) {
  const x = Math.round(px)
  const y = Math.round(py)
  if (x < 0 || y < 0 || x >= raster.width || y >= raster.height) return false
  const i = (y * raster.width + x) * 4
  const r = raster.data[i]
  const g = raster.data[i + 1]
  const b = raster.data[i + 2]
  return raster.data[i + 3] > 128 && Math.abs(r - g) < 10 && Math.abs(g - b) < 10 && r < 145
}

/** The plan's grey: wall lines, and the fill of thick walls, ducts and shafts. */
function isGrey(raster: Raster, [px, py]: XY) {
  const x = Math.round(px)
  const y = Math.round(py)
  if (x < 0 || y < 0 || x >= raster.width || y >= raster.height) return false
  const i = (y * raster.width + x) * 4
  const r = raster.data[i]
  return raster.data[i + 3] > 128 && Math.abs(r - raster.data[i + 1]) < 10 && Math.abs(raster.data[i + 1] - raster.data[i + 2]) < 10 && r < 175
}

const ringArea = (ring: XY[]) => Math.abs(ring.slice(1).reduce((sum, b, k) => sum + ring[k][0] * b[1] - b[0] * ring[k][1], 0)) / 2
const ringLength = (ring: XY[]) => ring.slice(1).reduce((sum, b, k) => sum + Math.hypot(b[0] - ring[k][0], b[1] - ring[k][1]), 0)

/** Whether a room is a narrow space the plan fills grey: a thick wall, a duct or a shaft. */
function isSolid(room: XY[][][], raster: Raster, toPixel: (p: XY) => XY) {
  const area = room.reduce((sum, [outer, ...holes]) => sum + ringArea(outer) - holes.reduce((h, ring) => h + ringArea(ring), 0), 0)
  const perimeter = room.reduce((sum, poly) => sum + poly.reduce((r, ring) => r + ringLength(ring), 0), 0)
  if (perimeter === 0 || (2 * area) / perimeter >= SOLID_WIDTH) return false
  const points = room.flat(2)
  const xs = points.map((p) => p[0])
  const ys = points.map((p) => p[1])
  let inside = 0
  let grey = 0
  for (let x = Math.min(...xs) + STEP; x < Math.max(...xs); x += STEP * 2) {
    for (let y = Math.min(...ys) + STEP; y < Math.max(...ys); y += STEP * 2) {
      if (!room.some((poly) => inPolygon([x, y], poly))) continue
      inside++
      if (isGrey(raster, toPixel([x, y]))) grey++
    }
  }
  return inside > 0 && grey / inside >= SOLID_FILL
}

type Run = { from: number; to: number; wall: boolean }

/**
 * Reads one floor's walls and doors from its plan.
 * `rooms` are the floor's room outlines in metres (polygons of rings);
 * `toPixel` places a point in metres on the plan picture;
 * `mayBeSolid` says which rooms can be solid wall: spaces the data marks as
 * not for use, never a lift, stairs or a room people go into.
 */
export function planWalls(rooms: XY[][][][], raster: Raster, toPixel: (p: XY) => XY, mayBeSolid: (room: XY[][][]) => boolean = () => true): FloorWalls {
  const read = new Set<string>()
  const cell = ([x, y]: XY) => `${Math.round(x / CELL)},${Math.round(y / CELL)}`
  const walls: Wall[] = []
  const doors: Segment[] = []
  let sampled = 0
  let walled = 0

  /** Reads one edge, a to b, noting the cells it covers in `cells`. */
  const readEdge = (a: XY, b: XY, cells: string[]) => {
    const length = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (length < STEP) return
    const along: XY = [(b[0] - a[0]) / length, (b[1] - a[1]) / length]
    const across: XY = [-along[1], along[0]]
    const at = (t: number, s = 0): XY => [a[0] + along[0] * t + across[0] * s, a[1] + along[1] * t + across[1] * s]

    // Each sample is wall, gap, or null where another room's edge was already read.
    const samples: (boolean | null)[] = []
    for (let i = 0; i <= Math.floor(length / STEP); i++) {
      const key = cell(at(i * STEP))
      if (read.has(key)) {
        samples.push(null)
        continue
      }
      cells.push(key)
      let wall = false
      for (let s = -REACH; s <= REACH && !wall; s += STEP) wall = isWall(raster, toPixel(at(i * STEP, s)))
      samples.push(wall)
    }

    // Each sample stands for the half step either side of it.
    const span = (run: Run): Segment => [at(Math.max(0, (run.from - 0.5) * STEP)), at(Math.min(length, (run.to + 0.5) * STEP))]

    // How far the plan's grey reaches either side of the edge at `t`: as far as a thick wall's
    // fill goes, or just the line where the grey goes on (a filled area beside a thin wall).
    const reach = (t: number): [number, number] | null => {
      let line: number | null = null
      for (let d = 0; d <= REACH && line === null; d += STEP) line = isWall(raster, toPixel(at(t, d))) ? d : isWall(raster, toPixel(at(t, -d))) ? -d : null
      if (line === null) return null
      const side = (dir: 1 | -1) => {
        let s = line
        while (Math.abs(s + dir * STEP) <= THICK && isGrey(raster, toPixel(at(t, s + dir * STEP)))) s += dir * STEP
        if (!isGrey(raster, toPixel(at(t, s + dir * STEP)))) return s
        s = line
        while (Math.abs(s + dir * STEP) <= REACH && isWall(raster, toPixel(at(t, s + dir * STEP)))) s += dir * STEP
        return s
      }
      return [side(-1), side(1)]
    }
    const median = (values: number[]) => [...values].sort((x, y) => x - y)[Math.floor(values.length / 2)]
    const thickness = (run: Run): [number, number] => {
      const from = run.from * STEP
      const to = run.to * STEP
      const n = Math.max(1, Math.round((to - from) / GAUGE))
      const gauges = Array.from({ length: n }, (_, i) => from + ((i + 0.5) * (to - from)) / n)
      const found = gauges.map(reach).filter((r): r is [number, number] => r !== null)
      return found.length ? [median(found.map((r) => r[0])), median(found.map((r) => r[1]))] : [0, 0]
    }
    const metres = (run: Run) => (run.to - run.from + 1) * STEP
    // Each stretch of the edge between parts other rooms read is read on its own.
    for (const runs of tidy(toRuns(samples))) {
      runs.forEach((run, i) => {
        sampled += metres(run)
        if (run.wall) {
          walled += metres(run)
          walls.push({ line: span(run), across: thickness(run) })
        } else if (metres(run) >= DOOR[0] && metres(run) <= DOOR[1] && (runs[i - 1]?.wall || runs[i + 1]?.wall)) {
          // A door is a door-sized gap with a wall on at least one side.
          doors.push(span(run))
        }
      })
    }
  }

  // Solid rooms stand whole; the rooms round them read the walls they share.
  const solid = rooms.filter((room) => mayBeSolid(room) && isSolid(room, raster, toPixel))
  for (const room of rooms) {
    if (solid.includes(room)) continue
    // A room's own edges meet at its corners; only other rooms' edges count as read.
    const cells: string[] = []
    for (const polygon of room) for (const ring of polygon) for (let k = 1; k < ring.length; k++) readEdge(ring[k - 1], ring[k], cells)
    for (const key of cells) read.add(key)
  }

  return { walls, doors, solid, coverage: sampled > 0 ? walled / sampled : 0 }
}

/**
 * The parts of a wall that run along one of a room's edges. A wall two rooms share is read
 * along one room's edge, which can be longer than the other room's.
 */
export function alongRoom(wall: Wall, room: XY[][][]): Wall[] {
  const [p, q] = wall.line
  const parts: Wall[] = []
  for (const polygon of room) for (const ring of polygon) for (let k = 1; k < ring.length; k++) {
    const a = ring[k - 1]
    const b = ring[k]
    const length = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (length < STEP) continue
    const along: XY = [(b[0] - a[0]) / length, (b[1] - a[1]) / length]
    // How far along the edge, and how far off its line, a point is.
    const place = ([x, y]: XY) => [(x - a[0]) * along[0] + (y - a[1]) * along[1], (x - a[0]) * -along[1] + (y - a[1]) * along[0]]
    const [tp, sp] = place(p)
    const [tq, sq] = place(q)
    if (Math.abs(sp) > CELL || Math.abs(sq) > CELL) continue
    const from = Math.max(0, Math.min(tp, tq))
    const to = Math.min(length, Math.max(tp, tq))
    if (to - from < STEP) continue
    // Drawn the other way round, the wall's sides swap.
    const across: [number, number] = tp <= tq ? wall.across : [-wall.across[1], -wall.across[0]]
    const at = (t: number): XY => [a[0] + along[0] * t, a[1] + along[1] * t]
    parts.push({ line: [at(from), at(to)], across })
  }
  return parts
}

/** A wall's outline: at least `half` metres either side of its line, and `grow` metres more all round. */
export function wallOutline({ line: [a, b], across }: Wall, half: number, grow = 0): XY[] {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
  const along: XY = [(b[0] - a[0]) / length, (b[1] - a[1]) / length]
  const left: XY = [-along[1], along[0]]
  const lo = Math.min(across[0], -half) - grow
  const hi = Math.max(across[1], half) + grow
  const at = (p: XY, t: number, s: number): XY => [p[0] + along[0] * t + left[0] * s, p[1] + along[1] * t + left[1] * s]
  return [at(a, -grow, lo), at(b, grow, lo), at(b, grow, hi), at(a, -grow, hi), at(a, -grow, lo)]
}

/** Consecutive samples of the same kind, leaving out the ones already read. */
function toRuns(samples: (boolean | null)[]): Run[][] {
  const parts: Run[][] = [[]]
  samples.forEach((wall, i) => {
    if (wall === null) {
      if (parts[parts.length - 1].length) parts.push([])
      return
    }
    const runs = parts[parts.length - 1]
    const last = runs[runs.length - 1]
    if (last && last.wall === wall && last.to === i - 1) last.to = i
    else runs.push({ from: i, to: i, wall })
  })
  return parts.filter((p) => p.length)
}

/** Closes soft breaks, drops stray marks, and reads a dashed line as no wall, in each stretch. */
function tidy(parts: Run[][]): Run[][] {
  return parts.map((runs) => {
    const size = (r: Run) => (r.to - r.from + 1) * STEP
    // A short break between two walls is one wall.
    let merged: Run[] = []
    for (const run of runs) {
      const last = merged[merged.length - 1]
      const beforeLast = merged[merged.length - 2]
      if (run.wall && last && !last.wall && beforeLast?.wall && size(last) < BREAK) {
        merged.pop()
        beforeLast.to = run.to
      } else if (last && last.wall === run.wall) last.to = run.to
      else merged.push({ ...run })
    }
    const pieces = merged.filter((r) => r.wall)
    if (pieces.length >= 3 && pieces.every((r) => size(r) < DASH)) merged = merged.map((r) => ({ ...r, wall: false }))
    // Stray marks become gap.
    merged = merged.map((r) => (r.wall && size(r) < STUB ? { ...r, wall: false } : r))
    // Join neighbours of the same kind again.
    const joined: Run[] = []
    for (const run of merged) {
      const last = joined[joined.length - 1]
      if (last && last.wall === run.wall) last.to = run.to
      else joined.push({ ...run })
    }
    return joined
  })
}
