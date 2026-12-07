// The island the building stands on: a stone plinth with a grassy top, paving
// round the building, trees, hedges, grass, flowers, rocks, a fence, street
// lamps, benches and a name sign, and the life on it (people, gulls,
// butterflies and falling petals). Built by rule around the building's
// outline, in the building's style.
//
// The scenery is the same on every side and holds nothing that could pass for
// a real feature of the site: the data has no doors, gardens or cafés, so the
// island shows none. People walk round the building and stroll on the lawn.
import * as THREE from 'three'
import type { XY } from '../frame'
import { inPolygon } from '../scene'
import type { Atmosphere, Look } from './atmosphere'
import type { Part } from './furniture'
import { bands, colourOf, extrude, fade, instanced, leafTexture, mesh, open, random, roundedRect, signTexture, std, UNIT } from './kit'
import { Birds, Butterflies, People, Petals, peopleMaterials } from './life'
import { fallenPetals, grass, rocks, shrub, tree, wildFlowers, type Shedder } from './nature'
import { turnAll, type IslandBox } from './layout'
import type { BuildingStyle } from './styles'

type Options = { box: IslandBox; footprint: XY[][][]; style: BuildingStyle; name: string; code: string }

// ------------------------------------------------------------ textures

function canvas(size: number, draw: (g: CanvasRenderingContext2D) => void, repeat: number) {
  const c = document.createElement('canvas')
  c.width = size
  c.height = size
  draw(c.getContext('2d')!)
  const t = new THREE.CanvasTexture(c)
  t.wrapS = THREE.RepeatWrapping
  t.wrapT = THREE.RepeatWrapping
  t.repeat.set(1 / repeat, 1 / repeat)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

/** Grass seen from above: fine light and dark flecks over soft patches, multiplied by the grass colour. */
function grassTexture() {
  const rnd = random('grass-tex')
  return canvas(512, (g) => {
    g.fillStyle = '#F2F2F2'
    g.fillRect(0, 0, 512, 512)
    for (let k = 0; k < 90; k++) {
      const v = 214 + Math.floor(rnd() * 40)
      g.fillStyle = `rgba(${v - 8},${v},${v - 18},0.35)`
      g.beginPath()
      g.arc(rnd() * 512, rnd() * 512, 14 + rnd() * 30, 0, Math.PI * 2)
      g.fill()
    }
    for (let k = 0; k < 5000; k++) {
      const v = 175 + Math.floor(rnd() * 80)
      g.fillStyle = `rgb(${v - 6},${v},${v - 16})`
      const x = rnd() * 512
      const y = rnd() * 512
      g.fillRect(x, y, 1 + rnd() * 1.5, 2 + rnd() * 3)
    }
  }, 14)
}

/** Square paving stones, each a slightly different shade. */
function pavingTexture() {
  const rnd = random('paving-tex')
  return canvas(256, (g) => {
    g.fillStyle = '#B9B2A6'
    g.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        const v = 232 + Math.floor(rnd() * 20)
        g.fillStyle = `rgb(${v},${v - 4},${v - 12})`
        g.fillRect(i * 64 + 2, j * 64 + 2, 60, 60)
      }
    }
  }, 6)
}

/** Courses of stone blocks for the plinth's sides. */
function stoneTexture([block, mortar]: [string, string]) {
  const rnd = random('stone-tex')
  const base = new THREE.Color(block)
  return canvas(512, (g) => {
    g.fillStyle = mortar
    g.fillRect(0, 0, 512, 512)
    for (let row = 0; row < 8; row++) {
      const offset = row % 2 ? 64 : 0
      for (let col = -1; col < 5; col++) {
        const c = base.clone().offsetHSL(0, 0, (rnd() - 0.5) * 0.08)
        g.fillStyle = `#${c.getHexString()}`
        g.fillRect(col * 128 + offset + 4, row * 64 + 4, 120, 56)
        g.fillStyle = 'rgba(255,255,255,0.07)'
        g.fillRect(col * 128 + offset + 4, row * 64 + 4, 120, 7)
      }
    }
  }, 7.2)
}

