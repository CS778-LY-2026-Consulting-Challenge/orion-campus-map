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
// orbits. One finger pans; two fingers moving up or down tilt, and otherwise pan, zoom
// and turn together (#275). Arrow keys switch floors.
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useEffect, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { CampusMapProps, Floor, LngLat, MapSelection, PickedLocation } from '../../shared/types'
import { Icon } from '../../shared/brand'
import '../../theme/tokens.css'
import './building3d.css'
import { fitModel, type ModelPoint } from './modelFraming'
import { placeFraming, visibleMapPadding } from './camera'
import { FloorSwitcher } from './FloorSwitcher'
import { MapLegend } from './MapLegend'
import { pickAt } from './pick'
import { useBuildingHighlights } from './useBuildingHighlights'
import { makeFrame, type XY } from './frame'
import { STOREY, buildScene, type RoomPlan } from './scene'
import { BASE, floorForKey, floorPoses, type FloorPose } from './stack'
import { minZoom } from './zoom'
import { bindBuildingInteractions } from './buildingInteractions'
import { useBuildingMap } from './useBuildingMap'
import { usePlanWalls } from './usePlanWalls'
import { useEntrances } from './useEntrances'
import { useFloorAnimation } from './useFloorAnimation'
import { BuildingMarkers } from './BuildingMarkers'
import { BACKGROUND, INSIDE, TILE_TOP } from './buildingStyle'
import { SceneControls } from './SceneControls'
import { Compass, TiltButtons } from './CameraButtons'
import { styleFor } from './diorama/styles'
import { buildingBox, centreOf, groundOutline, islandBox, OVERVIEW, turn } from './diorama/layout'
import type { TimeOfDay, Weather } from './diorama/atmosphere'
import type { OverviewDisclosure } from '../../features/places/OverviewSheet'

type Camera = { center: maplibregl.LngLatLike; zoom: number; pitch: number; bearing: number; elevation: number; padding?: Required<maplibregl.PaddingOptions> }
type Props = CampusMapProps & {
  requestedFloorId: string | null
  buildingOverviewRequest: number
  facilityTaskOpen: boolean
  overviewObscured: boolean
  onShowOverview: () => void
  selected: MapSelection
  pickedLocation: PickedLocation | null
  /** The picked spot's label on the map: 'New facility' unless given, such as 'New position' when moving one. */
  pickLabel?: string
  /** What the header asks while picking, if not to place a facility, such as where a walk starts. */
  pickHint?: string
  /** Opens directions on the floor in view, by its ID. */
  onDirections?: (floorId: string) => void
  /**
   * A walk inside the building: its part on each floor is drawn while that floor is in view. `show`
   * is the floor to bring into view, again each time its `request` goes up.
   */
  route?: IndoorRouteDrawing | null
  /** Tells which floor is in view, by its ID, or null for the whole building. */
  onFloorInView?: (floorId: string | null) => void
  interactionLocked: boolean
  /** The first 3D frame is ready to show. */
  onReady: () => void
  /** The 3D view cannot be drawn on this device, such as one without WebGL2. */
  onError: () => void
  /** Leave the 3D view for the outdoor map (#126). */
  onClose: () => void
  /** Filter results per floor, by floor ID, shown on the floor rail (#160). */
  matchCounts?: Record<string, number>
  /** A category result set is active, including an empty set. */
  filterActive?: boolean
  /** Start or stop adding a facility (#168): while adding, a tap on the floor picks its location. */
  onAddFacility?: () => void
  /** The add sheet is showing. */
  addOpen?: boolean
  /** Rooms that match the facility filter (#160), highlighted like matching facilities. */
  highlightedRoomIds?: string[]
  /** The place card; it shows the map actions beside it. */
  renderBuildingSummary: (dismiss: () => void, mapActions: ReactNode, enterBuilding: () => void, disclosure: OverviewDisclosure) => ReactNode
  renderFloorSummary: (floor: Floor, enterFloor: () => void, dismiss: () => void, mapActions: ReactNode, disclosure: OverviewDisclosure) => ReactNode
  renderPlaceDetails: (mapActions: ReactNode) => ReactNode
}

