// PROTOTYPE (#120) variant D: Lego-style furniture. Every object is a few
// stacked coloured boxes, placed by rules per room type. Decoration only: it
// does not show real seats or counts. Facility objects carry `fid` so a tap
// opens the facility card, and a small status light sits on top of each.
import type * as GeoJSON from 'geojson'
import { FACILITIES, ROOMS, SLAB, STOREY, W, boxFeature, type Box, type Facility, type Room, type State } from './model'

const C = {
  wood: '#c8955f', woodDark: '#9a6b3f', white: '#f6f5f0', grey: '#a3adb8', steel: '#c3ccd5', dark: '#37414d',
  red: '#e4572e', blue: '#2e86de', yellow: '#f4b400', green: '#3ba55c', teal: '#17a2b8', purple: '#8e5cc9',
  leaf: '#4caf50', leaf2: '#7cc96b', pot: '#b5651d', sofa: '#5c7cfa', glass: '#bfe3ff', screen: '#1f2a36',
}
const CHAIRS = [C.red, C.blue, C.yellow, C.green, C.teal, C.purple]
const LIGHT: Record<State, string> = { working: '#22c55e', 'not-working': '#ef4444', unknown: '#9ca3af' }

type Out = { f: number; box: Box; fid?: number; kind: string }

export function furnitureGeoJSON(): GeoJSON.FeatureCollection {
  const out: Out[] = []
  for (const r of ROOMS) furnish(r, out)
  for (const fac of FACILITIES) facilityObject(fac, out)
  return {
    type: 'FeatureCollection',
    features: out.map((o) => boxFeature({ ...o.box, z: o.box.z + SLAB + 0.08 }, { f: o.f, kind: o.kind, ...(o.fid ? { fid: o.fid } : {}) })),
  }
}

