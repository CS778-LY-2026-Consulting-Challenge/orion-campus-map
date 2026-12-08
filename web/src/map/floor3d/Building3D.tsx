// The 3D view of one building (#122, #123), built on variant D of prototype
// #120. The building is drawn as a three.js diorama (diorama/Diorama.ts) inside
// a MapLibre map, which keeps the camera, the gestures and the screen maths.
//
// - Whole building: the floors sit together under a roof.
// - Preview: pointing at the building (or a level in the floor switcher) takes
//   it apart, and the floor under the pointer stands out.
// - Inside: the camera moves in to one floor; the others stay as ghosts. Rooms
//   show their codes; a click on a room or facility selects it. Only a click on
//   an empty area, the back button or Esc returns to the whole building.
//
// The view opens on the whole building, with its floors together. From there the back
// button or Esc returns to the outdoor map (#126). Left drag pans, right drag
// orbits. Use one finger to pan and two to zoom and rotate. Arrow keys switch floors.
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import type { CampusMapProps, FacilityType, MapSelection } from '../../shared/types'
import { Icon } from '../../shared/brand'
import '../../theme/tokens.css'
import './building3d.css'
import { panBuilding, planPointAt, projector, roomFraming } from './camera'
import { facilityTypeIcons, markerState, markerStateLabels, stateCounts, type MarkerState } from './facilityState'
import { FloorSwitcher } from './FloorSwitcher'
import { pickAt } from './pick'
import { SceneControls } from './SceneControls'
import { Diorama } from './diorama/Diorama'
import { buildingBox, centreOf, ISLAND_MARGIN, islandBox, OVERVIEW } from './diorama/layout'
import type { TimeOfDay, Weather } from './diorama/atmosphere'
import { StateBadge, StateKey } from './StateKey'
import { makeFrame, type XY } from './frame'
import { PALETTE } from './palette'
import { SLAB, STOREY, buildScene, inPolygon, roomAt, type RoomPlan } from './scene'
import { BASE, floorForKey, floorPoses, floorUnder, type FloorPose } from './stack'
import { compactMarkers, minZoom, wheelZoomDelta } from './zoom'

const BACKGROUND = PALETTE.background
// The view inside a floor, turned from the building's own direction like the
// whole-building view (OVERVIEW, in diorama/layout.ts).
const INSIDE = { pitch: 50, bearing: -24 }
const COLLAPSE_DELAY = 120 // ms off the building before it closes up
/** How quickly the floors settle: a critically damped spring at this rate (per second) takes about 0.45 s. */
const SPRING = 11

/** One step of a critically damped spring: smooth to start, no overshoot, and it keeps its speed if the goal moves. */
function springStep(x: number, v: number, goal: number, dt: number): [number, number] {
  const w = SPRING
  const d = x - goal
  const e = Math.exp(-w * dt)
  const k = v + w * d
  return [goal + (d + k * dt) * e, (v - w * k * dt) * e]
}
const TILE_TOP = SLAB + 0.08
const DRAG_THRESHOLD = 4

const STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {},
  layers: [{ id: 'background', type: 'background', paint: { 'background-color': BACKGROUND } }],
}

// Keep the building clear of the back button, the title and the floor rail.
const padding = (el: HTMLElement) => {
  if (el.clientHeight >= el.clientWidth) {
    const controls = el.parentElement?.querySelector('.b3d-side')?.getBoundingClientRect()
    return { top: (controls?.bottom ?? 144) - el.getBoundingClientRect().top + 12, bottom: 28, left: 16, right: 16 }
  }
  if (el.clientHeight <= 560) return { top: 88, bottom: 76, left: 16, right: 16 }
  return el.clientWidth < 600 ? { top: 120, bottom: 30, left: 10, right: 76 } : { top: 100, bottom: 40, left: 40, right: 84 }
}

type Camera = { center: maplibregl.LngLatLike; zoom: number; pitch: number; bearing: number; elevation: number; padding?: Required<maplibregl.PaddingOptions> }
type Marker = {
  key: string; f: number; xy: XY; lift: number; text: string; area: number
  sub?: string; pinned?: boolean; matched?: boolean; wayfinding?: boolean; highlighted?: boolean
  /** The pin for a location picked for a new facility (#168). */
  pick?: boolean
  facility?: { id: string; type: FacilityType; state: MarkerState }
}

type Props = CampusMapProps & {
  selected: MapSelection
  /** The first 3D frame is ready to show. */
  onReady: () => void
  /** Leave the 3D view for the outdoor map (#126). */
  onClose: () => void
  /** Filter results per floor, by floor ID, shown on the floor rail (#160). */
  matchCounts?: Record<string, number>
  /** Open the facility type filter (#160); how many types are chosen. */
  onFilter?: () => void
  filterCount?: number
  /** The filter sheet is showing. */
  filterOpen?: boolean
  /** Start or stop adding a facility (#168): while adding, a tap on the floor picks its location. */
  onAddFacility?: () => void
  /** The add sheet is showing. */
  addOpen?: boolean
  /** Rooms that match the facility filter (#160), highlighted like matching facilities. */
  highlightedRoomIds?: string[]
  /** The place card or the filter sheet; it shows the map actions beside it. */
  renderPlaceDetails: (mapActions: ReactNode) => ReactNode
}

