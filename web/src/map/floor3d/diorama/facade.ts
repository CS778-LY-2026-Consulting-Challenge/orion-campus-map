// The outside of one floor, in the building's style: a glass curtain wall,
// glass behind metal strips, concrete bands with ribbon windows, or a solid
// wall of stone, brick or timber with windows set in it. All of it follows
// the floor's outline, so any building can wear any style.
import * as THREE from 'three'
import type { XY } from '../frame'
import { SLAB, STOREY } from '../scene'
import type { Part } from './furniture'
import { bands, boardTexture, brickTexture, extrude, instanced, mesh, open, std, toon } from './kit'
import type { BuildingStyle } from './styles'

/** Walk the outside of a ring every `step` metres, with the wall's direction and its outward side. */
export function alongWalls(ring: XY[], step: number, each: (x: number, y: number, rot: number, out: XY) => void, margin = 0.6) {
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

/**
 * What a style's walls are made of. A glass wall's spandrels are cel-shaded like the plants, for one
 * illustrated look. Solid walls fill the view, so they take the sky's light too: cel-shaded, white
 * stone in the shade comes out brown.
 */
export const cladding = (style: BuildingStyle) => (style.id === 'glass' ? toon : std)

/** A style's windows, which light up warm at night. */
export const facadeGlass = (style: BuildingStyle) => new THREE.MeshStandardMaterial({
  color: style.glass, roughness: 0.05, metalness: 0.3, transparent: true, opacity: style.glassOpacity, depthWrite: false,
  emissive: '#FFC27A', emissiveIntensity: 0, envMapIntensity: 1.4,
})

export type Facade = { glass: THREE.MeshStandardMaterial; frame: THREE.Material[] }

/** Each wall of a ring: its middle, length, direction and outward side. */
export function walls(ring: XY[], each: (x: number, y: number, len: number, rot: number, out: XY) => void) {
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
  const glass = facadeGlass(style)
  // Glass and metal keep their reflections.
  const metal = style.id === 'glass' || style.id === 'metal'
  const solid = cladding(style)
  const wall = solid(style.wall, style.id === 'brick' ? { map: brickTexture() } : style.id === 'timber' ? { map: boardTexture() } : {})
  const frame = metal ? std(style.frame, { roughness: 0.45, metalness: 0.35 }) : std(style.frame)
  // Trim a shade lighter than the wall, and a plinth a shade darker.
  const trim = solid(style.trim ?? `#${new THREE.Color(style.wall).offsetHSL(0, -0.05, 0.06).getHexString()}`)
  const plinth = solid(`#${new THREE.Color(style.wall).offsetHSL(0, 0, -0.16).getHexString()}`)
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
  band(style.id === 'heritage' ? 0.62 : 0.5, 0.12, SLAB, trim)
  // The ground floor stands on a darker plinth.
  if (ground) band(style.id === 'heritage' ? 0.75 : 0.6, 0.75, -0.3, plinth)

  /** A solid wall with windows `w` by `h` set in it every `step` metres, their middles at height `z`: white frames, a bar across and a sill. */
  const windowed = (step: number, w: number, h: number, z: number, margin: number) => {
    band(0.4, height - 0.02, SLAB, wall)
    const panes: Part[] = []
    const sills: Part[] = []
    for (const ring of rings) {
      alongWalls(ring, step, (x, y, rot, out) => {
        const put = (list: Part[], d: number, at: number, sx: number, sy: number, sz: number) => list.push({ shape: 'box', x: x + out[0] * d, y: y + out[1] * d, z: at, sx, sy, sz, rot, colour: '#FFFFFF' })
        put(parts, 0.22, z, w + 0.28, 0.08, h + 0.28)
        put(panes, 0.27, z, w, 0.06, h)
        // A glazing bar across the middle of each window.
        put(parts, 0.27, z, w, 0.1, 0.07)
        put(sills, 0.32, z - h / 2 - 0.19, w + 0.48, 0.3, 0.12)
      }, margin)
    }
    const win = instanced(panes, 'box', glass)
    if (win) {
      win.castShadow = false
      group.add(win)
    }
    const s = instanced(sills, 'box', style.trim ? trim : wall)
    if (s) group.add(s)
  }

  if (style.id === 'glass') {
    const spandrel = 0.62
    // Dark glass stands clear of the rooms' walls, which would stick out of it, white.
    band(style.glassOpacity > 0.8 ? 0.24 : 0.1, height - spandrel, SLAB, glass, false)
    band(0.34, spandrel - 0.04, STOREY - spandrel, wall)
    for (const ring of rings) alongWalls(ring, 1.8, (x, y, rot) => parts.push({ shape: 'box', x, y, z: SLAB + (height - spandrel) / 2, sx: 0.14, sy: 0.24, sz: height - spandrel, rot, colour: '#FFFFFF' }), 0)
    // A transom across the glass.
    band(0.2, 0.07, SLAB + (height - spandrel) * 0.72, frame)
  } else if (style.id === 'metal') {
    // Glass behind upright metal strips, broad and slim in turn, that run unbroken from floor to floor.
    const cap = 0.45
    band(0.1, height - cap, SLAB, glass, false)
    band(0.34, cap, STOREY - cap, wall)
    const widths = [0.95, 0.16, 0.16, 0.5, 0.16, 0.16, 0.16]
    for (const ring of rings) {
      let k = 0
      alongWalls(ring, 0.85, (x, y, rot, out) => {
        const w = widths[k++ % widths.length]
        const broad = w > 0.3
        parts.push({ shape: 'box', x: x + out[0] * 0.36, y: y + out[1] * 0.36, z: STOREY / 2, sx: w, sy: broad ? 0.12 : 0.4, sz: STOREY, rot, colour: broad ? '#FFFFFF' : '#BCC6CE' })
      }, 0.3)
    }
  } else if (style.id === 'concrete') {
    // Deep bands of concrete with a ribbon of windows between them, as on the General Library.
    const beam = 0.95
    const sill = 0.85
    const ribbon = height - beam - sill
    band(0.1, ribbon, SLAB + sill, glass, false)
    band(0.6, sill, SLAB, wall)
    band(1, beam - 0.04, STOREY - beam, wall)
    for (const ring of rings) alongWalls(ring, 2.2, (x, y, rot) => parts.push({ shape: 'box', x, y, z: SLAB + sill + ribbon / 2, sx: 0.12, sy: 0.28, sz: ribbon, rot, colour: '#FFFFFF' }), 0)
    // Sunshade ledges over the windows and along the floor above, which throw long shadows.
    band(1.7, 0.12, STOREY - beam - 0.06, trim)
    band(1.4, 0.1, SLAB + sill - 0.02, trim)
  } else if (style.id === 'timber') {
    // A boarded wall behind a verandah: posts, a beam and a handrail.
    windowed(3.4, 1.7, 1.5, SLAB + 1.95, 1)
    for (const ring of rings) alongWalls(ring, 3.4, (x, y, rot, out) => parts.push({ shape: 'box', x: x + out[0] * 1.25, y: y + out[1] * 1.25, z: STOREY / 2, sx: 0.2, sy: 0.2, sz: STOREY, rot, colour: '#FFFFFF' }), 0.1)
    rail(1.25, 0.24, STOREY - 0.2)
    rail(1.25, 0.1, SLAB + 0.95)
    // Its deck, below the slab's edge.
    band(2.8, 0.16, -0.14, plinth)
  } else if (style.id === 'brick') {
    // Brick with pale bands round the building under the windows and at each floor.
    windowed(2.7, 1.5, 1.75, SLAB + 2, 0.9)
    band(0.52, 0.26, SLAB + 0.62, trim)
    band(0.6, 0.6, STOREY - 0.6, trim)
  } else {
    // Stone: tall windows, each with a lintel and a keystone.
    windowed(3.1, 1.22, 2.12, SLAB + 1.85, 1.2)
    for (const ring of rings) {
      alongWalls(ring, 3.1, (x, y, rot, out) => {
        trims.push({ shape: 'box', x: x + out[0] * 0.26, y: y + out[1] * 0.26, z: SLAB + 3.04, sx: 1.8, sy: 0.16, sz: 0.24, rot, colour: '#FFFFFF' })
        trims.push({ shape: 'box', x: x + out[0] * 0.3, y: y + out[1] * 0.3, z: SLAB + 3.06, sx: 0.26, sy: 0.18, sz: 0.36, rot, colour: '#FFFFFF' })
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