export type IndoorRouteDrawing = {
  legs: { floorId: string; line: LngLat[] }[]
  before: [LngLat, LngLat] | null
  after: [LngLat, LngLat] | null
  show: { floorId: string; request: number }
}

/** The part of a walk on floor `floorId`, with the stretch from a chosen spot on its first floor and to one on its last. */
function walkOn(route: IndoorRouteDrawing, floorId: string) {
  const k = route.legs.findIndex((leg) => leg.floorId === floorId)
  if (k < 0) return null
  return { line: route.legs[k].line, before: k === 0 ? route.before : null, after: k === route.legs.length - 1 ? route.after : null }
}

export function Building3D({ building, facilities, selected, onSelect, highlightedFacilityIds, pickingLocation, onPickLocation, onReady, onError, onClose, renderPlaceDetails, renderBuildingSummary, renderFloorSummary, matchCounts, filterActive = false, highlightedRoomIds, onAddFacility, addOpen = false, pickedLocation, pickLabel = 'New facility', pickHint, route = null, onFloorInView, onDirections, interactionLocked, requestedFloorId, buildingOverviewRequest, facilityTaskOpen, overviewObscured, onShowOverview }: Props) {
  const floors = useMemo(() => [...building.floors].sort((a, b) => a.order - b.order), [building])
  const [floorMenu, setFloorMenu] = useState<{ context: string; open: boolean } | null>(null)
  const floorMenuContext = `${facilityTaskOpen ? 'detail' : 'browse'}:${selected?.id ?? 'all'}`
  const floorMenuOpen = pickingLocation || (floorMenu?.context === floorMenuContext ? floorMenu.open : !facilityTaskOpen)
  const count = floors.length
  const frame = useMemo(() => makeFrame(building.building.shape), [building])
  const scene = useMemo(() => buildScene(building, frame), [building, frame])

  const container = useRef<HTMLDivElement>(null)
  const entryFocus = useRef<HTMLButtonElement>(null)
  const mobileEntryFocus = useRef<HTMLButtonElement>(null)
  const [readyMap, setReadyMap] = useState<maplibregl.Map | null>(null)
  const [focus, setFocus] = useState<number | null>(null)
  const [overviewDismissed, setOverviewDismissed] = useState(false)
  const [dismissedFloor, setDismissedFloor] = useState<string | null>(null)
  const [inside, setInside] = useState(false)
  const [flat, setFlat] = useState(false)
  const live = useRef({ focus, inside, flat, picking: pickingLocation, locked: interactionLocked, selected })
  useLayoutEffect(() => {
    live.current = { focus, inside, flat, picking: pickingLocation, locked: interactionLocked, selected }
  })
  // The view opens on the whole building, with its floors together.
  const poses = useRef<FloorPose[]>(floorPoses(count, null, false, false))
  const { map, diorama, failed } = useBuildingMap(container, frame, scene, building.building)
  // Kate Edger's walls follow the University's floor plans, with their doorways.
  usePlanWalls(diorama, building.building.code, floors, scene, frame)
  const entrances = useEntrances(building.building.code)
  useEffect(() => { if (failed) onError() }, [failed, onError])
  const ready = map !== null && readyMap === map
  useEffect(() => {
    if (ready) (mobileEntryFocus.current?.getClientRects().length ? mobileEntryFocus.current : entryFocus.current)?.focus()
  }, [ready])
  const roof = useRef(1)
  const fitZoom = useRef(17.5)
  const planZoom = useRef(18)
  // A floor opens a little closer than the whole building, so the floor fills the screen.
  const floorZoom = useRef(18)
  const reduced = useMemo(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches, [])

  // ------------------------------------------------------------ camera
  // The views are turned from the building's own direction, as its island is, so every
  // building is seen from the same corner.
  const own = useMemo(() => buildingBox(groundOutline(scene)), [scene])
  const isle = useMemo(() => islandBox(own), [own])
  const fittingCamera = useRef(false)
  const turned = (own.angle * 180) / Math.PI
  // The whole-building view centres on the island; a floor on the building.
  const centre = frame.toMap(centreOf(own))
  const islandCentre = frame.toMap(centreOf(isle))
  const fitView = (camera: Camera, points: ModelPoint[], framing = { gap: 16, fill: .94 }) => {
    if (!map) return camera
    fittingCamera.current = true
    try { return fitModel(map, frame, points, { ...camera, padding: visibleMapPadding(map.getContainer(), framing.gap) }, framing.fill) }
    finally { fittingCamera.current = false }
  }
  const overviewPoints = useMemo(() => {
    const base = floorPoses(count, null, false, false)
    const { rise } = styleFor(building.building.code)
    const points = scene.outlines.flatMap((polygons, f) => f < scene.ground ? [] : polygons.flat(2).flatMap(point => [
      { point, elevation: base[f].o }, { point, elevation: base[f].o + STOREY + (f === count - 1 ? rise : 2) },
    ]))
    // Frame the building with a little landscape, rather than the full decorative island.
    const surround = islandBox(own, 8, 0)
    const corners: XY[] = [[surround.cx - surround.hx, surround.cy - surround.hy], [surround.cx + surround.hx, surround.cy - surround.hy], [surround.cx + surround.hx, surround.cy + surround.hy], [surround.cx - surround.hx, surround.cy + surround.hy]]
    return [...points, ...corners.map(point => ({ point: turn(point, surround.angle), elevation: base[scene.ground].o - 1 }))]
  }, [scene, count, own, building])
  const overviewCam = (): Camera => {
    const camera = fitView({ center: islandCentre, zoom: fitZoom.current, pitch: OVERVIEW.pitch, bearing: OVERVIEW.bearing - turned, elevation: BASE + ((scene.ground + count) * STOREY) / 2 }, overviewPoints)
    fitZoom.current = camera.zoom
    return camera
  }
  const floorCam = (f: number, plan: boolean): Camera => {
    const elevation = floorPoses(count, f, true, plan)[f].o
    const points = scene.outlines[f].flat(2).flatMap(point => [{ point, elevation: elevation + TILE_TOP }, { point, elevation: elevation + 2 }])
    const camera = fitView({ center: centre, pitch: plan ? 0 : INSIDE.pitch, bearing: plan ? 0 : INSIDE.bearing - turned, elevation: elevation + 1, zoom: plan ? planZoom.current : floorZoom.current }, points, { gap: 8, fill: .98 })
    if (plan) planZoom.current = camera.zoom
    else floorZoom.current = camera.zoom
    return camera
  }
  const insideCam = (f: number) => floorCam(f, false)
  const planCam = (f: number) => floorCam(f, true)

  // easeTo leaves the centre's height alone, and changing the height during an
  // easeTo stops it, so the camera is animated here with jumpTo (#120).
  const cameraRaf = useRef(0)
  /** The wheel's zoom, eased over a few frames (see buildingInteractions.ts). */
  const wheelRaf = useRef(0)
  const moveTo = (cam: Camera, duration: number) => {
    if (!map) return
    cancelAnimationFrame(wheelRaf.current)
    wheelRaf.current = 0
    const from = { c: map.getCenter(), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing(), elevation: map.getCenterElevation() }
    const to = maplibregl.LngLat.convert(cam.center)
    const turn = ((cam.bearing - from.bearing + 540) % 360) - 180 // the short way round
    const fromPadding = map.getPadding()
    const toPadding = cam.padding ?? visibleMapPadding(map.getContainer())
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
    const initial = overviewCam()
    map.setMinZoom(initial.zoom - 1.5)
    map.setMaxZoom(Math.max(22, initial.zoom + 5))
    map.jumpTo(initial)
    // The diorama is built before the map loads, so the first frame already shows it.
    const showFirstFrame = () => {
      setReadyMap(map)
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
    let set = map.getMinZoom()
    const apply = () => {
      if (fittingCamera.current) return
      const currentLimit = minZoom({ inside: inside && focus !== null, flat, buildingZoom: fitZoom.current, floorZoom: floorZoom.current, planZoom: planZoom.current })
      const next = Math.min(currentLimit, map.getZoom())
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

  useFloorAnimation({ diorama, count, focus, inside, flat, reduced, poses, roof })

  const { matchedRooms, highlighted, highlightedFloors } = useBuildingHighlights({
    diorama, frame, scene, floors, facilities, selected, highlightedFacilityIds, highlightedRoomIds, filterActive,
  })

  // ------------------------------------------------------------ time and weather
  const [time, setTime] = useState<TimeOfDay>('day')
  const [weather, setWeather] = useState<Weather>('clear')
  useEffect(() => {
    diorama?.setAtmosphere(time, weather)
  }, [diorama, time, weather])

  // A place chosen outside the map, such as a filter result (#160), can be on
  // another floor: go in to that floor and keep it selected.
  const floorOf = useMemo(() => new Map(floors.map((fl, i) => [fl.id, i])), [floors])
  const selectedTarget = useMemo(() => {
    if (!selected) return null
    if (selected.kind === 'room') {
      const room = scene.rooms.find(room => room.id === selected.id)
      return room ? { f: room.f, point: room.point, polygons: room.polygons } : null
    }
    const facility = facilities.find(facility => facility.id === selected.id)
    const f = facility && floorOf.get(facility.floorId)
    return facility && f !== undefined ? { f, point: frame.toLocal(facility.point) } : null
  }, [selected, scene, facilities, floorOf, frame])
  const selectionKey = selected && selectedTarget ? `${selected.kind}:${selected.id}:${selectedTarget.f}:${selectedTarget.point.join(',')}` : null
  const [selectionRequest, setSelectionRequest] = useState(0)
  const cameraManuallyMoved = useRef(false)
  useEffect(() => { cameraManuallyMoved.current = false }, [selectionKey, selectionRequest])
  // The floor of the walk to bring into view, if any (see below).
  const routeFloor = route ? floorOf.get(route.show.floorId) : undefined
  const frameSelection = useEffectEvent(() => {
    // A walk on its floor is framed whole, with or without a place selected (a walk from the floor's
    // Directions button, or between two tapped ends, selects none); otherwise the selected place.
    const f = routeFloor ?? selectedTarget?.f
    if (!map || f === undefined || cameraManuallyMoved.current) return
    const part = route && routeFloor === f ? walkOn(route, route.show.floorId) : null
    const walk = part ? [...part.line, ...(part.before ?? []), ...(part.after ?? [])].map(frame.toLocal) : null
    if (!walk && !selectedTarget) return
    const base = flat ? planCam(f) : insideCam(f)
    moveTo({
      ...base,
      ...(walk ? placeFraming(map, frame, { point: walk[0], polygons: [[walk]] }, base.zoom) : placeFraming(map, frame, selectedTarget!, base.zoom + 1.8)),
      bearing: flat ? 0 : map.getBearing(),
      pitch: flat ? 0 : Math.min(map.getPitch(), INSIDE.pitch),
      elevation: floorPoses(count, f, true, flat)[f].o + TILE_TOP,
    }, 650)
  })
  useEffect(() => {
    if (!map || !selectedTarget || pickingLocation) return
    let scheduled = 0
    // Wait for the selected card, compact header and their ResizeObservers to settle.
    const reframe = () => {
      cancelAnimationFrame(scheduled)
      if (cameraManuallyMoved.current) return
      scheduled = requestAnimationFrame(() => {
        if (cameraManuallyMoved.current) return
        setFocus(selectedTarget.f)
        setInside(true)
        scheduled = requestAnimationFrame(() => frameSelection())
      })
    }
    reframe()
    map.on('resize', reframe)
    return () => { cancelAnimationFrame(scheduled); map.off('resize', reframe) }
    // A report update must not pull the map back after the user has panned.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, selectionKey, selectionRequest, flat, pickingLocation])

  // A pin on a floor the student has left is no longer the place being added:
  // drop it, and tell the app so its sheet asks again.
  const clearPick = () => {
    if (pickedLocation) onPickLocation(null)
  }
  const enter = (f: number) => {
    cameraManuallyMoved.current = false
    setFloorMenu(null)
    setDismissedFloor(null)
    if (pickedLocation?.floorId !== floors[f].id) clearPick()
    onSelect(null)
    setFocus(f)
    setInside(true)
    cancelAnimationFrame(cameraRaf.current)
    cameraRaf.current = requestAnimationFrame(() => moveTo(live.current.flat ? planCam(f) : insideCam(f), 700))
  }
  const back = () => {
    cameraManuallyMoved.current = false
    setFloorMenu(null)
    setOverviewDismissed(false)
    clearPick()
    onSelect(null)
    setInside(false)
    setFlat(false)
    setFocus(null)
    cancelAnimationFrame(cameraRaf.current)
    cameraRaf.current = requestAnimationFrame(() => moveTo(overviewCam(), 700))
  }
  const preview = (f: number | null) => {
    if (!live.current.inside) { setFocus(f); setDismissedFloor(null) }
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
    cameraManuallyMoved.current = false
    if (!inside || focus === null) moveTo(overviewCam(), 450)
    else moveTo(flat ? planCam(focus) : insideCam(focus), 450)
  }
  const select = (selection: MapSelection) => {
    setFloorMenu(null)
    cancelAnimationFrame(cameraRaf.current)
    if (selection !== null) setSelectionRequest(value => value + 1)
    onSelect(selection)
  }
  const selectRoom = (room: RoomPlan) => {
    select({ kind: 'room', id: room.id })
  }
  // While the app's add form is open, a tap on the floor in view places a pin
  // there and sends the floor, the room and the position (#168). The building
  // data has no hidden floors, so they can never be picked.
  const pick = (f: number, p: XY) => {
    const at = pickAt(scene, f, p)
    if (!at) return
    // A real position, so a facility saved here shows on this spot again (toMap is only where it is drawn).
    onPickLocation({ floorId: floors[f].id, roomId: at.roomId, point: frame.toLngLat(p) })
  }
  // Each floor's part of the walk shows while that floor is in view.
  useEffect(() => {
    if (!diorama) return
    const part = route && inside && focus !== null ? walkOn(route, floors[focus].id) : null
    const local = (pair: [LngLat, LngLat] | null) => pair && [frame.toLocal(pair[0]), frame.toLocal(pair[1])] as [XY, XY]
    diorama.setRoute(part && focus !== null ? { f: focus, line: part.line.map(frame.toLocal), before: local(part.before), after: local(part.after) } : null)
  }, [diorama, route, inside, focus, floors, frame])
  const floorInView = useEffectEvent((floorId: string | null) => onFloorInView?.(floorId))
  useEffect(() => { floorInView(inside && focus !== null ? floors[focus].id : null) }, [inside, focus, floors])
  const pickedFloor = pickedLocation ? floorOf.get(pickedLocation.floorId) : undefined
  const shownPick = useMemo(() => addOpen && pickedLocation && pickedFloor !== undefined
    ? { f: pickedFloor, xy: frame.toLocal(pickedLocation.point) } : null, [addOpen, pickedLocation, pickedFloor, frame])
  useEffect(() => {
    if (map && addOpen && !live.current.inside) {
      const f = pickedFloor ?? live.current.focus ?? floorOf.get(building.building.entranceFloorId) ?? 0
      enter(f)
    }
    // Opening Add enters a floor once; later floor changes stay under the user's control.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, addOpen])
  const fitCurrentView = useEffectEvent(() => {
    if (selected || pickingLocation || cameraManuallyMoved.current) return
    const view = live.current
    moveTo(view.inside && view.focus !== null ? view.flat ? planCam(view.focus) : insideCam(view.focus) : overviewCam(), 350)
  })
  const reframeAvailableMap = useEffectEvent(() => {
    if (cameraManuallyMoved.current || pickingLocation || addOpen) return
    if (selected) frameSelection()
    else fitCurrentView()
  })
  // Measure the actual panels so layout changes frame the remaining map space.
  const shell = useRef<HTMLDivElement>(null)
  const bar = useRef<HTMLElement>(null)
  const side = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = shell.current, header = bar.current, controls = side.current
    if (!el || !header || !controls) return
    const panels = new Set<HTMLElement>()
    let cameraLayoutFrame = 0
    let cameraBounds = ''
    const setLength = (name: string, value: number) => {
      const next = `${value}px`
      if (el.style.getPropertyValue(name) !== next) el.style.setProperty(name, next)
    }
    const measure = () => {
      const viewport = el.getBoundingClientRect()
      const dock = el.querySelector<HTMLElement>(':scope > .explore-overview')
      setLength('--explore-dock-height', dock?.getBoundingClientRect().height ?? 0)
      const headerBox = header.getBoundingClientRect()
      const rail = controls.getBoundingClientRect()
      const railAbove = getComputedStyle(controls).flexDirection === 'row'
      const bottom = Math.max(headerBox.bottom, railAbove ? rail.bottom : viewport.top)
      setLength('--b3d-overlay-top', Math.ceil(bottom - viewport.top) + 12)
      const blockedTop = Math.min(viewport.bottom, ...[...panels].map(panel => panel.getBoundingClientRect())
        .filter(box => box.width > 0 && box.height > 0 && box.right >= viewport.right - 76).map(box => box.top))
      setLength('--b3d-rail-top', Math.ceil(headerBox.bottom - viewport.top) + 10)
      setLength('--b3d-rail-bottom', Math.max(12, Math.ceil(viewport.bottom - blockedTop) + 10))
      if (container.current) {
        const bounds = Object.values(visibleMapPadding(container.current)).map(Math.round).join(',')
        if (bounds !== cameraBounds) {
          cameraBounds = bounds
          cancelAnimationFrame(cameraLayoutFrame)
          cameraLayoutFrame = requestAnimationFrame(() => {
            cameraLayoutFrame = requestAnimationFrame(() => reframeAvailableMap())
          })
        }
      }
    }
    const observer = new ResizeObserver(measure)
    for (const box of [el, header, controls]) observer.observe(box)
    const updatePanels = () => {
      const next = new Set(el.querySelectorAll<HTMLElement>(':scope > .place-sheet, .explore-results-panel, .place-sheet > .b3d-map-actions'))
      let changed = false
      for (const panel of panels) if (!next.has(panel)) { observer.unobserve(panel); panels.delete(panel); changed = true }
      for (const panel of next) if (!panels.has(panel)) { panels.add(panel); observer.observe(panel); changed = true }
      if (changed) measure()
    }
    // Cards can change within a child without rerendering Building3D.
    const changes = new MutationObserver(updatePanels)
    changes.observe(el, { childList: true, subtree: true })
    updatePanels()
    measure()
    return () => { cancelAnimationFrame(cameraLayoutFrame); changes.disconnect(); observer.disconnect() }
  }, [])

  useEffect(() => {
    if (!map) return
    let scheduled = 0
    const resize = () => { cancelAnimationFrame(scheduled); scheduled = requestAnimationFrame(() => fitCurrentView()) }
    map.on('resize', resize)
    return () => { cancelAnimationFrame(scheduled); map.off('resize', resize) }
  }, [map])
  // Custom one-finger dragging and wheel zoom do not emit MapLibre dragstart.
  const onCameraGesture = () => { cameraManuallyMoved.current = true }
  // The map's event handlers are added once and call the latest versions.
  const actions = useRef({ enter, back, preview, select, selectRoom, pick, onClose, onCameraGesture })
  useLayoutEffect(() => {
    actions.current = { enter, back, preview, select, selectRoom, pick, onClose, onCameraGesture }
  })

  useEffect(() => {
    if (!map || requestedFloorId === null) return
    const target = floorOf.get(requestedFloorId)
    if (target !== undefined) actions.current.enter(target)
    // Enter once for a building-summary request, keeping later browsing free.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, requestedFloorId])

  useEffect(() => {
    if (buildingOverviewRequest > 0) actions.current.back()
  }, [buildingOverviewRequest])
  // A new walk, or a floor of it asked for, is brought into view, clear of the cards.
  const routeKey = route ? `${route.legs.map((leg) => `${leg.floorId}:${leg.line.length}:${leg.line[0].join()}`).join('/')}:${route.show.floorId}:${route.show.request}` : null
  useEffect(() => {
    if (!map || routeKey === null || routeFloor === undefined) return
    if (!live.current.inside || live.current.focus !== routeFloor) actions.current.enter(routeFloor)
    cameraManuallyMoved.current = false
    const scheduled = requestAnimationFrame(() => frameSelection())
    return () => cancelAnimationFrame(scheduled)
    // The key holds the walk and the floor asked for.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, routeKey])

  const suppressPointerClick = useRef(false)
  useEffect(() => {
    if (!map) return
    return bindBuildingInteractions({ map, diorama, frame, scene, count, poses, live, actions, cameraRaf, wheelRaf, suppressPointerClick, reduced })
  }, [map, diorama, frame, scene, count, reduced])

  const current = focus === null ? null : floors[focus]
  const overviewOpen = !overviewObscured && (current ? dismissedFloor !== current.id : !overviewDismissed)
  const browsingFloor = inside && current !== null && overviewOpen
  const compactNavigation = (facilityTaskOpen || browsingFloor) && !pickingLocation
  const expandOverview = () => {
    if (current) setDismissedFloor(null)
    else setOverviewDismissed(false)
  }
  const toggleOverview = () => {
    if (overviewOpen) {
      if (current) setDismissedFloor(current.id)
      else setOverviewDismissed(true)
    } else {
      if (overviewObscured) onShowOverview()
      expandOverview()
    }
  }
  // The tilt buttons and compass move the view by hand, like a gesture (#275).
  const buttonMotion = { reduced, onMove: () => {
    cancelAnimationFrame(cameraRaf.current)
    cancelAnimationFrame(wheelRaf.current)
    wheelRaf.current = 0
    onCameraGesture()
  } }
  const mapActions = (
    <div inert={interactionLocked} className="b3d-map-actions" role="group" aria-label="Map controls">
      {map && <Compass map={map} reset={resetView} motion={buttonMotion} />}
      {map && <TiltButtons map={map} flat={flat} motion={buttonMotion} />}
      {inside && current && onDirections && (
        <button type="button" className="b3d-flat b3d-directions" onClick={() => onDirections(current.id)} aria-label="Directions on this floor" title="Directions on this floor">
          <Icon name="route" size={20} />
        </button>
      )}
      {inside && (
        <button type="button" className="b3d-flat" onClick={toggleFlat} aria-label={flat ? 'Show the 3D view' : 'Show the floor plan'} title={flat ? 'Show the 3D view' : 'Show the floor plan'}>
          {flat ? '3D' : '2D'}
        </button>
      )}
    </div>
  )
  return (
    <div ref={shell} onPointerDownCapture={event => {
      if (facilityTaskOpen && floorMenuOpen && !pickingLocation && !(event.target as Element).closest('#b3d-floor-picker, .b3d-floor-disclosure')) setFloorMenu(null)
    }} className={`b3d${facilityTaskOpen ? ' has-facility-task' : ''}${compactNavigation ? ' is-compact' : ''}${floorMenuOpen ? ' floors-expanded' : ''}${browsingFloor ? ' has-explore-overview' : ''}`} style={{ background: BACKGROUND }}>
      {/* The header and the floor rail come before the map, so Tab reaches them before the markers on the floor (#230). */}
      <div className="app-selection-status" aria-live="polite" aria-atomic="true">{current ? `Floor ${current.name}` : 'All floors'}</div>
      <header inert={interactionLocked} ref={bar} className="b3d-bar">
        <div className="b3d-full-navigation">
          {inside && current ? (
            <button ref={entryFocus} type="button" className="b3d-back" onClick={back} aria-label="Back to buildings" title="Back to buildings (Esc)">
              <Icon name="back" size={20} />
              Buildings
            </button>
          ) : (
            <button ref={entryFocus} type="button" className="b3d-back" onClick={onClose} aria-label="Back to the campus map" title="Back to the campus map (Esc)">
              <Icon name="back" size={20} />
              Campus map
            </button>
          )}
          <button type="button" className="b3d-title b3d-info-toggle" onClick={toggleOverview}
            aria-expanded={overviewOpen} aria-controls="map-overview-card"
            aria-label={`${overviewOpen ? 'Hide' : 'Show'} ${current ? `Floor ${current.name}` : 'building'} information`}>
            <span>{building.building.name}</span>
            <strong>{current ? `Floor ${current.name}` : 'All floors'}</strong>
            <Icon name={overviewOpen ? 'up' : 'down'} size={16} className="b3d-info-chevron" />
            {!inside && <small>{current ? 'Click or tap again to go in' : 'Choose a floor'}</small>}
            {inside && pickingLocation && <small>{pickHint ?? (shownPick?.f === focus ? 'Pin placed. Tap again to move it' : 'Tap the floor to place the facility')}</small>}
          </button>
        </div>
        <div className="b3d-compact-navigation">
          <button ref={mobileEntryFocus} type="button" className="b3d-back" onClick={inside ? back : onClose} aria-label={inside ? 'Back to buildings' : 'Back to the campus map'}><Icon name="back" size={20} /></button>
          <button type="button" className="b3d-floor-disclosure" aria-expanded={floorMenuOpen} aria-controls="b3d-floor-picker" onClick={() => setFloorMenu({ context: floorMenuContext, open: !floorMenuOpen })}>
            <span>{building.building.code}</span><span aria-hidden="true">·</span><strong>{current ? `Floor ${current.name}` : 'All floors'}</strong><Icon name={floorMenuOpen ? 'up' : 'down'} size={16} />
          </button>
        </div>
      </header>

      <MapLegend disabled={interactionLocked} />

      <div inert={interactionLocked} ref={side} id="b3d-floor-picker" className="b3d-side"
        style={{ '--b3d-floor-list-height': `${count * 44 + (count - 1) * 2}px` } as CSSProperties}>
        <FloorSwitcher expanded={floorMenuOpen}
          names={floors.map((f) => f.name)}
          focus={focus}
          inside={inside}
          marked={highlightedFloors}
          onPreview={preview}
          onEnter={(f) => { setFloorMenu(null); if (!inside || f !== focus) enter(f) }}
          onStep={step}
          counts={matchCounts && floors.map((fl) => matchCounts[fl.id] ?? 0)}
        />
        {mapActions}
      </div>

      <div className="b3d-browse-actions">{mapActions}</div>
      {onAddFacility && inside && !addOpen && <button type="button" className="b3d-add-entry" onClick={onAddFacility}><Icon name="add" size={23} />Add a facility</button>}
      <div inert={interactionLocked} ref={container} className={pickingLocation ? 'b3d-map is-picking' : 'b3d-map'} style={{ opacity: ready ? 1 : 0 }} />
      {/* MapLibre counts touches that start inside its canvas container. */}
      {map && <BuildingMarkers map={map} frame={frame} scene={scene} floors={floors} facilities={facilities}
        focus={focus} inside={inside} selected={selected} highlighted={highlighted} matchedRooms={matchedRooms} filterActive={filterActive}
        shownPick={shownPick} poses={poses} flat={flat} floorZoom={floorZoom} planZoom={planZoom}
        suppressPointerClick={suppressPointerClick} interactionLocked={interactionLocked}
        pickingLocation={pickingLocation} pickLabel={pickLabel} select={select} entrances={entrances} />}

      <p className="b3d-gestures">
        <span className="b3d-mouse-gestures">{flat ? 'Left drag to pan · Scroll or double-click to zoom' : 'Left drag to pan · Right drag to orbit · Scroll or double-click to zoom'}</span>
        {/* Only what people would not guess: dragging and pinching need no hint (#275). */}
        <span className="b3d-touch-gestures">{flat ? 'Pinch or double-tap to zoom' : 'Twist to rotate · Two fingers up/down to tilt'}</span>
      </p>
      <SceneControls time={time} weather={weather} onTime={setTime} onWeather={setWeather} />
      {/* The floor renderer passes these callbacks to buttons; they run only on interaction. */}
      {/* oxlint-disable react/refs */}
      {renderPlaceDetails(mapActions) || (current
        ? renderFloorSummary(current, () => enter(focus!), () => setDismissedFloor(current.id), mapActions, { collapsed: dismissedFloor === current.id, onExpand: expandOverview })
        : renderBuildingSummary(() => setOverviewDismissed(true), mapActions, () => enter(floorOf.get(building.building.entranceFloorId) ?? 0), { collapsed: overviewDismissed, onExpand: expandOverview }))}
      {/* oxlint-enable react/refs */}
    </div>
  )
}
