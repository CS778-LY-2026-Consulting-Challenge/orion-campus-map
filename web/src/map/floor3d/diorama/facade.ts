// The outside of one floor, in the building's style: a glass curtain wall,
// masonry with windows, a concrete grid, or glass behind timber fins. All of
// it follows the floor's outline, so any building can wear any style.
import * as THREE from 'three'
import type { XY } from '../frame'
import { SLAB, STOREY } from '../scene'
import type { Part } from './furniture'
import { bands, extrude, instanced, mesh, open, std, toon } from './kit'
import type { BuildingStyle } from './styles'

/** Walk the outside of a ring every `step` metres, with the wall's direction and its outward side. */
function alongWalls(ring: XY[], step: number, each: (x: number, y: number, rot: number, out: XY) => void, margin = 0.6) {
  const pts = open(ring)
  let area = 0
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1] = pts[i]
    const [x2, y2] = pts[(i + 1) % pts.length]
    area += x1 * y2 - x2 * y1
  }
  // A ring drawn anticlockwise has a positive area; the outside of each wall is then on its right.
  const ccw = area > 0
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (len < step * 0.6) return
    const dx = (b[0] - a[0]) / len
    const dy = (b[1] - a[1]) / len
    const out: XY = ccw ? [dy, -dx] : [-dy, dx]
    const n = Math.max(1, Math.floor((len - 2 * margin) / step))
    const start = (len - (n - 1) * step) / 2
    for (let k = 0; k < n; k++) {
      const t = start + k * step
      each(a[0] + dx * t, a[1] + dy * t, Math.atan2(dy, dx), out)
    }
  })
}

export type Facade = { glass: THREE.MeshStandardMaterial; frame: THREE.Material[] }

