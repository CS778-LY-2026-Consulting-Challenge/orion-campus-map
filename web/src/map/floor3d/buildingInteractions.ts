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
  /** The device asks for reduced motion: a double-tap jumps rather than eases. */
  reduced: boolean
}

/** The steepest tilt, for the mouse, two fingers and the tilt buttons alike. */
export const MAX_PITCH = 75
export const clampPitch = (pitch: number) => Math.min(MAX_PITCH, Math.max(0, pitch))
/** Two fingers moving this far, in px, in any other way start a pan, zoom and twist. */
const COMMIT_PX = 4
/** Two fingers moving up or down together this far, in px, start a tilt. */
const TILT_PX = 4
/** Degrees of tilt per px the two fingers move. */
const TILT_PER_PX = 0.5
/** How much the gap between two fingers may change, in px, while they still tilt. */
const TILT_GAP_PX = 12

/** ms off the building before it closes up. */
const COLLAPSE_DELAY = 120
const DRAG_THRESHOLD = 4
/** A second tap within this many ms, and DOUBLE_TAP_PX of the first, makes a double-tap. */
const DOUBLE_TAP_MS = 300
const DOUBLE_TAP_PX = 40
/** ms a double-tap's zoom eases over. */
const DOUBLE_TAP_ZOOM_MS = 250

