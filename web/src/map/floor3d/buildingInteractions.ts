import type maplibregl from 'maplibre-gl'
import type { RefObject } from 'react'
import type { MapSelection } from '../../shared/types'
import { panBuilding, planPointAt, projector } from './camera'
import type { Frame, XY } from './frame'
import { inPolygon, roomAt, SLAB, type RoomPlan, type Scene } from './scene'
import { floorForKey, floorUnder, type FloorPose } from './stack'
import { pickAt } from './pick'
import { TILE_TOP } from './buildingStyle'

export type BuildingViewState = { focus: number | null; inside: boolean; flat: boolean; picking: boolean; locked: boolean; selected: MapSelection }
export type BuildingActions = {
  enter: (floor: number) => void
  back: () => void
  preview: (floor: number | null) => void
  select: (selection: MapSelection) => void
  selectRoom: (room: RoomPlan) => void
  pick: (floor: number, point: XY) => void
  onClose: () => void
}

type Options = {
  map: maplibregl.Map
  frame: Frame
  scene: Scene
  count: number
  poses: RefObject<FloorPose[]>
  live: RefObject<BuildingViewState>
  actions: RefObject<BuildingActions>
  cameraRaf: RefObject<number>
  suppressPointerClick: RefObject<boolean>
}

const COLLAPSE_DELAY = 200
const DRAG_THRESHOLD = 4

/** Bind mouse, touch and keyboard input together, and remove every listener on disposal. */
export function bindBuildingInteractions({ map, frame, scene, count, poses, live, actions, cameraRaf, suppressPointerClick }: Options) {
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
    const onWheel = () => cancelAnimationFrame(cameraRaf.current)

    let collapse = 0
    let recheck = 0
    const cancelCollapse = () => {
      clearTimeout(collapse)
      collapse = 0
    }
    let hovered: string | null = null
    const hover = (id: string | null) => {
      if (id === hovered) return
      if (hovered !== null) map.setFeatureState({ source: 'scene', id: hovered }, { hover: false })
      hovered = id
      if (id !== null) map.setFeatureState({ source: 'scene', id }, { hover: true })
      map.getCanvas().style.cursor = id === null || live.current.picking ? '' : 'pointer'
    }
    const floorAt = (pt: maplibregl.Point, f: number | null) => floorUnder(projector(map, frame), pt, frame.bounds, count, f)
    const roomUnder = (pt: maplibregl.Point, f: number) => {
      const p = planPointAt(map, frame, pt, level(f))
      return p && roomAt(scene.rooms, f, p)
    }

    const onMove = (e: maplibregl.MapMouseEvent) => {
      if (drag?.moved || pointers.size > 1) return
      const { inside: isInside, focus: f } = live.current
      if (isInside && f !== null) {
        hover(roomUnder(e.point, f)?.id ?? null)
        return
      }
      const under = floorAt(e.point, f)
      map.getCanvas().style.cursor = under === null ? '' : 'pointer'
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
          const again = now.inside ? null : floorAt(e.point, now.focus)
          if (again !== null && again !== now.focus) actions.current.preview(again)
        }, 600)
      }
    }

    const onClick = (e: maplibregl.MapMouseEvent) => {
      if (suppressPointerClick.current || live.current.locked) return
      const target = e.originalEvent.target
      if (target instanceof Element && target.closest('.b3d-facility')) return
      const { inside: isInside, focus: f } = live.current
      if (!isInside || f === null) {
        cancelCollapse()
        const under = floorAt(e.point, f)
        // A mouse has already previewed by hovering, so a click goes in. On
        // touch the first tap previews and a second tap on it goes in.
        const touch = (e.originalEvent as PointerEvent).pointerType === 'touch'
        if (under === null) actions.current.preview(null)
        else if (under === f || !touch) actions.current.enter(under)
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
    surface.addEventListener('wheel', onWheel, { passive: true, capture: true })
    window.addEventListener('pointermove', onDrag)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    window.addEventListener('blur', onBlur)
    map.on('mousemove', onMove)
    map.on('mouseout', cancelCollapse)
    map.on('click', onClick)
    window.addEventListener('keydown', onKey)
    return () => {
      cancelAnimationFrame(cameraRaf.current)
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
      map.off('mouseout', cancelCollapse)
      map.off('click', onClick)
      window.removeEventListener('keydown', onKey)
    }
}