/** Each wall of a ring: its middle, length, direction and outward side. */
function walls(ring: XY[], each: (x: number, y: number, len: number, rot: number, out: XY) => void) {
  const pts = open(ring)
  let area = 0
  for (let i = 0; i < pts.length; i++) area += pts[i][0] * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * pts[i][1]
  pts.forEach((a, i) => {
    const b = pts[(i + 1) % pts.length]
    const len = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (len < 0.5) return
    const dx = (b[0] - a[0]) / len
    const dy = (b[1] - a[1]) / len
    each((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, len, Math.atan2(dy, dx), area > 0 ? [dy, -dx] : [-dy, dx])
  })
}

/**
 * The outside of one floor. `top` is the top floor, which carries the
 * cornice; `ground` the ground floor, which stands on a darker plinth. Every
 * style gets the small things that make a model read as built: a nosing at
 * each floor's edge that throws a thin shadow, frames with depth, and trim
 * picked out in a lighter tone.
 */
export function buildFacade(group: THREE.Group, outline: XY[][][], style: BuildingStyle, top: boolean, ground: boolean): Facade {
  const outer = outline.map((poly) => [poly[0]])
  const rings = outer.map(([ring]) => ring)
  const glass = new THREE.MeshStandardMaterial({
    color: style.glass, roughness: 0.05, metalness: 0.3, transparent: true, opacity: style.glassOpacity, depthWrite: false,
    emissive: '#FFC27A', emissiveIntensity: 0, envMapIntensity: 1.4,
  })
  // Walls and trim are cel-shaded like the plants, for one illustrated look: flat colour with a
  // crisp step into shade. Glass, and a glass wall's metal mullions, keep their reflections.
  const wall = toon(style.wall)
  const frame = style.facade === 'glass' ? std(style.frame, { roughness: 0.45, metalness: 0.35 }) : toon(style.frame)
  // Trim a shade lighter than the wall, and a plinth a shade darker.
  const trim = toon(`#${new THREE.Color(style.wall).offsetHSL(0, -0.05, 0.06).getHexString()}`)
  const plinth = toon(`#${new THREE.Color(style.wall).offsetHSL(0, 0, -0.16).getHexString()}`)
  const parts: Part[] = []
  const trims: Part[] = []
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, shadows = true) => group.add(mesh(geo, mat, shadows))
  const band = (t: number, h: number, z: number, mat: THREE.Material, shadows = true) => add(extrude(outer.flatMap((r) => bands(r, t)), h, z), mat, shadows)
  /** A thin rail along each wall, `d` metres out from it, `w` thick at height `z`. */
  const rail = (d: number, w: number, z: number) => {
    for (const ring of rings) walls(ring, (x, y, len, rot, out) => trims.push({ shape: 'box', x: x + out[0] * d, y: y + out[1] * d, z, sx: len, sy: w, sz: w, rot, colour: '#FFFFFF' }))
  }
  const height = STOREY - SLAB
  // A nosing just above the slab that stands out and throws a crisp shadow line below it.
  // It sits above the slab's edge, so the edge can still show which floor is in view.
  band(style.facade === 'masonry' ? 0.62 : 0.5, 0.12, SLAB, trim)
  // The ground floor stands on a darker plinth.
  if (ground) band(style.facade === 'masonry' ? 0.75 : 0.6, 0.75, -0.3, plinth)

  if (style.facade === 'glass') {
    const spandrel = 0.62
    band(0.1, height - spandrel, SLAB, glass, false)
    band(0.34, spandrel - 0.04, STOREY - spandrel, wall)
    for (const ring of rings) alongWalls(ring, 1.8, (x, y, rot) => parts.push({ shape: 'box', x, y, z: SLAB + (height - spandrel) / 2, sx: 0.14, sy: 0.24, sz: height - spandrel, rot, colour: '#FFFFFF' }), 0)
    // A transom across the glass.
    band(0.2, 0.07, SLAB + (height - spandrel) * 0.72, frame)
  } else if (style.facade === 'timber') {
    const cap = 0.3
    band(0.1, height - cap, SLAB, glass, false)
    band(0.4, cap - 0.04, STOREY - cap, wall)
    for (const ring of rings) {
      alongWalls(ring, 1.05, (x, y, rot, out) => parts.push({ shape: 'box', x: x + out[0] * 0.32, y: y + out[1] * 0.32, z: SLAB + (height - cap) / 2, sx: 0.12, sy: 0.55, sz: height - cap, rot, colour: '#FFFFFF' }), 0.3)
    }
    // A slim rail across the fins at waist height, and a dark shadow gap under the cap.
    rail(0.62, 0.07, SLAB + 1.05)
    band(0.44, 0.05, STOREY - cap - 0.05, plinth)
  } else if (style.facade === 'concrete') {
    const beam = 1.1
    band(0.1, height - beam, SLAB, glass, false)
    band(0.7, beam - 0.04, STOREY - beam, wall)
    for (const ring of rings) {
      alongWalls(ring, 3.4, (x, y, rot, out) => parts.push({ shape: 'box', x: x + out[0] * 0.2, y: y + out[1] * 0.2, z: SLAB + height / 2, sx: 0.75, sy: 0.75, sz: height, rot, colour: '#FFFFFF' }), 0.4)
    }
    // A deep sunshade ledge over the windows.
    band(1.05, 0.1, STOREY - beam - 0.1, trim)
  } else {
    // Masonry: a solid wall with tall windows, white frames and stone sills.
    band(0.4, height - 0.02, SLAB, wall)
    const sill: Part[] = []
    const windows: Part[] = []
    for (const ring of rings) {
      alongWalls(ring, 3.1, (x, y, rot, out) => {
        const at = (d: number): [number, number] => [x + out[0] * d, y + out[1] * d]
        const [fx, fy] = at(0.22)
        parts.push({ shape: 'box', x: fx, y: fy, z: SLAB + 1.85, sx: 1.5, sy: 0.08, sz: 2.4, rot, colour: '#FFFFFF' })
        const [gx, gy] = at(0.27)
        windows.push({ shape: 'box', x: gx, y: gy, z: SLAB + 1.85, sx: 1.22, sy: 0.06, sz: 2.12, rot, colour: '#FFFFFF' })
        // A glazing bar across the middle of each window.
        parts.push({ shape: 'box', x: gx, y: gy, z: SLAB + 1.85, sx: 1.22, sy: 0.1, sz: 0.07, rot, colour: '#FFFFFF' })
        const [sx, sy] = at(0.32)
        sill.push({ shape: 'box', x: sx, y: sy, z: SLAB + 0.6, sx: 1.7, sy: 0.3, sz: 0.12, rot, colour: '#FFFFFF' })
        // A lintel over the window, with a keystone.
        const [lx, ly] = at(0.26)
        trims.push({ shape: 'box', x: lx, y: ly, z: SLAB + 3.04, sx: 1.8, sy: 0.16, sz: 0.24, rot, colour: '#FFFFFF' })
        const [kx, ky] = at(0.3)
        trims.push({ shape: 'box', x: kx, y: ky, z: SLAB + 3.06, sx: 0.26, sy: 0.18, sz: 0.36, rot, colour: '#FFFFFF' })
      }, 1.2)
      // Quoins: dressed stones at each corner, long and short in turn.
      const pts = open(ring)
      pts.forEach((p, i) => {
        const q = pts[(i + 1) % pts.length]
        const rot = Math.atan2(q[1] - p[1], q[0] - p[0])
        for (let k = 0; k < 3; k++) {
          const long = k % 2 === 0
          trims.push({ shape: 'box', x: p[0], y: p[1], z: SLAB + 0.55 + k * 1.25, sx: long ? 1.15 : 0.8, sy: long ? 0.8 : 1.15, sz: 0.5, rot, colour: '#FFFFFF' })
        }
      })
      // Dentils: a row of small blocks under the cornice.
      if (top) alongWalls(ring, 0.55, (x, y, rot, out) => trims.push({ shape: 'box', x: x + out[0] * 0.42, y: y + out[1] * 0.42, z: STOREY - 0.32, sx: 0.22, sy: 0.24, sz: 0.2, rot, colour: '#FFFFFF' }), 0.3)
    }
    const win = instanced(windows, 'box', glass)
    if (win) {
      win.castShadow = false
      group.add(win)
    }
    const sills = instanced(sill, 'box', wall)
    if (sills) group.add(sills)
    // A string course at each floor, and a deep cornice at the top.
    band(0.62, 0.22, STOREY - 0.24, wall)
    if (top) band(1.1, 0.55, STOREY - 0.1, wall)
  }
  const m = instanced(parts, 'box', frame)
  if (m) group.add(m)
  const t = instanced(trims, 'box', trim)
  if (t) group.add(t)
  return { glass, frame: [wall, frame, trim, plinth] }
}