/** Bind mouse, touch and keyboard input together, and remove every listener on disposal. */
export function bindBuildingInteractions({ map, diorama, frame, scene, count, poses, live, actions, cameraRaf, wheelRaf, suppressPointerClick, reduced }: Options) {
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
        dropTap()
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
        const pitch = clampPitch(map.getPitch() - dy * 0.3)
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

    // Two fingers (#275). Moving up or down together, they tilt. Any other move
    // (sideways, pinch, twist) pans, zooms and turns at once, around the point
    // between the fingers at the floor's height. The choice is made in the first
    // few px and holds until the fingers lift. (MapLibre's own handlers let tilt
    // and pinch lock each other out, waited, then jumped, and turned around the
    // screen centre, which felt stiff on phones.)
    type Fingers = { a: ScreenPoint; b: ScreenPoint; mid: ScreenPoint; gap: number; angle: number }
    let fingers: { start: Fingers; prev: Fingers; mode: 'pending' | 'tilt' | 'free'; alt: number } | null = null
    const fingersOf = (t: TouchList): Fingers => {
      const rect = surface.getBoundingClientRect()
      const a = { x: t[0].clientX - rect.left, y: t[0].clientY - rect.top }
      const b = { x: t[1].clientX - rect.left, y: t[1].clientY - rect.top }
      return { a, b, mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, gap: Math.hypot(b.x - a.x, b.y - a.y), angle: Math.atan2(b.y - a.y, b.x - a.x) }
    }
    const turnBetween = (from: number, to: number) => {
      const d = to - from
      return d > Math.PI ? d - 2 * Math.PI : d < -Math.PI ? d + 2 * Math.PI : d
    }
    // Which way two fingers are going, from their movement since they went down; null while still unsure.
    const fingerMode = (start: Fingers, now: Fingers): 'tilt' | 'free' | null => {
      const dya = now.a.y - start.a.y
      const dyb = now.b.y - start.b.y
      const gapChange = Math.abs(now.gap - start.gap)
      const upOrDown = !live.current.flat && Math.sign(dya) === Math.sign(dyb) && dya !== 0
        && Math.abs(dya) > Math.abs(now.a.x - start.a.x) && Math.abs(dyb) > Math.abs(now.b.x - start.b.x) && gapChange < TILT_GAP_PX
      if (upOrDown) return Math.min(Math.abs(dya), Math.abs(dyb)) >= TILT_PX ? 'tilt' : null
      const pan = Math.hypot(now.mid.x - start.mid.x, now.mid.y - start.mid.y)
      const twist = (Math.abs(turnBetween(start.angle, now.angle)) * now.gap) / 2
      return Math.max(pan, gapChange, twist) >= COMMIT_PX ? 'free' : null
    }
    const panZoomTwist = (prev: Fingers, now: Fingers, alt: number) => {
      const plan = planPointAt(map, frame, prev.mid, alt)
      const zoom = map.getZoom() + Math.log2(now.gap / prev.gap)
      map.jumpTo(live.current.flat ? { zoom } : { zoom, bearing: map.getBearing() - (turnBetween(prev.angle, now.angle) * 180) / Math.PI })
      if (plan) keepUnder({ px: now.mid, plan, alt })
    }
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 2) {
        fingers = null
        return
      }
      e.preventDefault()
      dropTap()
      const now = fingersOf(e.touches)
      fingers = { start: now, prev: now, mode: 'pending', alt: anchorAt(now.mid)?.alt ?? poses.current[0].o }
    }
    const onTouchMove = (e: TouchEvent) => {
      if (!fingers || e.touches.length !== 2) return
      e.preventDefault()
      const now = fingersOf(e.touches)
      if (fingers.mode === 'pending') {
        const mode = fingerMode(fingers.start, now)
        if (!mode) return
        fingers.mode = mode
        cancelAnimationFrame(cameraRaf.current)
        cancelAnimationFrame(wheelRaf.current)
        wheelRaf.current = 0
        // Apply the movement so far, so the view keeps up with the fingers.
        fingers.prev = fingers.start
      }
      if (fingers.mode === 'tilt') {
        const dy = (now.a.y - fingers.prev.a.y + now.b.y - fingers.prev.b.y) / 2
        map.jumpTo({ pitch: clampPitch(map.getPitch() - dy * TILT_PER_PX) })
      } else panZoomTwist(fingers.prev, now, fingers.alt)
      fingers.prev = now
    }
    const onTouchEnd = (e: TouchEvent) => {
      if (e.touches.length !== 2) fingers = null
    }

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
      dropTap()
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
    const floorAt = (pt: ScreenPoint, f: number | null) => floorUnder((alt) => planPointAt(map, frame, pt, alt), scene.outlines, count, f, scene.ground)
    const roomUnder = (pt: ScreenPoint, f: number) => {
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
      if (target instanceof Element && target.closest('.b3d-facility, .b3d-room-icon, .b3d-category')) return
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
      // Inside a floor a tap waits to see whether a second one follows: a
      // double-tap (or double-click) only zooms in, and selects nothing.
      const first = pendingTap
      if (first && Math.hypot(e.point.x - first.point.x, e.point.y - first.point.y) < DOUBLE_TAP_PX) {
        clearTimeout(first.timer)
        pendingTap = null
        zoomInAt(e.point, level(f))
        return
      }
      if (first) {
        clearTimeout(first.timer)
        first.run()
      }
      // The tap acts only on the view it was made on.
      const { flat } = live.current
      const run = () => {
        pendingTap = null
        const now = live.current
        if (now.inside && now.focus === f && now.flat === flat && !now.picking && !now.locked) tapFloor(e.point, f)
      }
      pendingTap = { point: e.point, run, timer: window.setTimeout(run, DOUBLE_TAP_MS) }
    }
    let pendingTap: { point: ScreenPoint; run: () => void; timer: number } | null = null
    // Moving the view drops a waiting tap: its point no longer shows what was tapped.
    const dropTap = () => {
      if (pendingTap) clearTimeout(pendingTap.timer)
      pendingTap = null
    }
    const zoomInAt = (px: ScreenPoint, alt: number) => {
      const plan = planPointAt(map, frame, px, alt)
      const from = map.getZoom()
      const to = Math.min(map.getMaxZoom(), from + 1)
      actions.current.onCameraGesture()
      cancelAnimationFrame(cameraRaf.current)
      cancelAnimationFrame(wheelRaf.current)
      wheelRaf.current = 0
      const zoomTo = (zoom: number) => {
        map.jumpTo({ zoom })
        if (plan) keepUnder({ px, plan, alt })
      }
      if (reduced) return zoomTo(to)
      const start = performance.now()
      const step = () => {
        const t = Math.min(1, (performance.now() - start) / DOUBLE_TAP_ZOOM_MS)
        zoomTo(from + (to - from) * (1 - (1 - t) ** 3))
        if (t < 1) cameraRaf.current = requestAnimationFrame(step)
      }
      cameraRaf.current = requestAnimationFrame(step)
    }
    const tapFloor = (point: ScreenPoint, f: number) => {
      const room = roomUnder(point, f)
      if (room) {
        actions.current.selectRoom(room)
        return
      }
      const p = planPointAt(map, frame, point, level(f))
      if (!live.current.selected && p && pickAt(scene, f, p)) {
        actions.current.pick(f, p)
        return
      }
      // Empty space outside the floor goes back.
      const onFloor = poses.current.some((pose, i) => {
        if (pose.a <= 0.01) return false
        const p = planPointAt(map, frame, point, pose.o + SLAB)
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
    surface.addEventListener('touchstart', onTouchStart, { passive: false })
    surface.addEventListener('touchmove', onTouchMove, { passive: false })
    surface.addEventListener('touchend', onTouchEnd)
    surface.addEventListener('touchcancel', onTouchEnd)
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
      dropTap()
      surface.removeEventListener('pointerdown', onDown)
      surface.removeEventListener('contextmenu', onContextMenu)
      surface.removeEventListener('touchstart', onTouchStart)
      surface.removeEventListener('touchmove', onTouchMove)
      surface.removeEventListener('touchend', onTouchEnd)
      surface.removeEventListener('touchcancel', onTouchEnd)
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
