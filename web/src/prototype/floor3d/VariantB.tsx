// PROTOTYPE (#120) variant B: "Three.js, same screen".
// The same made-up building and the same screen as A, drawn with Three.js
// instead of MapLibre: lighting, soft shadows on laptops, see-through walls,
// and floors that lift apart when you change floor. No outdoor map here: that
// is the main cost of this route.
import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { CSS2DObject, CSS2DRenderer } from 'three/examples/jsm/renderers/CSS2DRenderer.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { BUILDING, FLOORS, KIND_COLOUR, ROOMS, type FloorName, type Room } from './data'
import { Hud, type MapView } from './shared'
import { ProductShell, ViewControls, roomById, toSelected } from './ui'

export const name = 'Three.js, same screen'

const STOREY = 3.6
const LIFT_APART = 9
const GHOST = 0.12
const HOME_OFFSET = new THREE.Vector3(46, 64, 70)

// Building metres to scene units: x east, z south, y up, centred on the building.
const sx = (x: number) => x - BUILDING.width / 2
const sz = (y: number) => BUILDING.depth / 2 - y

type FloorGroup = { group: THREE.Group; materials: THREE.Material[]; tiles: THREE.Mesh[]; labels: CSS2DObject[] }

function labelText(room: Room) {
  return room.kind === 'toilet' ? 'WC' : room.kind === 'lift' ? 'Lift' : room.kind === 'stairs' ? 'Stairs' : room.code
}

function buildFloor(floor: FloorName, castShadows: boolean): FloorGroup {
  const group = new THREE.Group()
  const materials: THREE.Material[] = []
  const tiles: THREE.Mesh[] = []
  const labels: CSS2DObject[] = []

  const slabMat = new THREE.MeshStandardMaterial({ color: '#cfd8e1', roughness: 0.9, transparent: true })
  materials.push(slabMat)
  const slab = new THREE.Mesh(new THREE.BoxGeometry(BUILDING.width + 2, 0.25, BUILDING.depth + 2), slabMat)
  slab.position.y = 0.125
  slab.receiveShadow = castShadows
  group.add(slab)

  const wallPieces: THREE.BufferGeometry[] = []
  for (const room of ROOMS.filter((r) => r.floor === floor)) {
    const tileMat = new THREE.MeshStandardMaterial({ color: room.kind === 'corridor' ? '#eef2f6' : KIND_COLOUR[room.kind], roughness: 0.75, transparent: true })
    materials.push(tileMat)
    const tile = new THREE.Mesh(new THREE.BoxGeometry(room.w - 0.12, 0.14, room.h - 0.12), tileMat)
    tile.position.set(sx(room.x + room.w / 2), 0.32, sz(room.y + room.h / 2))
    tile.receiveShadow = castShadows
    tile.userData.roomId = room.id
    group.add(tile)
    if (room.kind !== 'corridor') tiles.push(tile)

    if (room.kind === 'corridor') continue
    const t = 0.2
    const h = 2.5
    const add = (cx: number, cz: number, w: number, d: number) => {
      const g = new THREE.BoxGeometry(w, h, d)
      g.translate(cx, 0.25 + h / 2, cz)
      wallPieces.push(g)
    }
    add(sx(room.x + room.w / 2), sz(room.y + t / 2), room.w, t)
    add(sx(room.x + room.w / 2), sz(room.y + room.h - t / 2), room.w, t)
    add(sx(room.x + t / 2), sz(room.y + room.h / 2), t, room.h)
    add(sx(room.x + room.w - t / 2), sz(room.y + room.h / 2), t, room.h)

    const div = document.createElement('div')
    div.textContent = labelText(room)
    div.style.cssText = 'font:600 12px system-ui,sans-serif;color:#13263a;background:rgba(255,255,255,0.85);padding:1px 5px;border-radius:5px;pointer-events:none;white-space:nowrap'
    const label = new CSS2DObject(div)
    label.position.set(sx(room.x + room.w / 2), 1.2, sz(room.y + room.h / 2))
    group.add(label)
    labels.push(label)
  }
  const wallMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, transparent: true, opacity: 0.92 })
  materials.push(wallMat)
  // One merged mesh for all walls on the floor keeps draw calls low on phones.
  const walls = new THREE.Mesh(mergeGeometries(wallPieces), wallMat)
  walls.castShadow = castShadows
  group.add(walls)
  return { group, materials, tiles, labels }
}

