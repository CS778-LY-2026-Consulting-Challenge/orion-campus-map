import type maplibregl from 'maplibre-gl'
import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import type { Facility, FacilityType, Floor, MapSelection } from '../../shared/types'
import { Icon } from '../../shared/brand'
import { projector } from './camera'
import { facilityTypeIcons, markerState, markerStateLabels, type MarkerState } from './facilityState'
import { StateBadge } from './StateKey'
import { layoutMarkers } from './markerLayout'
import { compactMarkers } from './zoom'
import { SLAB, type Scene } from './scene'
import type { FloorPose } from './stack'
import type { Frame, XY } from './frame'
import { TILE_TOP } from './buildingStyle'

type Marker = {
  key: string; f: number; xy: XY; lift: number; text: string; area: number
  sub?: string; pinned?: boolean; matched?: boolean; wayfinding?: boolean; highlighted?: boolean
  /** The pin for a location picked for a new facility (#168). */
  pick?: boolean
  facility?: { id: string; type: FacilityType; state: MarkerState }
}


type Props = {
  map: maplibregl.Map
  frame: Frame
  scene: Scene
  floors: Floor[]
  facilities: Facility[]
  focus: number | null
  inside: boolean
  selected: MapSelection
  highlighted: Set<string>
  matchedRooms: Set<string>
  shownPick: { f: number; xy: XY } | null
  poses: RefObject<FloorPose[]>
  flat: boolean
  floorZoom: RefObject<number>
  planZoom: RefObject<number>
  suppressPointerClick: RefObject<boolean>
  interactionLocked: boolean
  pickingLocation: boolean
  select: (selection: MapSelection) => void
}

export function BuildingMarkers({ map, frame, scene, floors, facilities, focus, inside, selected, highlighted, matchedRooms, shownPick, poses, flat, floorZoom, planZoom, suppressPointerClick, interactionLocked, pickingLocation, select }: Props) {
  const floorIndex = useMemo(() => new Map(floors.map((floor, index) => [floor.id, index])), [floors])
  const selectedRoomId = selected?.kind === 'room' ? selected.id : null
  const markers = useMemo((): Marker[] => {
    const inFloor = inside && focus !== null
    const rooms = scene.rooms
      .filter((r) => (inFloor ? r.f === focus : matchedRooms.has(r.id)) && (r.label || r.name))
      // Name over code (#212); just the code when the name adds nothing.
      .map((r): Marker => ({
        key: `r:${r.id}`, f: r.f, xy: r.point, lift: 1.4, text: r.name ?? r.label ?? '', area: r.area,
        sub: r.name ? r.code ?? undefined : undefined,
        pinned: r.id === selectedRoomId,
        matched: matchedRooms.has(r.id),
        wayfinding: r.kind === 'toilet' || r.kind === 'lift' || r.kind === 'stairs',
      }))
    const facs = facilities
      .filter((x) => floorIndex.has(x.floorId) && (inFloor ? floorIndex.get(x.floorId) === focus : highlighted.has(x.id)))
      .map((x): Marker => ({
        key: `f:${x.id}`, f: floorIndex.get(x.floorId)!, xy: frame.toLocal(x.point), lift: 2.2, text: x.name, area: Infinity,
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
    // Label sizes change only when markers switch to compact dots, so each is
    // measured once per look. Reading a size right after moving another label
    // makes the browser lay the page out again, once per label per frame.
    const sizes = new Map<string, { w: number; h: number }>()
    let compact: boolean | null = null
    const place = () => {
      // Zoomed out, facility markers shrink to state dots (#156).
      const nowCompact = compactMarkers(map.getZoom(), { flat, floorZoom: floorZoom.current, planZoom: planZoom.current })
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
      const positions = new Map(layoutMarkers(els.filter(({ mk }) => mk.facility).map(({ mk, size }) => {
        const point = project(mk.xy, poses.current[mk.f].o + mk.lift)
        if (mk.highlighted) {
          // Keep the highlighted floor visible below even a small room's tag.
          const ground = project(mk.xy, poses.current[mk.f].o + SLAB + 0.1)
          point.y = Math.min(point.y, ground.y - size.h * 1.2 - 14)
        }
        return { id: mk.key, x: point.x, y: point.y, halfWidth: Math.max(size.w * 1.2, 18), halfHeight: Math.max(size.h * 1.2, 18) }
      })).map((point) => [point.id, point]))
      const placed: { l: number; t: number; r: number; b: number }[] = []
      for (const { mk, el, size: { w, h } } of els) {
        const p = positions.get(mk.key) ?? project(mk.xy, poses.current[mk.f].o + mk.lift)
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
  }, [map, frame, markers, flat, poses, floorZoom, planZoom])

return createPortal(
        <div inert={interactionLocked} ref={markerLayer} className={`b3d-markers${selectedRoomId === null ? '' : ' has-selected-room'}${pickingLocation ? ' is-picking' : ''}`}>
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
                  if (event.detail === 0 || !suppressPointerClick.current) {
                    select({ kind: 'facility', id })
                  }
                }}>
                <Icon name={facilityTypeIcons[type]} size={16} className="b3d-facility-type" />
                <span className="b3d-facility-name">{mk.text}</span>
                <StateBadge state={state} className="b3d-facility-state" />
              </button>
            )
          })}
        </div>,
        map.getCanvasContainer(),
      )
}