function furnish(r: Room, out: Out[]) {
  const put = (x: number, y: number, w: number, d: number, z: number, h: number, c: string, kind = 'furniture') =>
    out.push({ f: r.floor, kind, box: { x: r.x + x, y: r.y + y, w, d, z, h, c } })
  const chair = (x: number, y: number, c: string, backSouth = true) => {
    put(x, y, 0.46, 0.46, 0, 0.44, c)
    put(x, backSouth ? y : y + 0.38, 0.46, 0.08, 0.44, 0.42, c)
  }
  const table = (x: number, y: number, w: number, d: number, c = C.wood) => {
    put(x + 0.05, y + 0.05, 0.08, d - 0.1, 0, 0.72, C.grey)
    put(x + w - 0.13, y + 0.05, 0.08, d - 0.1, 0, 0.72, C.grey)
    put(x, y, w, d, 0.72, 0.06, c)
  }
  const plant = (x: number, y: number, big = false) => {
    const s = big ? 0.8 : 0.5
    put(x, y, s, s, 0, 0.4, C.pot)
    put(x - 0.1, y - 0.1, s + 0.2, s + 0.2, 0.4, big ? 0.9 : 0.5, C.leaf)
    put(x + 0.1, y + 0.1, s - 0.2, s - 0.2, big ? 1.3 : 0.9, big ? 0.5 : 0.3, C.leaf2)
  }
  const sofa = (x: number, y: number, w: number, c = C.sofa) => {
    put(x, y, w, 0.85, 0, 0.42, c)
    put(x, y, w, 0.22, 0.42, 0.4, c)
    put(x, y, 0.2, 0.85, 0.42, 0.22, c)
    put(x + w - 0.2, y, 0.2, 0.85, 0.42, 0.22, c)
  }
  const shelf = (x: number, y: number, w: number, d = 0.4) => {
    put(x, y, w, d, 0, 1.9, C.woodDark)
    for (let i = 0; i < 4; i++) put(x + 0.05, y - 0.02, w - 0.1, 0.05, 0.3 + i * 0.42, 0.22, CHAIRS[(i + Math.round(x)) % CHAIRS.length])
  }
  const screen = (x: number, y: number, w: number) => put(x, y, w, 0.08, 0.9, 1.3, C.screen)
  const whiteboard = (x: number, y: number, w: number) => put(x, y, w, 0.08, 0.9, 1.2, C.white)
  const { w, h } = r
  const south = r.y < 14 // south-band rooms open onto the corridor at their north side

  switch (r.kind) {
    case 'foyer': {
      put(4, 6, 5, 1, 0, 1.05, C.white); put(8, 6, 1, 3, 0, 1.05, C.white); put(4, 6, 5, 0.2, 1.05, 0.05, C.wood)
      sofa(14, 3, 3.2); sofa(19, 3, 3.2, C.teal); table(15.6, 4.6, 1.6, 0.8)
      plant(1, 1, true); plant(27.5, 1, true); plant(12, 10.5); plant(24, 10.5)
      put(22, 9, 0.6, 0.4, 0, 1.6, C.dark); put(22.05, 8.95, 0.5, 0.05, 0.6, 0.9, C.blue)
      for (let i = 0; i < 3; i++) put(13 + i * 2.4, 0.05, 2.0, 0.12, 0, 2.6, C.glass)
      break
    }
    case 'cafe': {
      put(1, h - 1.6, 9, 0.7, 0, 1.0, C.woodDark); put(1, h - 1.6, 9, 0.7, 1.0, 0.06, C.white)
      put(6.5, h - 1.45, 0.6, 0.4, 1.06, 0.5, C.dark); put(8, h - 1.45, 1.2, 0.4, 1.06, 0.4, C.glass)
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) {
        const x = 2 + i * 5.5, y = 2 + j * 4.5
        table(x, y, 1.2, 1.2, C.white)
        chair(x + 0.37, y - 0.6, CHAIRS[(i + j) % 6]); chair(x + 0.37, y + 1.35, CHAIRS[(i + j + 2) % 6], false)
      }
      plant(w - 1.2, 0.6, true); plant(w - 1.2, h - 2.5)
      break
    }
    case 'lecture': {
      put(1, 0.8, w - 2, 2.2, 0, 0.3, C.woodDark)
      put(w / 2 - 6, 0.3, 12, 0.1, 1.2, 3.2, C.screen)
      put(w / 2 - 1, 1.5, 2, 0.8, 0.3, 0.95, C.white)
      const rows = Math.floor((h - 4.2) / 1.1)
      for (let i = 0; i < rows; i++) {
        const y = 3.6 + i * 1.1, z = 0.16 * (i + 1)
        put(0.4, y, w - 0.8, 1.1, 0, z, '#8ea3c8')
        for (const [x0, x1] of [[1.2, w * 0.33 - 0.6], [w * 0.33 + 0.6, w * 0.67 - 0.6], [w * 0.67 + 0.6, w - 1.2]]) {
          put(x0, y + 0.2, x1 - x0, 0.5, z, 0.42, C.red)
          put(x0, y + 0.62, x1 - x0, 0.12, z + 0.42, 0.45, C.red)
        }
      }
      break
    }
    case 'event': {
      put(w / 2 - 5, h - 3, 10, 2.4, 0, 0.4, C.woodDark); put(w / 2 - 4, h - 0.4, 8, 0.1, 0.4, 2.6, C.screen)
      for (let i = 0; i < 6; i++) for (let j = 0; j < 12; j++) chair(3 + j * 2.4, 2 + i * 1.6, CHAIRS[(i * 3 + j) % 6])
      plant(0.8, 0.8, true); plant(w - 1.6, 0.8, true)
      break
    }
    case 'teaching': {
      whiteboard(w / 2 - 2, south ? 0.1 : h - 0.2, 4)
      put(w / 2 - 0.8, south ? 1.0 : h - 2.0, 1.6, 0.8, 0, 0.9, C.white)
      const cols = Math.max(1, Math.floor((w - 1) / 2.6)), rowsN = Math.max(1, Math.floor((h - 4) / 2.2))
      for (let i = 0; i < cols; i++) for (let j = 0; j < rowsN; j++) {
        const x = 0.8 + i * 2.6, y = south ? 2.6 + j * 2.2 : 1.0 + j * 2.2
        table(x, y, 1.8, 0.7)
        chair(x + 0.2, y + (south ? 0.8 : -0.6), CHAIRS[(i + j) % 6], !south)
        chair(x + 1.1, y + (south ? 0.8 : -0.6), CHAIRS[(i + j + 3) % 6], !south)
      }
      break
    }
    case 'meeting': {
      const tw = Math.min(w - 3, 5), tx = (w - tw) / 2, ty = h / 2 - 0.7
      table(tx, ty, tw, 1.4, C.white)
      for (let x = tx + 0.3; x < tx + tw - 0.4; x += 1.1) {
        chair(x, ty - 0.65, CHAIRS[Math.round(x) % 6]); chair(x, ty + 1.55, CHAIRS[(Math.round(x) + 2) % 6], false)
      }
      screen(w / 2 - 1.2, south ? 0.1 : h - 0.2, 2.4)
      plant(0.5, south ? h - 1.4 : 0.5)
      break
    }
    case 'study': {
      shelf(0.4, south ? 0.3 : h - 0.7, Math.min(w - 1, 8))
      const cols = Math.max(1, Math.floor((w - 2) / 4)), rowsN = Math.max(1, Math.floor((h - 3) / 3.2))
      for (let i = 0; i < cols; i++) for (let j = 0; j < rowsN; j++) {
        const x = 1 + i * 4, y = (south ? 1.6 : 0.8) + j * 3.2
        if ((i + j) % 3 === 2) { sofa(x, y, 2.4, CHAIRS[(i + j) % 6]); put(x + 0.6, y + 1.1, 1.2, 0.6, 0, 0.42, C.wood); continue }
        table(x, y, 2.4, 1.2)
        chair(x + 0.3, y - 0.6, CHAIRS[(i + 2 * j) % 6]); chair(x + 1.6, y - 0.6, CHAIRS[(i + 2 * j + 1) % 6])
        chair(x + 0.3, y + 1.35, CHAIRS[(i + 2 * j + 2) % 6], false); chair(x + 1.6, y + 1.35, CHAIRS[(i + 2 * j + 3) % 6], false)
      }
      plant(w - 1.2, 0.5); plant(w - 1.2, h - 1.3)
      break
    }
    case 'lab': {
      const rowsN = Math.max(1, Math.floor((h - 1.5) / 2.6))
      for (let j = 0; j < rowsN; j++) {
        const y = 1 + j * 2.6
        put(0.8, y, w - 1.6, 0.8, 0, 0.75, C.white)
        for (let x = 1.1; x < w - 1.3; x += 1.3) {
          put(x, y + 0.1, 0.55, 0.06, 0.81, 0.36, C.screen)
          put(x + 0.18, y + 0.16, 0.2, 0.1, 0.75, 0.06, C.dark)
          chair(x + 0.05, y + 0.95, CHAIRS[(j + Math.round(x)) % 6], false)
        }
      }
      break
    }
    case 'wetlab': {
      const rowsN = Math.max(1, Math.floor((h - 2) / 3.4))
      for (let j = 0; j < rowsN; j++) {
        const y = 1.2 + j * 3.4
        put(1.2, y, w - 2.4, 1.4, 0, 0.92, C.white)
        put(1.2, y + 0.6, w - 2.4, 0.2, 0.92, 0.9, C.steel)
        for (let x = 2; x < w - 2.5; x += 3.5) { put(x, y + 0.15, 0.6, 0.35, 0.92, 0.05, C.blue); put(x + 1.5, y + 0.95, 0.3, 0.3, 0.92, 0.35, C.teal) }
      }
      for (let x = 0.6; x < w - 1.6; x += 1.9) put(x, south ? h - 1.0 : 0.2, 1.5, 0.8, 0, 2.2, C.grey)
      break
    }
    case 'office': {
      put(0.6, 0.8, 2.2, 0.8, 0, 0.74, C.wood); put(0.6, 0.8, 0.8, 2.2, 0, 0.74, C.wood)
      put(1.4, 0.9, 0.55, 0.06, 0.74, 0.35, C.screen)
      chair(1.6, 1.8, CHAIRS[r.id % 6], false)
      shelf(w - 2.0, south ? 0.3 : h - 0.7, 1.6)
      plant(w - 1.0, south ? h - 1.6 : 0.4)
      break
    }
    case 'kitchen': {
      put(0.4, h - 0.9, w - 0.8, 0.6, 0, 0.9, C.white); put(0.4, h - 0.9, w - 0.8, 0.6, 0.9, 0.05, C.dark)
      put(w * 0.15, h - 0.75, 0.7, 0.35, 0.95, 0.03, C.blue)
      put(w - 1.3, h - 1.1, 0.8, 0.8, 0, 1.9, C.steel)
      table(w / 2 - 1.5, h / 2 - 1.5, 3, 1.4, C.wood)
      for (let x = w / 2 - 1.2; x < w / 2 + 1.4; x += 1.1) { chair(x, h / 2 - 2.15, CHAIRS[Math.round(x) % 6]); chair(x, h / 2, CHAIRS[(Math.round(x) + 3) % 6], false) }
      plant(0.6, 0.6)
      break
    }
    case 'toilet': {
      const n = Math.max(1, Math.floor((w - 0.4) / 1.3))
      for (let i = 0; i < n; i++) {
        const x = 0.3 + i * 1.3
        put(x, 0.3, 0.06, 1.6, 0, 1.9, C.steel)
        put(x + 0.45, 0.4, 0.42, 0.55, 0, 0.42, C.white)
      }
      put(0.3, 0.3, w - 0.6, 0.06, 1.9, 0.05, C.steel)
      put(0.4, h - 1.0, w - 0.8, 0.5, 0, 0.85, C.white)
      for (let x = 0.7; x < w - 0.6; x += 1.1) put(x, h - 0.85, 0.4, 0.3, 0.85, 0.06, C.steel)
      break
    }
    case 'lift': {
      put(0.25, 0.25, w - 0.5, h - 0.5, 0, 2.4, C.steel)
      put(0.6, h - 0.32, w - 1.2, 0.08, 0, 2.1, C.dark)
      break
    }
    case 'stairs': {
      const steps = 12, run = (h - 1.2) / steps, rise = (STOREY - 0.1) / steps
      for (let i = 0; i < steps; i++) put(0.3, 0.6 + i * run, w - 0.6, run, 0, rise * (i + 1), i % 2 ? '#d9d2c5' : '#cbc2b2')
      put(0.2, 0.4, 0.08, h - 0.8, 0, 1.0 + STOREY * 0.5, C.steel)
      break
    }
    case 'store': {
      if (w * h < 30) { put(0.4, 0.4, w - 0.8, Math.min(1, h - 0.8), 0, 1.8, C.grey); break }
      for (let y = 0.6; y < h - 1.2; y += 2) put(0.6, y, w - 1.2, 0.6, 0, 1.8, C.grey)
      break
    }
    case 'print': {
      for (let x = 3; x < w - 1; x += 2.2) put(x, 0.5, 1.2, 0.8, 0, 0.9, C.grey)
      table(w / 2 - 1.5, h / 2, 3, 1.2, C.white)
      shelf(0.5, h - 0.7, Math.min(4, w - 1))
      break
    }
    case 'terrace': {
      for (let x = 1; x < w - 2; x += 5) { put(x, 1, 3, 1, 0, 0.6, C.woodDark); put(x + 0.2, 1.2, 2.6, 0.6, 0.6, 0.35, C.leaf) }
      for (let x = 2; x < w - 3; x += 6) {
        put(x, 6, 0.15, 0.15, 0, 2.2, C.dark); put(x - 1.1, 4.9, 2.4, 2.4, 2.2, 0.15, CHAIRS[Math.round(x) % 6])
        table(x - 0.5, 5.6, 1.1, 1.1, C.white)
      }
      for (let x = 1.5; x < w - 2; x += 8) tree(r.x + x, r.y + 10.5, r.floor, out, 0.8)
      break
    }
    case 'atrium': {
      put(w / 2 - 3, h / 2 - 3, 6, 6, 0, 0.5, '#8d6e63'); put(w / 2 - 2.8, h / 2 - 2.8, 5.6, 5.6, 0.5, 0.06, '#6d8b3a')
      tree(r.x + w / 2 - 0.6, r.y + h / 2 - 0.6, r.floor, out, 1.8)
      sofa(1, 1, 3, C.yellow); sofa(w - 4, h - 2, 3, C.teal); plant(1, h - 1.6, true)
      break
    }
    case 'corridor': {
      for (let x = 6; x < 28; x += 7) plant(x, h - 0.7)
      for (let x = 49; x < W - 4; x += 7) put(x, h - 0.5, 2.4, 0.4, 0, 1.7, C.blue)
      break
    }
    default:
      break
  }
}