export function VariantB() {
  const hostRef = useRef<HTMLDivElement>(null)
  const [floor, setFloor] = useState<FloorName>('G')
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [view, setView] = useState<MapView>({ zoom: 0, pitch: 0, bearing: 0 })
  const [is3d, setIs3d] = useState(true)
  const api = useRef<{ rotate: (deg: number) => void; reset: () => void; setTopDown: (top: boolean) => void } | null>(null)
  const floorRef = useRef(floor)
  const selectedRef = useRef(selectedId)
  floorRef.current = floor
  selectedRef.current = selectedId

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    const wide = window.innerWidth > 700
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
    renderer.shadowMap.enabled = wide
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    host.appendChild(renderer.domElement)
    const labelRenderer = new CSS2DRenderer()
    labelRenderer.domElement.style.cssText = 'position:absolute;inset:0;pointer-events:none'
    host.appendChild(labelRenderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#eaf0f5')
    scene.add(new THREE.HemisphereLight('#ffffff', '#9fb0c0', 1.6))
    const sun = new THREE.DirectionalLight('#ffffff', 1.6)
    sun.position.set(30, 60, 25)
    sun.castShadow = wide
    sun.shadow.mapSize.set(2048, 2048)
    sun.shadow.intensity = 0.55
    Object.assign(sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45 })
    scene.add(sun)

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.ShadowMaterial({ opacity: 0.12 }))
    ground.rotation.x = -Math.PI / 2
    ground.receiveShadow = wide
    scene.add(ground)

    const floors = FLOORS.map((f) => buildFloor(f, wide))
    floors.forEach((fg) => scene.add(fg.group))

    const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 1000)
    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.maxPolarAngle = Math.PI / 2.15
    controls.minDistance = 15
    controls.maxDistance = 260
    const target = new THREE.Vector3(0, 0, 0)
    // Narrow portrait screens need the camera further back to fit the building.
    const home = () => HOME_OFFSET.clone().multiplyScalar(Math.max(1, 0.85 / (host.clientWidth / host.clientHeight)))
    camera.position.copy(home())
    controls.target.copy(target)

    let userMoved = false
    controls.addEventListener('start', () => (userMoved = true))
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = host
      if (!w || !h) return
      renderer.setSize(w, h)
      labelRenderer.setSize(w, h)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      if (!userMoved) camera.position.copy(controls.target).add(home())
    }
    const ro = new ResizeObserver(resize)
    ro.observe(host)
    resize()

    // Tap (not drag) to select a room on the current floor.
    const raycaster = new THREE.Raycaster()
    let down: { x: number; y: number } | null = null
    const onDown = (e: PointerEvent) => (down = { x: e.clientX, y: e.clientY })
    const onUp = (e: PointerEvent) => {
      if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) return
      const rect = renderer.domElement.getBoundingClientRect()
      const ndc = new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1)
      raycaster.setFromCamera(ndc, camera)
      const current = floors[FLOORS.indexOf(floorRef.current)]
      const hit = raycaster.intersectObjects(current.tiles, false)[0]
      setSelectedId(hit ? (hit.object.userData.roomId as number) : null)
    }
    renderer.domElement.addEventListener('pointerdown', onDown)
    renderer.domElement.addEventListener('pointerup', onUp)

    api.current = {
      rotate: (deg) => {
        const offset = camera.position.clone().sub(controls.target)
        offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(deg))
        camera.position.copy(controls.target).add(offset)
      },
      reset: () => camera.position.copy(controls.target).add(home()),
      setTopDown: (top) => camera.position.copy(controls.target).add(top ? new THREE.Vector3(0, home().length() * 0.9, 0.01) : home()),
    }

    let last = 0
    renderer.setAnimationLoop((now) => {
      const fi = FLOORS.indexOf(floorRef.current)
      floors.forEach((fg, i) => {
        const goalY = i * STOREY + (i > fi ? LIFT_APART : 0)
        fg.group.position.y += (goalY - fg.group.position.y) * 0.14
        const goalOpacity = i === fi ? 1 : GHOST
        for (const m of fg.materials) {
          const full = m === fg.materials[fg.materials.length - 1] ? 0.92 : 1
          m.opacity += (goalOpacity * full - m.opacity) * 0.14
          m.depthWrite = i === fi
        }
        for (const l of fg.labels) l.visible = i === fi
        for (const t of fg.tiles) {
          const sel = t.userData.roomId === selectedRef.current
          const mat = t.material as THREE.MeshStandardMaterial
          mat.emissive.set(sel ? '#ff5a36' : '#000000')
          mat.emissiveIntensity = sel ? 0.55 : 0
          t.position.y += ((sel ? 0.9 : 0.32) - t.position.y) * 0.2
        }
      })
      target.set(0, fi * STOREY, 0)
      const shift = target.clone().sub(controls.target).multiplyScalar(0.12)
      controls.target.add(shift)
      camera.position.add(shift)
      controls.update()
      renderer.render(scene, camera)
      labelRenderer.render(scene, camera)
      if (now - last > 200) {
        last = now
        const offset = camera.position.clone().sub(controls.target)
        const s = new THREE.Spherical().setFromVector3(offset)
        setView({ zoom: s.radius, pitch: 90 - THREE.MathUtils.radToDeg(s.phi), bearing: THREE.MathUtils.radToDeg(s.theta) })
      }
    })

    return () => {
      renderer.setAnimationLoop(null)
      ro.disconnect()
      controls.dispose()
      renderer.domElement.removeEventListener('pointerdown', onDown)
      renderer.domElement.removeEventListener('pointerup', onUp)
      renderer.dispose()
      host.innerHTML = ''
      api.current = null
    }
  }, [])

  const pick = (room: Room) => {
    setFloor(room.floor as FloorName)
    setSelectedId(room.id)
  }

  return (
    <ProductShell
      floor={floor}
      onFloor={(f) => {
        setSelectedId(null)
        setFloor(f)
      }}
      room={roomById(selectedId)}
      onCloseRoom={() => setSelectedId(null)}
      onPick={pick}
      controls={
        <ViewControls
          bearing={view.bearing}
          is3d={is3d}
          onRotate={(deg) => api.current?.rotate(deg)}
          onReset={() => {
            setIs3d(true)
            api.current?.reset()
          }}
          onToggle3d={() => {
            const next = !is3d
            setIs3d(next)
            api.current?.setTopDown(!next)
          }}
        />
      }
    >
      <div ref={hostRef} style={{ position: 'absolute', inset: 0 }} />
      <Hud variant={`B · ${name}`} floor={floor} selected={toSelected(roomById(selectedId))} view={view} corner="bottom-right" />
    </ProductShell>
  )
}