export function Building3D({ building, facilities, selected, onSelect, highlightedFacilityIds, pickingLocation, onPickLocation, onReady, onClose, renderPlaceDetails, matchCounts, onFilter, filterCount = 0, filterOpen = false, highlightedRoomIds, onAddFacility, addOpen = false }: Props) {
  const floors = useMemo(() => [...building.floors].sort((a, b) => a.order - b.order), [building])
  const count = floors.length
  const frame = useMemo(() => makeFrame(building.building.shape), [building])
  const scene = useMemo(() => buildScene(building, frame), [building, frame])

  const container = useRef<HTMLDivElement>(null)
  const entryFocus = useRef<HTMLButtonElement>(null)
  const [map, setMap] = useState<maplibregl.Map | null>(null)
  const dioramaRef = useRef<Diorama | null>(null)
  const [ready, setReady] = useState(false)
  useEffect(() => { if (ready) entryFocus.current?.focus() }, [ready])
  const [focus, setFocus] = useState<number | null>(null)
  const [inside, setInside] = useState(false)
  const [flat, setFlat] = useState(false)
  // A location picked for a new facility (#168), on floor `f`.
  const [picked, setPicked] = useState<{ f: number; xy: XY } | null>(null)
  const live = useRef({ focus, inside, flat, picking: pickingLocation })
  useLayoutEffect(() => {
    live.current = { focus, inside, flat, picking: pickingLocation }
  })
  // The view opens on the whole building, with its floors together.
  const poses = useRef<FloorPose[]>(floorPoses(count, null, false, false))
  const roof = useRef(1)
  const fitZoom = useRef(17.5)
  const planZoom = useRef(18)
  // A floor opens a little closer than the whole building, so the floor fills the screen.
  const floorZoom = useRef(18)
  const reduced = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])

  // ------------------------------------------------------------ the map
  useEffect(() => {
    if (!container.current) return
    const m = new maplibregl.Map({
      container: container.current,
      style: STYLE,
      center: frame.toMap([0, 0]),
      zoom: 17,
      ...OVERVIEW,
      maxPitch: 80,
      attributionControl: false,
      canvasContextAttributes: { antialias: true },
      // Phones with 3x screens draw 2.25 times the pixels for little visible gain.
      pixelRatio: Math.min(window.devicePixelRatio, 2),
      // The handlers below pan and orbit on the raised building plane.
      dragPan: false,
      dragRotate: false,
      keyboard: false,
      doubleClickZoom: false,
      boxZoom: false,
      // The wheel zooms towards what is under the pointer (see onWheel below).
      scrollZoom: false,
    })
    m.on('load', () => {
      m.setCenterClampedToGround(false)
      // The building, its island and the weather, drawn by three.js with the map's camera.
      const diorama = new Diorama({ scene, frame, count, name: building.building.name, code: building.building.code })
      m.addLayer(diorama.layer())
      dioramaRef.current = diorama
      setMap(m)
    })
    return () => {
      m.remove()
      dioramaRef.current = null
      setMap(null)
      setReady(false)
    }
  }, [frame, scene, count, building.building.name, building.building.code])

  // ------------------------------------------------------------ camera
  const bounds = frame.bounds
  const own = useMemo(() => buildingBox(scene.outlines[0]), [scene])
  const isle = useMemo(() => islandBox(own), [own])
  const turned = (own.angle * 180) / Math.PI
  // The island reaches further in front, so the whole-building view centres on the island and a floor on the building.
  const centre = frame.toMap(centreOf(own))
  const islandCentre = frame.toMap(centreOf(isle))
  const overviewCam = (): Camera => ({ center: islandCentre, zoom: fitZoom.current, pitch: OVERVIEW.pitch, bearing: OVERVIEW.bearing - turned, elevation: BASE + (count * STOREY) / 2 })
  const insideCam = (f: number): Camera => ({
    center: centre, pitch: INSIDE.pitch, bearing: INSIDE.bearing - turned, elevation: floorPoses(count, f, true, false)[f].o + 1,
    zoom: floorZoom.current,
  })
  const planCam = (f: number): Camera => ({ center: centre, zoom: planZoom.current, pitch: 0, bearing: 0, elevation: floorPoses(count, f, true, true)[f].o })

  // easeTo leaves the centre's height alone, and changing the height during an
  // easeTo stops it, so the camera is animated here with jumpTo (#120).
  const cameraRaf = useRef(0)
  /** The wheel's zoom, eased over a few frames (see onWheel). */
  const wheelRaf = useRef(0)
  const moveTo = (cam: Camera, duration: number) => {
    if (!map) return
    cancelAnimationFrame(wheelRaf.current)
    wheelRaf.current = 0
    const from = { c: map.getCenter(), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing(), elevation: map.getCenterElevation() }
    const to = maplibregl.LngLat.convert(cam.center)
    const turn = ((cam.bearing - from.bearing + 540) % 360) - 180 // the short way round
    const fromPadding = map.getPadding()
    const toPadding = cam.padding ?? padding(map.getContainer())
    const start = performance.now()
    const lerp = (a: number, b: number, k: number) => a + (b - a) * k
    cancelAnimationFrame(cameraRaf.current)
    const tick = () => {
      const t = reduced ? 1 : Math.min(1, (performance.now() - start) / duration)
      const k = 1 - (1 - t) ** 3
      map.jumpTo({
        center: [lerp(from.c.lng, to.lng, k), lerp(from.c.lat, to.lat, k)],
        zoom: lerp(from.zoom, cam.zoom, k), pitch: lerp(from.pitch, cam.pitch, k), bearing: from.bearing + turn * k,
        elevation: lerp(from.elevation, cam.elevation, k),
        padding: {
          top: lerp(fromPadding.top ?? 0, toPadding.top, k), right: lerp(fromPadding.right ?? 0, toPadding.right, k),
          bottom: lerp(fromPadding.bottom ?? 0, toPadding.bottom, k), left: lerp(fromPadding.left ?? 0, toPadding.left, k),
        },
      })
      if (t < 1) cameraRaf.current = requestAnimationFrame(tick)
    }
    tick()
  }

  // First camera: the whole building, its floors together.
  useEffect(() => {
    if (!map) return
    const el = map.getContainer()
    const box: [maplibregl.LngLatLike, maplibregl.LngLatLike] = [frame.toMap([bounds.minX, bounds.minY]), frame.toMap([bounds.maxX, bounds.maxY])]
    // Sizes are measured as if the box were square to north, seen from the views' turn
    // relative to it, which is how the turned box is seen.
    const span = ({ hx, hy }: { hx: number; hy: number }): [maplibregl.LngLatLike, maplibregl.LngLatLike] => [frame.toMap([-hx, -hy]), frame.toMap([hx, hy])]
    // The whole island fits on screen. A floor opens closer, sized by the building.
    const fit = map.cameraForBounds(span(isle), { padding: padding(el), ...OVERVIEW })?.zoom ?? 17
    const buildingFit = map.cameraForBounds(span(own), { padding: padding(el), ...OVERVIEW })?.zoom ?? 17.5
    // A little closer than a strict fit: the sky above the island is empty, so the island can fill more of the screen.
    fitZoom.current = fit + (el.clientWidth < 600 ? 0.1 : 0.3)
    floorZoom.current = buildingFit + (el.clientWidth < 600 ? 0.5 : 0.3)
    planZoom.current = map.cameraForBounds(box, { padding: padding(el), bearing: 0, pitch: 0 })?.zoom ?? 18
    map.setMinZoom(fitZoom.current - 1.5)
    map.setMaxZoom(fitZoom.current + 5)
    map.jumpTo({ ...overviewCam(), padding: padding(el) })
    // The diorama is built before the map loads, so the first frame already shows it.
    const showFirstFrame = () => {
      setReady(true)
      onReady()
    }
    map.once('render', showFirstFrame)
    return () => { map.off('render', showFirstFrame) }
    // Runs once per map. The map is rebuilt when the building changes, so the
    // frame and the cameras are always this building's.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map])

  // Inside a floor, zooming out stops a little past the whole floor (#156):
  // further out the floor is too small to read. The limit is raised only once
  // the camera has reached it, so it never cuts short the move into a floor.
  useEffect(() => {
    if (!map) return
    const limit = minZoom({
      inside: inside && focus !== null, flat,
      buildingZoom: fitZoom.current, floorZoom: floorZoom.current, planZoom: planZoom.current,
    })
    let set = map.getMinZoom()
    const apply = () => {
      const next = Math.min(limit, map.getZoom())
      if (next === set) return
      set = next
      map.setMinZoom(next)
    }
    apply()
    map.on('zoom', apply)
    return () => {
      map.off('zoom', apply)
    }
  }, [map, inside, focus, flat])

  useEffect(() => {
    if (!map) return
    if (flat) {
      map.touchZoomRotate.disableRotation()
      map.touchPitch.disable()
    } else {
      map.touchZoomRotate.enableRotation()
      map.touchPitch.enable()
    }
    // Enabling rotation resets its anchor. Keep both touch gestures centred on the building.
    map.touchZoomRotate.enable({ around: 'center' })
  }, [map, flat])

  // ------------------------------------------------------------ floors
  const floorRaf = useRef(0)
  // Each floor's height and opacity, and the roof, move on springs that keep their speed
  // when the goal changes mid-move, so a quick hover in and out stays smooth.
  const speeds = useRef<{ o: number; a: number }[]>([])
  const roofSpeed = useRef(0)
  useEffect(() => {
    if (!map) return
    const goal = floorPoses(count, focus, inside, flat)
    const roofGoal = focus === null ? 1 : 0
    let last = performance.now()
    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      let moving = false
      const spring = (from: number, to: number, speed: number, snap: number): [number, number] => {
        if (reduced) return [to, 0]
        const [x, v] = springStep(from, speed, to, dt)
        if (Math.abs(to - x) < snap && Math.abs(v) < snap * 4) return [to, 0]
        moving = true
        return [x, v]
      }
      poses.current.forEach((pose, f) => {
        const sp = speeds.current[f] ?? { o: 0, a: 0 }
        const [o, vo] = spring(pose.o, goal[f].o, sp.o, 0.01)
        const [a, va] = spring(pose.a, goal[f].a, sp.a, 0.002)
        poses.current[f] = { o, a }
        speeds.current[f] = { o: vo, a: va }
      })
      const [r, vr] = spring(roof.current, roofGoal, roofSpeed.current, 0.002)
      roof.current = r
      roofSpeed.current = vr
      dioramaRef.current?.setFloors(poses.current, r, { focus, inside, flat })
      if (moving) floorRaf.current = requestAnimationFrame(step)
    }
    cancelAnimationFrame(floorRaf.current)
    step(last)
    return () => cancelAnimationFrame(floorRaf.current)
  }, [map, count, focus, inside, flat, reduced])

  // ------------------------------------------------------------ selection
  const shownRoom = useRef<string | null>(null)
  useEffect(() => {
    if (!map) return
    const room = selected?.kind === 'room' ? selected.id : null
    if (room === shownRoom.current) return
    dioramaRef.current?.setSelected(room)
    shownRoom.current = room
  }, [map, selected])

  // Rooms that match the facility filter (#160).
  const matchedRooms = useMemo(() => new Set(highlightedRoomIds), [highlightedRoomIds])
  // While the filter is on, matching rooms are yellow and the others fade, as in the #94 design.
  const filtering = highlightedRoomIds !== undefined && highlightedRoomIds.length > 0
  useEffect(() => {
    if (!map) return
    dioramaRef.current?.setMatched(matchedRooms, filtering)
  }, [map, matchedRooms, filtering])

  // ------------------------------------------------------------ time and weather
  const [time, setTime] = useState<TimeOfDay>('day')
  const [weather, setWeather] = useState<Weather>('clear')
  useEffect(() => {
    if (!map) return
    dioramaRef.current?.setAtmosphere(time, weather)
  }, [map, time, weather])

  // A place chosen outside the map, such as a filter result (#160), can be on
  // another floor: go in to that floor and keep it selected.
  const floorOf = useMemo(() => new Map(floors.map((fl, i) => [fl.id, i])), [floors])
  const selectedFloor = useMemo(() => {
    if (!selected) return null
    const floorId = selected.kind === 'room'
      ? building.rooms.find((r) => r.id === selected.id)?.floorId
      : facilities.find((x) => x.id === selected.id)?.floorId
    return floorId === undefined ? null : floorOf.get(floorId) ?? null
  }, [selected, building, facilities, floorOf])
  useEffect(() => {
    const { inside: isInside, focus: f, flat: isFlat } = live.current
    if (!map || selectedFloor === null || (isInside && selectedFloor === f)) return
    setFocus(selectedFloor)
    setInside(true)
    moveTo(isFlat ? planCam(selectedFloor) : insideCam(selectedFloor), 900)
    // Runs when the selected place's floor changes; the camera helpers are this render's.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, selectedFloor])

  // A pin on a floor the student has left is no longer the place being added:
  // drop it, and tell the app so its sheet asks again.
  const clearPick = () => {
    if (!picked) return
    setPicked(null)
    onPickLocation(null)
  }
  const enter = (f: number) => {
    if (picked?.f !== f) clearPick()
    onSelect(null)
    setFocus(f)
    setInside(true)
    moveTo(live.current.flat ? planCam(f) : insideCam(f), 900)
  }
  const back = () => {
    clearPick()
    onSelect(null)
    setInside(false)
    setFlat(false)
    setFocus(null)
    moveTo(overviewCam(), 900)
  }
  const preview = (f: number | null) => {
    if (!live.current.inside) setFocus(f)
  }
  // The rail's arrows move like the arrow keys.
  const step = (dir: 'up' | 'down') => {
    const next = floorForKey(dir === 'up' ? 'ArrowUp' : 'ArrowDown', focus, count)
    if (next === null || next === focus) return
    if (inside) enter(next)
    else preview(next)
  }
  const toggleFlat = () => {
    if (focus === null) return
    setFlat(!flat)
    moveTo(flat ? insideCam(focus) : planCam(focus), 700)
  }
  const resetView = () => {
    if (!inside || focus === null) moveTo(overviewCam(), 450)
    else moveTo(flat ? planCam(focus) : insideCam(focus), 450)
  }
  const pendingRoom = useRef<RoomPlan | null>(null)
  const select = (selection: MapSelection) => {
    cancelAnimationFrame(cameraRaf.current)
    onSelect(selection)
  }
  const selectRoom = (room: RoomPlan) => {
    pendingRoom.current = room
    select({ kind: 'room', id: room.id })
  }
  // While the app's add form is open, a tap on the floor in view places a pin
  // there and sends the floor, the room and the position (#168). The building
  // data has no hidden floors, so they can never be picked.
  const pick = (f: number, p: XY) => {
    const at = pickAt(scene, f, p)
    if (!at) return
    setPicked({ f, xy: p })
    // A real position, so a facility saved here shows on this spot again (toMap is only where it is drawn).
    onPickLocation({ floorId: floors[f].id, roomId: at.roomId, point: frame.toLngLat(p) })
  }
  const shownPick = pickingLocation ? picked : null
  // A pin from an earlier form does not come back when the form opens again.
  const [wasPicking, setWasPicking] = useState(pickingLocation)
  if (wasPicking !== pickingLocation) {
    setWasPicking(pickingLocation)
    if (!pickingLocation) setPicked(null)
  }
  // The place card and the filter sheet start below the header and, when it sits
  // above the map, the floor rail. The header grows with the state key (#157),
  // so its real height is kept in a CSS variable.
  const shell = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLElement>(null)
  const side = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = shell.current, header = bar.current, controls = side.current
    if (!el || !header || !controls) return
    const measure = () => {
      const rail = controls.getBoundingClientRect()
      const railAbove = rail.width > rail.height
      const bottom = Math.max(header.getBoundingClientRect().bottom, railAbove ? rail.bottom : 0)
      el.style.setProperty('--b3d-overlay-top', `${Math.ceil(bottom) + 12}px`)
    }
    const observer = new ResizeObserver(measure)
    for (const box of [el, header, controls]) observer.observe(box)
    return () => observer.disconnect()
  }, [])
  // The map's event handlers are added once and call the latest versions.
  const actions = useRef({ enter, back, preview, select, selectRoom, pick, onClose })
  useLayoutEffect(() => {
    actions.current = { enter, back, preview, select, selectRoom, pick, onClose }
    const room = pendingRoom.current
    pendingRoom.current = null
    if (!map || !room || selected?.kind !== 'room' || selected.id !== room.id) return

    // The card now has its final size, so the room can be framed in the visible map.
    const openZoom = flat ? planCam(room.f).zoom : insideCam(room.f).zoom
    moveTo({
      ...roomFraming(map, frame, room, openZoom + 1.5),
      bearing: map.getBearing(),
      pitch: map.getPitch(),
      elevation: floorPoses(count, room.f, true, flat)[room.f].o + TILE_TOP,
    }, 500)
  })

  // ------------------------------------------------------------ pointer and keys
  const suppressPointerClick = useRef(false)
  useEffect(() => {
    if (!map) return
    const surface = map.getCanvasContainer()
    const level = (f: number) => poses.current[f].o + TILE_TOP

    // Let MapLibre handle two-finger gestures. A drag must never become a room tap.
    const pointers = new Set<number>()
    let drag: { id: number; x: number; y: number; rotate: boolean; moved: boolean } | null = null
    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.button !== 2) return
      if (pointers.size === 0) suppressPointerClick.current = false
      pointers.add(e.pointerId)
      if (pointers.size > 1) {
        drag = null
        suppressPointerClick.current = true
        map.getCanvas().style.cursor = ''
        cancelAnimationFrame(cameraRaf.current)
        return
      }
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, rotate: e.button === 2, moved: false }
    }
    const onDrag = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return
      const dx = e.clientX - drag.x
      const dy = e.clientY - drag.y
      if (!drag.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return
      if (!drag.moved) {
        suppressPointerClick.current = true
        hover(null)
        cancelCollapse()
        clearTimeout(recheck)
        map.getCanvas().style.cursor = 'grabbing'
      }
      drag = { ...drag, x: e.clientX, y: e.clientY, moved: true }
      cancelAnimationFrame(cameraRaf.current)
      if (!drag.rotate) {
        panBuilding(map, frame, dx, dy)
      } else if (!live.current.flat) {
        const pitch = Math.min(75, Math.max(0, map.getPitch() - dy * 0.3))
        map.jumpTo({ bearing: map.getBearing() - dx * 0.4, pitch })
      }
    }
    const onUp = (e: PointerEvent) => {
      pointers.delete(e.pointerId)
      if (drag?.id !== e.pointerId) return
      if (drag.moved) map.getCanvas().style.cursor = ''
      drag = null
    }
    const onBlur = () => {
      pointers.clear()
      drag = null
      map.getCanvas().style.cursor = ''
    }
    const onContextMenu = (e: MouseEvent) => e.preventDefault()

    // The wheel zooms towards what is under the pointer: a tree's crown, a floor of the
    // building, or the island's ground, and keeps it under the pointer as the view closes in.
    // (MapLibre's own wheel zoom holds a point on the ground, far below the raised building, so
    // the view slid sideways; zooming on the centre instead pulled the view into the building
    // whatever the pointer was on.)
    type Anchor = { px: { x: number; y: number }; plan: XY; alt: number }
    let wheelGoal = 0
    let anchor: Anchor | null = null
    const { minX, minY, maxX, maxY } = frame.bounds
    const anchorAt = (px: { x: number; y: number }): Anchor | null => {
      const { inside: isInside, focus: f } = live.current
      const point = new maplibregl.Point(px.x, px.y)
      const target = isInside && f !== null ? { floor: f, tree: false } : overviewTarget(point, f)
      const tree = target.tree ? dioramaRef.current?.treePointAt(px.x, px.y) : null
      if (tree) return { px, plan: tree.plan, alt: tree.alt }
      const under = target.floor
      const alt = under !== null ? level(under) : poses.current[0].o
      const plan = planPointAt(map, frame, px, alt)
      return plan ? { px, plan, alt } : null
    }
    // Move the view sideways so the anchor is back under the pointer, staying over the island.
    const keepUnder = (a: Anchor) => {
      const now = planPointAt(map, frame, a.px, a.alt)
      const centre = planPointAt(map, frame, map.transform.centerPoint, map.getCenterElevation())
      if (!now || !centre) return
      const x = Math.max(minX - ISLAND_MARGIN, Math.min(maxX + ISLAND_MARGIN, centre[0] + a.plan[0] - now[0]))
      const y = Math.max(minY - ISLAND_MARGIN, Math.min(maxY + ISLAND_MARGIN, centre[1] + a.plan[1] - now[1]))
      map.jumpTo({ center: frame.toMap([x, y]) })
    }
    const stepWheel = () => {
      wheelRaf.current = 0
      const z = map.getZoom()
      const next = Math.abs(wheelGoal - z) < 0.003 ? wheelGoal : z + (wheelGoal - z) * 0.3
      map.jumpTo({ zoom: next })
      if (anchor) keepUnder(anchor)
      // Done, or stopped by a zoom limit.
      if (next === wheelGoal || Math.abs(map.getZoom() - next) > 0.001) return
      wheelRaf.current = requestAnimationFrame(stepWheel)
    }
    const onWheel = (e: WheelEvent) => {
      e.preventDefault()
      cancelAnimationFrame(cameraRaf.current)
      const rect = surface.getBoundingClientRect()
      const px = { x: e.clientX - rect.left, y: e.clientY - rect.top }
      const from = wheelRaf.current ? wheelGoal : map.getZoom()
      wheelGoal = Math.max(map.getMinZoom(), Math.min(map.getMaxZoom(), from + wheelZoomDelta(e)))
      anchor = anchorAt(px)
      if (!wheelRaf.current) wheelRaf.current = requestAnimationFrame(stepWheel)
    }

    let collapse = 0
    let recheck = 0
    const cancelCollapse = () => {
      clearTimeout(collapse)
      collapse = 0
    }
    let hovered: string | null = null
    const hover = (id: string | null) => {
      if (id === hovered) return
      hovered = id
      dioramaRef.current?.setHover(id)
      map.getCanvas().style.cursor = id === null || live.current.picking ? '' : 'pointer'
    }
    const floorAt = (pt: maplibregl.Point, f: number | null) => floorUnder((alt) => planPointAt(map, frame, pt, alt), scene.outlines, count, f)
    const roomUnder = (pt: maplibregl.Point, f: number) => {
      const p = planPointAt(map, frame, pt, level(f))
      return p && roomAt(scene.rooms, f, p)
    }

    // What the pointer is on in the whole-building view: a floor, or a tree. A tree standing
    // between the camera and the building takes the pointer, so hovering it does not open the
    // floors behind it and tapping it shakes it rather than going into a floor.
    const overviewTarget = (pt: maplibregl.Point, f: number | null): { floor: number | null; tree: boolean } => {
      const floor = floorAt(pt, f)
      const diorama = dioramaRef.current
      const tree = diorama?.treePointAt(pt.x, pt.y)
      if (!diorama || !tree) return { floor, tree: false }
      if (floor === null) return { floor: null, tree: true }
      const onFloor = planPointAt(map, frame, pt, level(floor))
      const treeNearer = !onFloor || tree.distance < diorama.distanceFromEye(onFloor, level(floor))
      return treeNearer ? { floor: null, tree: true } : { floor, tree: false }
    }

    const onMove = (e: maplibregl.MapMouseEvent) => {
      if (drag?.moved || pointers.size > 1) return
      const { inside: isInside, focus: f } = live.current
      if (isInside && f !== null) {
        hover(roomUnder(e.point, f)?.id ?? null)
        return
      }
      const { floor: under, tree } = overviewTarget(e.point, f)
      map.getCanvas().style.cursor = under !== null || tree ? 'pointer' : ''
      if (under === null) {
        if (f !== null && !collapse) collapse = window.setTimeout(() => { collapse = 0; actions.current.preview(null) }, COLLAPSE_DELAY)
        return
      }
      cancelCollapse()
      if (under !== f) actions.current.preview(under)
      // The building comes apart when the first floor is previewed, which moves
      // the floors under a still pointer: look again once it has settled.
      if (f === null) {
        clearTimeout(recheck)
        recheck = window.setTimeout(() => {
          const now = live.current
          const again = now.inside ? null : overviewTarget(e.point, now.focus).floor
          if (again !== null && again !== now.focus) actions.current.preview(again)
        }, 600)
      }
    }

    // Off the map onto the floor rail the preview stays, so a floor can be picked there;
    // anywhere else, such as the time and weather buttons, the building closes up.
    const onLeave = (e: maplibregl.MapMouseEvent) => {
      clearTimeout(recheck)
      const to = (e.originalEvent as MouseEvent).relatedTarget
      if (to instanceof Element && to.closest('.b3d-side')) {
        cancelCollapse()
        return
      }
      const { inside: isInside, focus: f } = live.current
      if (!isInside && f !== null && !collapse) collapse = window.setTimeout(() => { collapse = 0; actions.current.preview(null) }, COLLAPSE_DELAY)
    }

    const onClick = (e: maplibregl.MapMouseEvent) => {
      if (suppressPointerClick.current) return
      const target = e.originalEvent.target
      if (target instanceof Element && target.closest('.b3d-facility')) return
      const { inside: isInside, focus: f } = live.current
      if (!isInside || f === null) {
        cancelCollapse()
        const { floor: under, tree } = overviewTarget(e.point, f)
        // A mouse has already previewed by hovering, so a click goes in. On
        // touch the first tap previews and a second tap on it goes in.
        const touch = (e.originalEvent as PointerEvent).pointerType === 'touch'
        if (under === null) {
          actions.current.preview(null)
          if (tree) dioramaRef.current?.shakeTreeAt(e.point.x, e.point.y)
        } else if (under === f || !touch) actions.current.enter(under)
        else actions.current.preview(under)
        return
      }
      if (live.current.picking) {
        const p = planPointAt(map, frame, e.point, level(f))
        if (p) actions.current.pick(f, p)
        return
      }
      const room = roomUnder(e.point, f)
      if (room) {
        actions.current.selectRoom(room)
        return
      }
      // A click on any floor in view clears the selection; empty space goes back.
      const onFloor = poses.current.some((pose, i) => {
        if (pose.a <= 0.01) return false
        const p = planPointAt(map, frame, e.point, pose.o + SLAB)
        return p !== null && scene.outlines[i].some((poly) => inPolygon(p, poly))
      })
      if (onFloor) actions.current.select(null)
      else actions.current.back()
    }

    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable="true"]')) return
      const { inside: isInside, focus: f } = live.current
      const next = floorForKey(e.key, f, count)
      if (next !== null) {
        e.preventDefault()
        if (isInside) actions.current.enter(next)
        else actions.current.preview(next)
      } else if (e.key === 'Enter' && !isInside && f !== null && target?.tagName !== 'BUTTON') {
        actions.current.enter(f)
      } else if (e.key === 'Enter' && isInside && f !== null && live.current.picking && target?.tagName !== 'BUTTON') {
        // Without a pointer, Enter places the pin at the centre of the view.
        const canvas = map.getCanvas()
        const p = planPointAt(map, frame, { x: canvas.clientWidth / 2, y: canvas.clientHeight / 2 }, level(f))
        if (p) actions.current.pick(f, p)
      } else if (e.key === 'Escape' && (isInside || f !== null)) {
        actions.current.back()
      } else if (e.key === 'Escape') {
        actions.current.onClose()
      }
    }

    surface.addEventListener('pointerdown', onDown)
    surface.addEventListener('contextmenu', onContextMenu)
    surface.addEventListener('wheel', onWheel, { passive: false, capture: true })
    window.addEventListener('pointermove', onDrag)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    window.addEventListener('blur', onBlur)
    map.on('mousemove', onMove)
    map.on('mouseout', onLeave)
    map.on('click', onClick)
    window.addEventListener('keydown', onKey)
    return () => {
      cancelAnimationFrame(cameraRaf.current)
      cancelAnimationFrame(wheelRaf.current)
      wheelRaf.current = 0
      cancelCollapse()
      clearTimeout(recheck)
      surface.removeEventListener('pointerdown', onDown)
      surface.removeEventListener('contextmenu', onContextMenu)
      surface.removeEventListener('wheel', onWheel, true)
      window.removeEventListener('pointermove', onDrag)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
      window.removeEventListener('blur', onBlur)
      map.off('mousemove', onMove)
      map.off('mouseout', onLeave)
      map.off('click', onClick)
      window.removeEventListener('keydown', onKey)
    }
  }, [map, frame, scene, count])

  // ------------------------------------------------------------ labels and markers
  // Drawn as HTML at the floor's height: MapLibre's own labels stay on the ground.
  const highlighted = useMemo(() => new Set(highlightedFacilityIds), [highlightedFacilityIds])
  const floorIndex = useMemo(() => new Map(floors.map((f, i) => [f.id, i])), [floors])
  const selectedRoomId = selected?.kind === 'room' ? selected.id : null
  const markers = useMemo((): Marker[] => {
    if (!inside || focus === null) return []
    const rooms = scene.rooms
      .filter((r) => r.f === focus && (r.label || r.name))
      // Name over code (#212); just the code when the name adds nothing.
      .map((r): Marker => ({
        key: `r:${r.id}`, f: r.f, xy: r.point, lift: 1.4, text: r.name ?? r.label ?? '', area: r.area,
        sub: r.name ? r.code ?? undefined : undefined,
        pinned: r.id === selectedRoomId,
        matched: matchedRooms.has(r.id),
        wayfinding: r.kind === 'toilet' || r.kind === 'lift' || r.kind === 'stairs',
      }))
    const facs = facilities
      .filter((x) => floorIndex.get(x.floorId) === focus)
      .map((x): Marker => ({
        key: `f:${x.id}`, f: focus, xy: frame.toLocal(x.point), lift: 2.2, text: x.name, area: Infinity,
        highlighted: highlighted.has(x.id), facility: { id: x.id, type: x.type, state: markerState(x.state) },
      }))
    // Facilities and the selected room stay visible. Rooms that match the filter come next;
    // on selection, wayfinding labels come before other rooms.
    const rank = (marker: Marker) => marker.pick ? 5 : marker.facility ? 4 : marker.pinned ? 3 : marker.matched ? 2 : selectedRoomId !== null && marker.wayfinding ? 1 : 0
    // The pin stands on the floor, so its tip marks the picked spot.
    const pin: Marker[] = shownPick?.f === focus
      ? [{ key: 'pick', f: focus, xy: shownPick.xy, lift: TILE_TOP, text: 'New facility', area: Infinity, pinned: true, pick: true }]
      : []
    return [...pin, ...facs, ...rooms].sort((a, b) => rank(b) - rank(a) || b.area - a.area)
  }, [inside, focus, scene, facilities, floorIndex, frame, highlighted, selectedRoomId, matchedRooms, shownPick])

  const markerEls = useRef(new Map<string, HTMLElement>())
  const markerLayer = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!map) return
    // Label sizes change only when markers switch to compact dots, so each is
    // measured once per look. Reading a size right after moving another label
    // makes the browser lay the page out again, once per label per frame.
    const sizes = new Map<string, { w: number; h: number }>()
    let compact: boolean | null = null
    const place = () => {
      // Zoomed out, facility markers shrink to state dots (#156).
      const nowCompact = compactMarkers(map.getZoom(), { flat: live.current.flat, floorZoom: floorZoom.current, planZoom: planZoom.current })
      if (nowCompact !== compact) {
        compact = nowCompact
        markerLayer.current?.classList.toggle('is-compact', compact)
        sizes.clear()
      }
      // All reads first, then all writes.
      const els = markers.flatMap((mk) => {
        const el = markerEls.current.get(mk.key)
        if (!el) return []
        const size = sizes.get(mk.key) ?? { w: el.offsetWidth / 2, h: el.offsetHeight / 2 }
        sizes.set(mk.key, size)
        return [{ mk, el, size }]
      })
      const project = projector(map, frame)
      const placed: { l: number; t: number; r: number; b: number }[] = []
      for (const { mk, el, size: { w, h } } of els) {
        const p = project(mk.xy, poses.current[mk.f].o + mk.lift)
        const box = { l: p.x - w, t: p.y - h, r: p.x + w, b: p.y + h }
        // Facilities are never hidden, so each one can be tapped and reached by keyboard (#156).
        const clash = !mk.pinned && !mk.facility && placed.some((q) => box.l < q.r && box.r > q.l && box.t < q.b && box.b > q.t)
        // Markers grow through --marker-scale inside this transform: a separate CSS
        // scale would also scale this position and push the marker off its place.
        el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%) scale(var(--marker-scale, 1))`
        el.style.visibility = clash ? 'hidden' : 'visible'
        if (!clash) placed.push(box)
      }
    }
    map.on('render', place)
    place()
    return () => {
      map.off('render', place)
    }
  }, [map, frame, markers])

  // How many facilities on the floor in view show each state, for the key (#157).
  const floorStates = useMemo(
    () => (focus === null ? [] : stateCounts(facilities.filter((x) => floorIndex.get(x.floorId) === focus).map((x) => x.state))),
    [facilities, floorIndex, focus],
  )

  // Floors holding a highlighted facility, marked in the floor switcher.
  const highlightedFloors = useMemo(
    () => new Set(facilities.filter((x) => highlighted.has(x.id)).map((x) => floorIndex.get(x.floorId))),
    [facilities, highlighted, floorIndex],
  )

  const current = focus === null ? null : floors[focus]
  const mapActions = (
    <div className="b3d-map-actions" role="group" aria-label="Map controls">
      {onAddFacility && (
        <button type="button" className={`b3d-add${addOpen ? ' is-active' : ''}`} onClick={onAddFacility} aria-expanded={addOpen}
          aria-label="Add a facility" title="Add a facility">
          <Icon name="add" size={22} />
        </button>
      )}
      {onFilter && (
        <button type="button" className={`b3d-filter${filterCount ? ' is-active' : ''}`} onClick={onFilter} aria-expanded={filterOpen}
          aria-label={filterCount ? `Filter facility types, ${filterCount} chosen` : 'Filter facility types'} title="Filter facility types">
          <Icon name="filter" size={22} />
          {filterCount > 0 && <span className="b3d-filter-count" aria-hidden="true">{filterCount}</span>}
        </button>
      )}
      <button type="button" className="b3d-reset" onClick={resetView} aria-label="Reset view" title="Reset view">
        <Icon name="locate" size={22} />
      </button>
      {inside && (
        <button type="button" className="b3d-flat" onClick={toggleFlat} aria-label={flat ? 'Show the 3D view' : 'Show the floor plan'} title={flat ? 'Show the 3D view' : 'Show the floor plan'}>
          {flat ? '3D' : '2D'}
        </button>
      )}
    </div>
  )
  return (
    <div ref={shell} className="b3d" style={{ background: BACKGROUND }}>
      {/* The header and the floor rail come before the map, so Tab reaches them before the markers on the floor (#230). */}
      <header ref={bar} className="b3d-bar">
        {inside && current ? (
          <button ref={entryFocus} type="button" className="b3d-back" onClick={back} aria-label="Back to all levels" title="Back to all levels (Esc)">
            <Icon name="back" size={20} />
            All floors
          </button>
        ) : (
          <button ref={entryFocus} type="button" className="b3d-back" onClick={onClose} aria-label="Back to the campus map" title="Back to the campus map (Esc)">
            <Icon name="back" size={20} />
            Campus map
          </button>
        )}
        <div className="b3d-title" aria-live="polite">
          <span>{building.building.name}</span>
          <strong>{current ? `Floor ${current.name}` : 'All floors'}</strong>
          {!inside && <small>{current ? 'Click or tap again to go in' : 'Choose a floor'}</small>}
          {inside && pickingLocation && <small>{shownPick?.f === focus ? 'Pin placed. Tap again to move it' : 'Tap the floor to place the facility'}</small>}
        </div>
        {/* The key stays on floors with no facilities, so the states can always be looked up. */}
        {inside && current && <StateKey counts={floorStates} />}
      </header>

      <div ref={side} className="b3d-side">
        <FloorSwitcher
          names={floors.map((f) => f.name)}
          focus={focus}
          inside={inside}
          marked={highlightedFloors}
          onPreview={preview}
          onEnter={(f) => (inside && f === focus ? undefined : enter(f))}
          onStep={step}
          counts={matchCounts && floors.map((fl) => matchCounts[fl.id] ?? 0)}
        />
        {mapActions}
      </div>

      <div ref={container} className={pickingLocation ? 'b3d-map is-picking' : 'b3d-map'} style={{ opacity: ready ? 1 : 0 }} />
      {/* MapLibre counts touches that start inside its canvas container. */}
      {map && createPortal(
        <div ref={markerLayer} className={`b3d-markers${selectedRoomId === null ? '' : ' has-selected-room'}${pickingLocation ? ' is-picking' : ''}`}>
          {markers.map((mk) => {
            const ref = (el: HTMLElement | null) => {
              if (el) markerEls.current.set(mk.key, el)
              else markerEls.current.delete(mk.key)
            }
            if (mk.pick) {
              return (
                <div key={mk.key} ref={ref} className="b3d-pick" aria-hidden="true">
                  <Icon name="present" size={26} />
                </div>
              )
            }
            if (!mk.facility) {
              const className = `b3d-label${mk.pinned ? ' is-selected' : ''}${mk.matched ? ' is-match' : ''}${mk.wayfinding ? ' is-wayfinding' : ''}`
              return (
                <div key={mk.key} ref={ref} className={className} aria-hidden="true">
                  <strong>{mk.text}</strong>
                  {mk.sub && <small>{mk.sub}</small>}
                </div>
              )
            }
            const { id, type, state } = mk.facility
            const on = selected?.kind === 'facility' && selected.id === id
            // The state is said in words and shown by the badge's icon, not by colour alone (#156).
            const label = `${mk.text}, ${markerStateLabels[state]}`
            return (
              <button key={mk.key} ref={ref} type="button" aria-label={label} aria-pressed={on} title={label}
                className={`b3d-facility is-${state}${mk.highlighted ? ' is-highlighted' : ''}${on ? ' is-selected' : ''}`}
                onClick={(event) => {
                  // Keyboard activation has no pointer click count.
                  if (event.detail === 0 || !suppressPointerClick.current) select({ kind: 'facility', id })
                }}>
                <Icon name={facilityTypeIcons[type]} size={16} className="b3d-facility-type" />
                <StateBadge state={state} className="b3d-facility-state" />
              </button>
            )
          })}
        </div>,
        map.getCanvasContainer(),
      )}

      <p className="b3d-gestures">
        <span className="b3d-mouse-gestures">{flat ? 'Left drag to pan · Scroll to zoom' : 'Left drag to pan · Right drag to orbit · Scroll to zoom'}</span>
        <span className="b3d-touch-gestures">{flat ? 'One finger to pan · Pinch to zoom' : 'One finger to pan · Pinch to zoom · Twist to rotate'}</span>
      </p>
      <SceneControls time={time} weather={weather} onTime={setTime} onWeather={setWeather} />
      {renderPlaceDetails(mapActions)}
    </div>
  )
}