// A pixel tree: trunk and three shrinking blocks of leaves. Used outside too.
function tree(x: number, y: number, f: number, out: Out[], s = 1) {
  const b = (dx: number, dy: number, w: number, d: number, z: number, h: number, c: string) =>
    out.push({ f, kind: 'furniture', box: { x: x + dx * s, y: y + dy * s, w: w * s, d: d * s, z: z * s, h: h * s, c } })
  b(0.45, 0.45, 0.3, 0.3, 0, 1.4, C.woodDark)
  b(0, 0, 1.2, 1.2, 1.2, 0.8, C.leaf)
  b(0.15, 0.15, 0.9, 0.9, 2.0, 0.6, C.leaf2)
  b(0.35, 0.35, 0.5, 0.5, 2.6, 0.4, C.leaf)
}

function facilityObject(fac: Facility, out: Out[]) {
  const put = (dx: number, dy: number, w: number, d: number, z: number, h: number, c: string) =>
    out.push({ f: fac.floor, fid: fac.id, kind: 'facility', box: { x: fac.x + dx, y: fac.y + dy, w, d, z, h, c } })
  const light = (z: number) => put(-0.14, -0.14, 0.28, 0.28, z, 0.22, LIGHT[fac.state])
  switch (fac.type) {
    case 'microwave':
      put(-0.3, -0.2, 0.6, 0.4, 0.95, 0.34, C.dark); put(-0.26, -0.22, 0.36, 0.04, 1.0, 0.24, C.screen); put(0.15, -0.22, 0.1, 0.04, 1.0, 0.24, C.steel)
      light(1.45); break
    case 'water':
      put(-0.25, -0.18, 0.5, 0.36, 0, 0.95, C.steel); put(-0.22, -0.15, 0.44, 0.3, 0.95, 0.06, C.blue)
      light(1.2); break
    case 'printer':
      put(-0.4, -0.3, 0.8, 0.6, 0, 1.0, C.grey); put(-0.3, -0.36, 0.6, 0.08, 0.7, 0.08, C.white); put(-0.35, -0.25, 0.7, 0.5, 1.0, 0.12, C.dark)
      light(1.3); break
    case 'toilet':
    case 'study':
      put(-0.06, -0.06, 0.12, 0.12, 0, 1.5, C.dark); put(-0.3, -0.06, 0.6, 0.08, 1.5, 0.35, C.white)
      light(1.95); break
  }
}

