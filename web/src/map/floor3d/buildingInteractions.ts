import type maplibregl from 'maplibre-gl'
import type { RefObject } from 'react'
import type { MapSelection } from '../../shared/types'
import { moveCentre, panBuilding, planPointAt } from './camera'
import type { Diorama } from './diorama/Diorama'
import { ISLAND_MARGIN } from './diorama/layout'
import type { Frame, XY } from './frame'
import { inPolygon, roomAt, SLAB, type RoomPlan, type Scene } from './scene'
import { floorForKey, floorUnder, type FloorPose } from './stack'
import { pickAt } from './pick'
import { TILE_TOP } from './buildingStyle'
import { wheelZoomDelta } from './zoom'
import { deferTap } from './GesturePrototype.prototype'

export type BuildingViewState = { focus: number | null; inside: boolean; flat: boolean; picking: boolean; locked: boolean; selected: MapSelection }
export type BuildingActions = {
  enter: (floor: number) => void
  back: () => void
  preview: (floor: number | null) => void
  select: (selection: MapSelection) => void
  selectRoom: (room: RoomPlan) => void
  pick: (floor: number, point: XY) => void
  onClose: () => void
  onCameraGesture: () => void
}

type Options = {
  map: maplibregl.Map
  /** Draws the building: hovered rooms, and the trees a tap can shake. */
  diorama: Diorama | null
  frame: Frame
  scene: Scene
  count: number
  poses: RefObject<FloorPose[]>
  live: RefObject<BuildingViewState>
  actions: RefObject<BuildingActions>
  cameraRaf: RefObject<number>
  /** The wheel's eased zoom; a camera move elsewhere cancels it. */
  wheelRaf: RefObject<number>
  suppressPointerClick: RefObject<boolean>
}

/** ms off the building before it closes up. */
const COLLAPSE_DELAY = 120
const DRAG_THRESHOLD = 4

/** Bind mouse, touch and keyboard input together, and remove every listener on disposal. */
export function bindBuildingInteractions({ map, diorama, frame, scene, count, poses, live, actions, cameraRaf, wheelRaf, suppressPointerClick }: Options) {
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
        actions.current.onCameraGesture()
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
        actions.current.onCameraGesture()
        suppressPointerClick.current = true
        hover(null)
        cancelCollapse()
        clearTimeout(recheck)
        map.getCanvas().style.cursor = 'grabbing'
      }
      drag = { ...drag, x: e.clientX, y: e.clientY, moved: true }
      cancelAnimationFrame(cameraRaf.current)
      // A wheel zoom still easing would pull the view back to its anchor under the drag.
      cancelAnimationFrame(wheelRaf.current)
      wheelRaf.current = 0
      if (!drag.rotate) {
        panBuilding(map, frame, dx, dy, ISLAND_MARGIN)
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
    const anchorAt = (px: { x: number; y: number }): Anchor | null => {
      const { inside: isInside, focus: f } = live.current
      const target = isInside && f !== null ? { floor: f, tree: false } : overviewTarget(px, f)
      const tree = target.tree ? diorama?.treePointAt(px.x, px.y) : null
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
      moveCentre(map, frame, [centre[0] + a.plan[0] - now[0], centre[1] + a.plan[1] - now[1]], ISLAND_MARGIN)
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
      actions.current.onCameraGesture()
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
      diorama?.setHover(id)
      map.getCanvas().style.cursor = id === null || live.current.picking ? '' : 'pointer'
    }
    type ScreenPoint = { x: number; y: number }
    const floorAt = (pt: ScreenPoint, f: number | null) => floorUnder((alt) => planPointAt(map, frame, pt, alt), scene.outlines, count, f)
    const roomUnder = (pt: maplibregl.Point, f: number) => {
      const p = planPointAt(map, frame, pt, level(f))
      return p && roomAt(scene.rooms, f, p)
    }

    // What the pointer is on in the whole-building view: a floor, or a tree. A tree standing
    // between the camera and the building takes the pointer, so hovering it does not open the
    // floors behind it and tapping it shakes it rather than going into a floor.
    const overviewTarget = (pt: ScreenPoint, f: number | null): { floor: number | null; tree: boolean } => {
      const floor = floorAt(pt, f)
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

    // Off the map onto the 3D view's own controls and cards, such as the floor rail or the
    // floor card, the preview stays, so the floor can be picked or entered there. Onto the
    // time and weather buttons, or out of the view, the building closes up.
    const onLeave = (e: maplibregl.MapMouseEvent) => {
      clearTimeout(recheck)
      const to = (e.originalEvent as MouseEvent).relatedTarget
      if (to instanceof Element && to.closest('.b3d') && !to.closest('.b3d-scene')) {
        cancelCollapse()
        return
      }
      const { inside: isInside, focus: f } = live.current
      if (!isInside && f !== null && !collapse) collapse = window.setTimeout(() => { collapse = 0; actions.current.preview(null) }, COLLAPSE_DELAY)
    }

    const onClick = (e: maplibregl.MapMouseEvent) => {
      if (suppressPointerClick.current || live.current.locked) return
      const target = e.originalEvent.target
      if (target instanceof Element && target.closest('.b3d-facility, .b3d-room-icon')) return
      const { inside: isInside, focus: f } = live.current
      if (!isInside || f === null) {
        cancelCollapse()
        const { floor: under, tree } = overviewTarget(e.point, f)
        // A mouse has already previewed by hovering, so a click goes in. On
        // touch the first tap previews and a second tap on it goes in.
        const touch = (e.originalEvent as PointerEvent).pointerType === 'touch'
        if (under === null) {
          actions.current.preview(null)
          if (tree) diorama?.shakeTreeAt(e.point.x, e.point.y)
        } else if (under === f || !touch) actions.current.enter(under)
        else actions.current.preview(under)
        return
      }
      if (live.current.picking) {
        const p = planPointAt(map, frame, e.point, level(f))
        if (p) actions.current.pick(f, p)
        return
      }
      // PROTOTYPE: wait to see whether this is the first tap of a double-tap zoom.
      deferTap(() => tapInside(e, f))
    }
    const tapInside = (e: maplibregl.MapMouseEvent, f: number) => {
      const room = roomUnder(e.point, f)
      if (room) {
        actions.current.selectRoom(room)
        return
      }
      const p = planPointAt(map, frame, e.point, level(f))
      if (!live.current.selected && p && pickAt(scene, f, p)) {
        actions.current.pick(f, p)
        return
      }
      // Empty space outside the floor goes back.
      const onFloor = poses.current.some((pose, i) => {
        if (pose.a <= 0.01) return false
        const p = planPointAt(map, frame, e.point, pose.o + SLAB)
        return p !== null && scene.outlines[i].some((poly) => inPolygon(p, poly))
      })
      if (onFloor) actions.current.select(null)
      else actions.current.back()
    }

    const onKey = (e: KeyboardEvent) => {
      if (live.current.locked) return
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
}