/** A soft round glow, for lamp halos and the pools of light under them. */
function glowTexture() {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 128
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(255,255,255,1)')
  grad.addColorStop(0.35, 'rgba(255,255,255,0.45)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}

// ------------------------------------------------------------ wind

/** How far the wind has blown, and how hard it blows now, shared by every swaying material. */
const wind = { value: 0 }
const gust = { value: 1 }

/** Sway grass tips or whole leafy balls in the wind, after each part is placed. */
function windy(mat: THREE.MeshStandardMaterial, amount: number, tipsOnly: boolean) {
  mat.customProgramCacheKey = () => `wind-${amount}-${tipsOnly}`
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uWind = wind
    shader.uniforms.uGust = gust
    shader.vertexShader = `uniform float uWind;\nuniform float uGust;\n${shader.vertexShader}`.replace('#include <project_vertex>', `
      vec4 mvPosition = vec4( transformed, 1.0 );
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
        float seed = instanceMatrix[3].x * 0.37 + instanceMatrix[3].y * 0.21;
        float lift = ${tipsOnly ? 'clamp( position.z + 0.5, 0.0, 1.0 )' : '1.0'} * uGust;
        mvPosition.x += sin( uWind * 1.7 + seed ) * ${amount.toFixed(3)} * lift;
        mvPosition.y += cos( uWind * 1.3 + seed ) * ${(amount * 0.6).toFixed(3)} * lift;
      #endif
      mvPosition = modelViewMatrix * mvPosition;
      gl_Position = projectionMatrix * mvPosition;`)
  }
}

// ------------------------------------------------------------ the island

type Frostable = { mesh: THREE.InstancedMesh; base: THREE.Color[]; amount: number }

export class Island {
  readonly group = new THREE.Group()
  /** The plinth's thickness: slim, like a model's base. */
  readonly depth: number
  private readonly grassMat: THREE.MeshStandardMaterial
  private readonly pavingMat: THREE.MeshStandardMaterial
  private readonly lampMat = new THREE.MeshStandardMaterial({ color: '#FFF3DC', emissive: '#FFB65C', emissiveIntensity: 0, roughness: 0.3 })
  private readonly haloMat: THREE.SpriteMaterial
  private readonly poolMat: THREE.MeshBasicMaterial
  /**
   * The lamps' real lights, kept apart from the island and never hidden, only
   * dimmed: three.js builds its shaders for the number of lights in view, so a
   * light that disappears with the island would make every material recompile.
   */
  readonly lamps = new THREE.Group()
  private readonly lights: THREE.PointLight[] = []
  private readonly frostables: Frostable[] = []
  private readonly fading: THREE.Material[] = []
  private readonly people: People
  private readonly birds: Birds
  private readonly butterflies: Butterflies
  private readonly petals: Petals | null
  private frost = -1
  private alpha = 1
  private glow = 0

  constructor({ box, footprint: plan, style, name, code }: Options) {
    const { cx, cy, hx, hy } = box
    // Everything is laid out in the building's own direction, and the group turns it into place.
    this.group.rotation.z = box.angle
    this.lamps.rotation.z = box.angle
    const footprint = turnAll(plan, -box.angle)
    const outer = footprint.flatMap(([ring]) => ring)
    const b = {
      minX: Math.min(...outer.map((p) => p[0])), maxX: Math.max(...outer.map((p) => p[0])),
      minY: Math.min(...outer.map((p) => p[1])), maxY: Math.max(...outer.map((p) => p[1])),
    }
    const rnd = random(`${name}-island`)
    this.depth = Math.max(3.2, Math.min(hx, hy) * 0.11)
    const add = (o: THREE.Object3D | null) => { if (o) this.group.add(o) }
    const glowTex = glowTexture()
    this.haloMat = new THREE.SpriteMaterial({ map: glowTex, color: '#FFC27A', blending: THREE.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false })
    this.poolMat = new THREE.MeshBasicMaterial({ map: glowTex, color: '#FFB866', blending: THREE.AdditiveBlending, transparent: true, opacity: 0, depthWrite: false })
    this.grassMat = std('#FFFFFF', { map: grassTexture(), roughness: 0.95 })
    this.pavingMat = std('#FFFFFF', { map: pavingTexture(), roughness: 0.85 })
    const wood = std('#7A5A43', { roughness: 0.8 })
    const metal = std('#33383F', { roughness: 0.45, metalness: 0.45 })

    // The plinth: stone sides, a band of soil, and the grass on top.
    const top = this.depth
    const body = new THREE.ExtrudeGeometry(roundedRect(cx, cy, hx, hy, 6), { depth: top - 1.1, bevelEnabled: true, bevelThickness: 0.25, bevelSize: 0.25, bevelSegments: 2, curveSegments: 10 })
    body.translate(0, 0, -top + 0.25)
    add(mesh(body, std('#FFFFFF', { map: stoneTexture(style.stone), roughness: 0.95 })))
    const soil = new THREE.ExtrudeGeometry(roundedRect(cx, cy, hx + 0.12, hy + 0.12, 6), { depth: 0.32, bevelEnabled: false, curveSegments: 10 })
    soil.translate(0, 0, -0.85)
    add(mesh(soil, std('#6E523C', { roughness: 1 })))
    const lawn = new THREE.ExtrudeGeometry(roundedRect(cx, cy, hx, hy, 6), { depth: 0.3, bevelEnabled: true, bevelThickness: 0.22, bevelSize: 0.22, bevelSegments: 3, curveSegments: 10 })
    lawn.translate(0, 0, -0.52)
    add(mesh(lawn, this.grassMat))

    // Paving around the building.
    const paving = 9
    add(mesh(extrude(footprint.flatMap((poly) => bands([poly[0]], paving)), 0.12, 0), this.pavingMat))
    // Near the building's real outline, not its bounding box, so an L-shaped building keeps its lawn.
    const walls = footprint.flatMap((poly) => open(poly[0]).map((a, i, ring): [XY, XY] => [a, ring[(i + 1) % ring.length]]))
    const nearBuilding = (x: number, y: number, m: number) => {
      if (x < b.minX - m || x > b.maxX + m || y < b.minY - m || y > b.maxY + m) return false
      if (footprint.some((poly) => inPolygon([x, y], poly))) return true
      return walls.some(([a, q]) => {
        const dx = q[0] - a[0]
        const dy = q[1] - a[1]
        const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)))
        return Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) < m
      })
    }
    const onIsland = (x: number, y: number, m: number) => Math.abs(x - cx) < hx - m && Math.abs(y - cy) < hy - m
    const open_ = (m: number) => (): XY | null => {
      for (let tries = 0; tries < 12; tries++) {
        const x = cx + (rnd() * 2 - 1) * (hx - 1.4)
        const y = cy + (rnd() * 2 - 1) * (hy - 1.4)
        if (!nearBuilding(x, y, m)) return [x, y]
      }
      return null
    }

    // Trees: a ring just inside the fence, then a few in any wider open ground.
    const treeParts: Part[] = []
    const shedders: Shedder[] = []
    // Where the trunks stand, so benches and people keep clear of them.
    const trunks: XY[] = []
    const clearOfTrees = (x: number, y: number, m: number) => trunks.every(([tx, ty]) => Math.hypot(x - tx, y - ty) > m)
    const plant = (x: number, y: number, kind = style.trees[Math.floor(rnd() * style.trees.length)]) => {
      trunks.push([x, y])
      const t = tree(rnd, x, y, kind, 0.9 + rnd() * 0.25)
      treeParts.push(...t.parts)
      if (t.shed) shedders.push(t.shed)
    }
    for (const p of roundedRect(cx, cy, hx - 4.8, hy - 4.8, 5).getSpacedPoints(Math.round(((hx + hy) * 2) / 6))) {
      const x = p.x + (rnd() - 0.5) * 1.6
      const y = p.y + (rnd() - 0.5) * 1.6
      if (!nearBuilding(x, y, 7.5) && rnd() > 0.1) plant(x, y)
    }
    // Inside the ring, a looser scatter of mostly green trees, with open lawn between them.
    for (let gx = -hx + 12; gx <= hx - 12; gx += 11) {
      for (let gy = -hy + 12; gy <= hy - 12; gy += 11) {
        const x = cx + gx + (rnd() - 0.5) * 5
        const y = cy + gy + (rnd() - 0.5) * 5
        if (!nearBuilding(x, y, 11) && rnd() < 0.5) plant(x, y, rnd() < 0.7 ? 'green' : undefined)
      }
    }

    // Hedges along the paving's edge.
    const hedgeParts: Part[] = []
    for (const poly of footprint) {
      const ring = open(bands([poly[0]], 11)[0]?.[0] ?? [])
      ring.forEach((a, i) => {
        const q = ring[(i + 1) % ring.length]
        const len = Math.hypot(q[0] - a[0], q[1] - a[1])
        for (let t = 0; t < len; t += 1.5) {
          const x = a[0] + ((q[0] - a[0]) * t) / len
          const y = a[1] + ((q[1] - a[1]) * t) / len
          if (!onIsland(x, y, 1.5) || nearBuilding(x, y, 2)) continue
          const r = 0.75 + rnd() * 0.3
          hedgeParts.push({ shape: 'leaf', x, y, z: r * 0.75, sx: r * 2, sy: r * 2, sz: r * 1.5, rot: rnd() * 6, colour: rnd() < 0.5 ? '#5E9150' : '#6C9F59' })
          if (rnd() < 0.25) hedgeParts.push({ shape: 'leaf', x: x + (rnd() - 0.5) * 0.6, y: y + (rnd() - 0.5) * 0.6, z: r * 1.45, sx: 0.4, sy: 0.4, sz: 0.3, rot: 0, colour: style.flowers[Math.floor(rnd() * style.flowers.length)] })
        }
      })
    }

    // Ground cover: grass blades, wild flowers, rocks and petals under the blossom.
    const blades = grass(rnd, Math.round(hx * hy * 1.4), open_(5))
    const meadow = wildFlowers(rnd, Math.round(hx * hy * 0.06), style.flowers, open_(5.5))
    const stones = rocks(rnd, 30, open_(8))
    // Low shrubs in the open lawn, some in flower, so no stretch of grass is bare.
    const bushes: Part[] = []
    const shrubSpot = open_(9)
    for (let k = Math.round((hx * hy) / 110); k > 0; k--) {
      const p = shrubSpot()
      if (p) bushes.push(...shrub(rnd, p[0], p[1], rnd() < 0.4 ? style.flowers : null))
    }
    const fallen = shedders.flatMap((s) => fallenPetals(rnd, s))

    const leaves = leafTexture()
    const leafy = (sway: number, tips: boolean, textured = false) => {
      const m = std('#FFFFFF', { roughness: 0.9, map: textured ? leaves : null })
      windy(m, sway, tips)
      return m
    }
    const frost = (parts: Part[], shape: Part['shape'], mat: THREE.Material, amount: number, shadows = true) => {
      const m = instanced(parts, shape, mat)
      if (!m) return
      m.castShadow = shadows
      add(m)
      this.frostables.push({ mesh: m, base: parts.filter((p) => p.shape === shape).map((p) => new THREE.Color(p.colour)), amount })
    }
    add(instanced(treeParts, 'cyl', std('#FFFFFF', { roughness: 0.9 })))
    frost(treeParts, 'leaf', leafy(0.12, false, true), 0.72)
    frost(hedgeParts, 'leaf', leafy(0.04, false, true), 0.8)
    frost(bushes, 'leaf', leafy(0.05, false, true), 0.8)
    frost(blades, 'blade', leafy(0.22, true), 0.95, false)
    frost(meadow, 'leaf', std('#FFFFFF', { roughness: 0.8 }), 0.55, false)
    frost(meadow, 'blade', leafy(0.15, true), 0.9, false)
    frost(fallen, 'disc', std('#FFFFFF', { roughness: 0.8, side: THREE.DoubleSide }), 1, false)
    add(instanced(stones, 'rock', std('#FFFFFF', { roughness: 0.95, flatShading: true })))

    // A low timber fence along the edge.
    const edge = roundedRect(cx, cy, hx - 0.9, hy - 0.9, 5.5).getSpacedPoints(Math.round(((hx + hy) * 2) / 1.8))
    const fence: Part[] = []
    edge.forEach((p, i) => {
      const q = edge[(i + 1) % edge.length]
      fence.push({ shape: 'box', x: p.x, y: p.y, z: 0.55, sx: 0.16, sy: 0.16, sz: 1.1, rot: 0, colour: '#FFFFFF' })
      const len = Math.hypot(q.x - p.x, q.y - p.y)
      const rot = Math.atan2(q.y - p.y, q.x - p.x)
      for (const z of [0.45, 0.88]) fence.push({ shape: 'box', x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, z, sx: len, sy: 0.07, sz: 0.09, rot, colour: '#FFFFFF' })
    })
    add(instanced(fence, 'box', wood))

    // Street lamps: around the paving and in pairs along the path, each with a halo and a pool of light.
    const lampSpots: XY[] = []
    for (const poly of footprint) {
      const ring = open(bands([poly[0]], 15)[0]?.[0] ?? [])
      let since = 6
      ring.forEach((a, i) => {
        const q = ring[(i + 1) % ring.length]
        const len = Math.hypot(q[0] - a[0], q[1] - a[1])
        for (let t = 0; t < len; t += 1) {
          since += 1
          const x = a[0] + ((q[0] - a[0]) * t) / len
          const y = a[1] + ((q[1] - a[1]) * t) / len
          if (since >= 9 && onIsland(x, y, 2.5) && !nearBuilding(x, y, 3)) {
            lampSpots.push([x, y])
            since = 0
          }
        }
      })
    }
    const posts: Part[] = []
    const heads: Part[] = []
    for (const [x, y] of lampSpots) {
      posts.push({ shape: 'cyl', x, y, z: 0.2, sx: 0.42, sy: 0.42, sz: 0.4, rot: 0, colour: '#FFFFFF' })
      posts.push({ shape: 'cyl', x, y, z: 2.3, sx: 0.18, sy: 0.18, sz: 4.2, rot: 0, colour: '#FFFFFF' })
      posts.push({ shape: 'box', x, y, z: 4.95, sx: 0.62, sy: 0.62, sz: 0.12, rot: 0, colour: '#FFFFFF' })
      heads.push({ shape: 'box', x, y, z: 4.6, sx: 0.42, sy: 0.42, sz: 0.62, rot: 0, colour: '#FFFFFF' })
      const halo = new THREE.Sprite(this.haloMat)
      halo.position.set(x, y, 4.6)
      halo.scale.set(3.2, 3.2, 1)
      add(halo)
      const pool = new THREE.Mesh(new THREE.CircleGeometry(4.6, 24), this.poolMat)
      pool.position.set(x, y, 0.16)
      add(pool)
    }
    // Low bollard lights along the paving's outer edge, each with a small pool of light.
    for (const poly of footprint) {
      const ring = open(bands([poly[0]], 8.6)[0]?.[0] ?? [])
      let since = 4
      ring.forEach((a, i) => {
        const q = ring[(i + 1) % ring.length]
        const len = Math.hypot(q[0] - a[0], q[1] - a[1])
        for (let t = 0; t < len; t += 1) {
          since += 1
          const x = a[0] + ((q[0] - a[0]) * t) / len
          const y = a[1] + ((q[1] - a[1]) * t) / len
          if (since < 7 || !onIsland(x, y, 2) || nearBuilding(x, y, 1.5)) continue
          since = 0
          posts.push({ shape: 'cyl', x, y, z: 0.4, sx: 0.26, sy: 0.26, sz: 0.8, rot: 0, colour: '#FFFFFF' })
          heads.push({ shape: 'box', x, y, z: 0.86, sx: 0.3, sy: 0.3, sz: 0.14, rot: 0, colour: '#FFFFFF' })
          posts.push({ shape: 'box', x, y, z: 0.97, sx: 0.36, sy: 0.36, sz: 0.06, rot: 0, colour: '#FFFFFF' })
          const pool = new THREE.Mesh(new THREE.CircleGeometry(2.2, 18), this.poolMat)
          pool.position.set(x, y, 0.16)
          add(pool)
          const halo = new THREE.Sprite(this.haloMat)
          halo.position.set(x, y, 0.9)
          halo.scale.set(1.3, 1.3, 1)
          add(halo)
        }
      })
    }
    add(instanced(posts, 'cyl', metal))
    add(instanced(posts, 'box', metal))
    add(instanced(heads, 'box', this.lampMat))
    // Real lights on the lamps nearest the front, so they light what is around them.
    for (const [x, y] of [...lampSpots].sort((a, c) => a[1] - c[1]).slice(0, 6)) {
      const light = new THREE.PointLight('#FFB866', 0, 22, 1.5)
      light.position.set(x, y, 4.2)
      this.lights.push(light)
      this.lamps.add(light)
    }

    // Benches spaced round the lawn, facing the building, clear of the trees.
    const benches: Part[] = []
    const benchSpots: XY[] = []
    for (const p of roundedRect(cx, cy, hx - 9, hy - 9, 6).getSpacedPoints(Math.max(4, Math.round(((hx + hy) * 2) / 16)))) {
      const [x, y] = [p.x, p.y]
      if (nearBuilding(x, y, 11.5) || !clearOfTrees(x, y, 3) || !onIsland(x, y, 2)) continue
      const d = Math.hypot(cx - x, cy - y) || 1
      // The seat faces the building; its back is to the lawn.
      const rot = Math.atan2((cx - x) / d, -(cy - y) / d)
      benchSpots.push([x, y])
      benches.push({ shape: 'box', x, y, z: 0.5, sx: 2.2, sy: 0.65, sz: 0.09, rot, colour: '#FFFFFF' })
      benches.push({ shape: 'box', x: x - Math.sin(rot) * 0.3, y: y + Math.cos(rot) * 0.3, z: 0.88, sx: 2.2, sy: 0.08, sz: 0.55, rot, colour: '#FFFFFF' })
      for (const side of [-0.9, 0.9]) benches.push({ shape: 'box', x: x + Math.cos(rot) * side, y: y + Math.sin(rot) * side, z: 0.24, sx: 0.08, sy: 0.55, sz: 0.48, rot, colour: '#FFFFFF' })
    }
    add(instanced(benches, 'box', wood))

    // The building's name on a sign by the island's edge, like a label on a model.
    const signSpots: XY[] = [[cx - hx + 7, cy - hy + 2.6], [cx + hx - 7, cy - hy + 2.6], [cx - hx + 14, cy - hy + 2.6], [cx + hx - 14, cy - hy + 2.6]]
    const [signX, signY] = signSpots.find(([x, y]) => clearOfTrees(x, y, 4.5)) ?? signSpots[0]
    const sign = new THREE.Mesh(new THREE.BoxGeometry(7, 0.25, 1.75), [metal, metal, metal, std('#FFFFFF', { map: signTexture(name, code, style.accent), roughness: 0.6 }), metal, metal])
    sign.position.set(signX, signY, 1.7)
    sign.castShadow = true
    add(sign)
    for (const dx of [-2.8, 2.8]) {
      const leg = mesh(UNIT.box, metal)
      leg.scale.set(0.14, 0.14, 0.9)
      leg.position.set(signX + dx, signY, 0.45)
      add(leg)
    }

    // Life: people walking round the paving and strolling on the lawn, people chatting, gulls, butterflies, petals.
    // Walkers circle each block whose walkway stays clear of the others.
    const clear = (ring: XY[]) => ring.every((a, i) => {
      const q = ring[(i + 1) % ring.length]
      const steps = Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1]) / 2)
      for (let k = 0; k < steps; k++) {
        const t = k / steps
        if (footprint.some((poly) => inPolygon([a[0] + (q[0] - a[0]) * t, a[1] + (q[1] - a[1]) * t], poly))) return false
      }
      return true
    })
    const loops = footprint.map((poly) => open(bands([poly[0]], 6.5)[0]?.[0] ?? [])).filter((ring) => ring.length > 2 && clear(ring))
    // Strolls on the lawn: small loops round open grass, every leg clear of trees and the building.
    const lawnPoint = (): XY | null => {
      for (let tries = 0; tries < 30; tries++) {
        const x = cx + (rnd() * 2 - 1) * (hx - 3)
        const y = cy + (rnd() * 2 - 1) * (hy - 3)
        if (!nearBuilding(x, y, 12.5) && clearOfTrees(x, y, 2.2)) return [x, y]
      }
      return null
    }
    const clearLeg = (a: XY, q: XY) => {
      const steps = Math.ceil(Math.hypot(q[0] - a[0], q[1] - a[1]) / 0.8)
      for (let k = 0; k <= steps; k++) {
        const x = a[0] + ((q[0] - a[0]) * k) / steps
        const y = a[1] + ((q[1] - a[1]) * k) / steps
        if (nearBuilding(x, y, 12) || !clearOfTrees(x, y, 1.4) || !onIsland(x, y, 2)) return false
      }
      return true
    }
    const strolls: XY[][] = []
    for (let tries = 0; tries < 16 && strolls.length < 3; tries++) {
      const c = lawnPoint()
      if (!c) continue
      const route: XY[] = []
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2 + rnd() * 0.6
        const r = 3.5 + rnd() * 4
        const p: XY = [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]
        if (route.length === 0 || clearLeg(route[route.length - 1], p)) route.push(p)
      }
      if (route.length >= 3 && clearLeg(route[route.length - 1], route[0])) strolls.push(route)
    }
    // People standing about on the grass: a few pairs chatting, and one by each of two benches.
    const standing: { p: XY; facing: number }[] = []
    for (let k = 0; k < 3; k++) {
      const c = lawnPoint()
      if (!c) continue
      const a = rnd() * Math.PI * 2
      const other: XY = [c[0] + Math.cos(a) * 1.2, c[1] + Math.sin(a) * 1.2]
      if (!clearOfTrees(other[0], other[1], 1.5)) continue
      standing.push({ p: c, facing: a }, { p: other, facing: a + Math.PI })
    }
    for (const [x, y] of benchSpots.slice(0, 2)) standing.push({ p: [x + (cx - x) * 0.06, y + (cy - y) * 0.06], facing: Math.atan2(cy - y, cx - x) })
    this.people = new People(rnd, [
      ...loops.map((route) => ({ route, loop: true, count: Math.max(2, Math.round(6 / loops.length)) })),
      ...strolls.map((route) => ({ route, loop: true, count: 1 + Math.floor(rnd() * 2), pace: 0.6 })),
    ], standing)
    add(this.people.group)
    this.birds = new Birds(rnd, cx, cy, Math.min(hx, hy))
    add(this.birds.group)
    // Butterflies over the wild flowers in the grass.
    const flowerSpots = meadow.filter((m) => m.shape === 'leaf').map((m): XY => [m.x, m.y])
    const homes = [0, 1, 2].map((k) => flowerSpots[Math.floor(((k + 0.5) / 3) * flowerSpots.length)]).filter((p): p is XY => p !== undefined)
    this.butterflies = new Butterflies(rnd, homes.length ? homes : [[cx, cy - hy + 6]], style.flowers)
    add(this.butterflies.group)
    this.petals = shedders.length ? new Petals(rnd, shedders, 220) : null
    if (this.petals) add(this.petals.mesh)

    // A soft shadow under the island, like a model on a table.
    const catcher = new THREE.Mesh(new THREE.PlaneGeometry(900, 900), new THREE.ShadowMaterial({ opacity: 0.16 }))
    catcher.position.set(cx, cy, -this.depth - 5)
    catcher.receiveShadow = true
    add(catcher)

    const glowing = new Set<THREE.Material>([this.haloMat, this.poolMat])
    this.group.traverse((o) => {
      const mats = (o as THREE.Mesh).material
      if (mats) for (const m of Array.isArray(mats) ? mats : [mats]) if (!glowing.has(m) && !(m instanceof THREE.ShadowMaterial) && !this.fading.includes(m)) this.fading.push(m)
    })
    for (const m of [...peopleMaterials(), ...this.birds.materials]) if (!this.fading.includes(m)) this.fading.push(m)
  }

  /** Fade the whole island, for the view inside a floor. */
  setAlpha(alpha: number) {
    this.alpha = alpha
    for (const m of this.fading) fade(m, alpha)
    this.group.visible = alpha > 0.01
    this.applyGlow()
  }

  private applyGlow() {
    this.haloMat.opacity = this.glow * 0.85 * this.alpha
    this.poolMat.opacity = this.glow * 0.42 * this.alpha
    for (const l of this.lights) l.intensity = this.glow * 60 * this.alpha
  }

  /** Colours and lights that follow the time of day and the weather. */
  applyLook(look: Look, a: Atmosphere) {
    colourOf(look.grass, this.grassMat.color)
    colourOf(look.paving, this.pavingMat.color)
    const snowGlow = look.frost * (0.12 + 0.3 * a.night)
    for (const m of [this.grassMat, this.pavingMat]) {
      m.emissive.set('#9FB2D9')
      m.emissiveIntensity = snowGlow
    }
    this.grassMat.roughness = 0.95 - 0.35 * look.wet
    this.pavingMat.roughness = 0.85 - 0.55 * look.wet
    this.glow = look.glow
    this.lampMat.emissiveIntensity = look.glow * 3.2
    this.applyGlow()
    if (Math.abs(look.frost - this.frost) > 0.002) {
      this.frost = look.frost
      const white = new THREE.Color('#F4F7FA')
      const c = new THREE.Color()
      for (const { mesh: m, base, amount } of this.frostables) {
        base.forEach((col, i) => m.setColorAt(i, c.copy(col).lerp(white, look.frost * amount)))
        if (m.instanceColor) m.instanceColor.needsUpdate = true
      }
    }
    // Gulls roost at night; butterflies only fly in fair weather by day; no petals in snow.
    this.birds.group.visible = a.night < 0.6
    this.butterflies.group.visible = a.night < 0.4 && a.rain < 0.3 && a.snow < 0.3
    if (this.petals) this.petals.mesh.visible = a.snow < 0.4
  }

  update(dt: number, time: number, a: Atmosphere) {
    if (!this.group.visible) return
    // The wind's phase moves on by each frame's time, so a change of weather changes
    // its speed smoothly; it blows harder in the rain and drops in the snow.
    wind.value += dt * (1 + a.rain * 0.6)
    gust.value = 1 + a.rain * 0.5 - a.snow * 0.4
    // People hurry in the rain and stroll at night.
    this.people.update(dt, time, 1 + a.rain * 0.6 - a.night * 0.25, a.rain)
    if (this.birds.group.visible) this.birds.update(dt, time)
    if (this.butterflies.group.visible) this.butterflies.update(time)
    if (this.petals?.mesh.visible) this.petals.update(dt, time, 0.3 + a.rain * 0.8, 1 + a.rain * 2.5)
  }
}
