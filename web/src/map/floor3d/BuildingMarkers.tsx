import { roomWayfinding, type RoomCategory } from '../../shared/roomPresentation'
import type maplibregl from 'maplibre-gl'
import { useEffect, useMemo, useRef, type KeyboardEvent, type MouseEvent, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import type { Facility, FacilityType, Floor, MapSelection } from '../../shared/types'
import type { FloorEntrance } from '../adapter'
import { Icon } from '../../shared/brand'
import { projector } from './camera'
import { facilityTypeIcons, markerState, markerStateLabels, type MarkerState } from './facilityState'
import { StateBadge } from './StateKey'
import { markerDetail, visibleMarkers } from './markerDensity'
import { compactMarkers } from './zoom'
import { type Scene } from './scene'
import type { FloorPose } from './stack'
import type { Frame, XY } from './frame'
import { TILE_TOP } from './buildingStyle'

type Marker = {
  key: string; f: number; xy: XY; lift: number; text: string; area: number
  room?: { id: string; presentation: NonNullable<ReturnType<typeof roomWayfinding>> }
  sub?: string; pinned?: boolean; matched?: boolean; wayfinding?: boolean; highlighted?: boolean
  /** The pin for a location picked for a new facility (#168). */
  pick?: boolean
  /** A building entrance: to the outside, or into another building. */
  entrance?: boolean
  facility?: { id: string; type: FacilityType; state: MarkerState; unconfirmed: boolean }
  /** A room with an agreed category (#303): its icon, and its name when zoomed in. */
  category?: RoomCategory & { id: string }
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
  filterActive: boolean
  shownPick: { f: number; xy: XY } | null
  poses: RefObject<FloorPose[]>
  flat: boolean
  floorZoom: RefObject<number>
  planZoom: RefObject<number>
  suppressPointerClick: RefObject<boolean>
  interactionLocked: boolean
  pickingLocation: boolean
  pickLabel: string
  select: (selection: MapSelection) => void
  /** The building's entrances, labelled on their floor. */
  entrances: FloorEntrance[]
}

export function BuildingMarkers({ map, frame, scene, floors, facilities, entrances, focus, inside, selected, highlighted, matchedRooms, filterActive, shownPick, poses, flat, floorZoom, planZoom, suppressPointerClick, interactionLocked, pickingLocation, pickLabel, select }: Props) {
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
        room: roomWayfinding(r) ? { id: r.id, presentation: roomWayfinding(r)! } : undefined,
        wayfinding: r.kind === 'toilet' || r.kind === 'lift' || r.kind === 'stairs',
        category: r.category ? { id: r.id, ...r.category } : undefined,
      }))
    const facs = facilities
      .filter((x) => floorIndex.has(x.floorId) && (inFloor ? floorIndex.get(x.floorId) === focus : highlighted.has(x.id)))
      .map((x): Marker => ({
        key: `f:${x.id}`, f: floorIndex.get(x.floorId)!, xy: frame.toLocal(x.point), lift: 2.2, text: x.quantity > 1 ? `${x.name} ×${x.quantity}` : x.name, area: Infinity,
        pinned: selected?.kind === 'facility' && selected.id === x.id,
        highlighted: highlighted.has(x.id), facility: { id: x.id, type: x.type, state: markerState(x.state, x.quantity), unconfirmed: x.unconfirmed === true },
      }))
    // The floor's entrances, saying where each leads.
    const doors = (inFloor ? entrances : [])
      .filter((e) => floorIndex.get(e.floorId) === focus)
      .map((e, i): Marker => ({ key: `e:${i}`, f: focus!, xy: frame.toLocal(e.point), lift: 1.4, text: e.to ? `To ${e.to.name}` : 'Entrance', area: Infinity, entrance: true }))
    // Explicit intent takes priority; quiet wayfinding icons precede facilities, then room
    // categories, then background names.
    const rank = (marker: Marker) => marker.pick ? 6 : marker.pinned ? 5 : marker.matched || marker.highlighted ? 4
      : marker.wayfinding || marker.entrance ? 3 : marker.facility ? 2 : marker.category ? 1 : 0
    // The pin stands on the floor, so its tip marks the picked spot.
    const pin: Marker[] = shownPick?.f === focus
      ? [{ key: 'pick', f: focus, xy: shownPick.xy, lift: TILE_TOP, text: pickLabel, area: Infinity, pinned: true, pick: true }]
      : []
    return [...pin, ...doors, ...facs, ...rooms].sort((a, b) => rank(b) - rank(a) || b.area - a.area)
  }, [inside, focus, scene, facilities, floorIndex, frame, highlighted, selectedRoomId, selected, matchedRooms, shownPick, pickLabel, entrances])

  const markerEls = useRef(new Map<string, HTMLElement>())
  const markerLayer = useRef<HTMLDivElement>(null)
  useEffect(() => {
    // Marker footprints change only with compact mode or selection, so each is
    // measured once per look. Reading a size right after moving another label
    // makes the browser lay the page out again, once per label per frame.
    const sizes = new Map<string, { w: number; h: number }>()
    let compact: boolean | null = null
    let categoryNames: boolean | null = null
    const place = () => {
      // Zoomed out, facility markers shrink to state dots (#156).
      const nowCompact = compactMarkers(map.getZoom(), { flat, floorZoom: floorZoom.current, planZoom: planZoom.current })
      const relativeZoom = map.getZoom() - (flat ? planZoom.current : floorZoom.current)
      // Room categories show only their icon until the floor is zoomed in past its opening view (#303):
      // with names, they would crowd each other out on a phone.
      const nowCategoryNames = markerDetail(relativeZoom) > 0
      if (nowCompact !== compact || nowCategoryNames !== categoryNames) {
        compact = nowCompact
        categoryNames = nowCategoryNames
        markerLayer.current?.classList.toggle('is-compact', compact)
        markerLayer.current?.classList.toggle('shows-category-names', categoryNames)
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
      const viewport = map.getContainer()
      const positions = new Map(visibleMarkers(els.map(({ mk, el, size }) => {
        const point = project(mk.xy, poses.current[mk.f].o + mk.lift)
        return { id: mk.key, x: point.x, y: point.y, halfWidth: size.w, halfHeight: size.h,
          group: mk.room ? (mk.room.presentation.tone === 'circulation' ? mk.room.presentation.icon : 'toilet')
            : mk.facility ? 'facility' : mk.entrance ? 'entrance' : mk.category ? `category:${mk.category.icon}` : 'name',
          tier: mk.category ? 1 : mk.room || mk.facility || mk.entrance || mk.pick ? 0 : 2,
          matchesFilter: !!(mk.matched || mk.highlighted || mk.pick),
          required: !!(mk.pick || mk.pinned || mk.matched || mk.highlighted || mk.entrance || document.activeElement === el) }
      }), viewport.clientWidth, viewport.clientHeight, relativeZoom, filterActive || highlighted.size > 0 || matchedRooms.size > 0)
        .map((point) => [point.id, point]))
      for (const { mk, el } of els) {
        const p = positions.get(mk.key)
        el.style.visibility = p ? 'visible' : 'hidden'
        if (p) el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%) scale(var(--marker-scale, 1))`
      }
    }
    map.on('render', place)
    place()
    return () => {
      map.off('render', place)
    }
  }, [map, frame, markers, flat, poses, floorZoom, planZoom, highlighted, matchedRooms, filterActive])

// Room markers select their room, by tap or keyboard. A tap that ended a drag does nothing.
  const selectsRoom = (id: string) => ({
    onKeyDown: (event: KeyboardEvent) => { if (event.key !== 'Escape') event.stopPropagation() },
    onClick: (event: MouseEvent) => {
      event.stopPropagation()
      if (event.detail === 0 || !suppressPointerClick.current) select({ kind: 'room', id })
    },
  })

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
            if (mk.room) {
              const { id, presentation } = mk.room
              const label = `${presentation.label}${mk.sub ? ` · ${mk.sub}` : ''}`
              return <button key={mk.key} ref={ref} type="button" aria-label={label} aria-pressed={!!mk.pinned}
                className={`b3d-room-icon is-${presentation.tone}${mk.pinned ? ' is-selected' : ''}${mk.matched ? ' is-match' : ''}`}
                {...selectsRoom(id)}>
                <Icon name={presentation.icon} size={16} />
                <span className="b3d-room-tooltip" aria-hidden="true"><strong>{presentation.label}</strong>{mk.sub && <small>{mk.sub}</small>}</span>
              </button>
            }
            if (mk.entrance) {
              return (
                <div key={mk.key} ref={ref} className="b3d-label is-entrance" aria-hidden="true">
                  <Icon name="entrance" size={14} />
                  <strong>{mk.text}</strong>
                </div>
              )
            }
            if (mk.category) {
              const { id, icon } = mk.category
              // Name and code, as room labels have them (#212), so a code can be found on the floor.
              const label = `${mk.text}${mk.sub ? ` · ${mk.sub}` : ''}, ${mk.category.label}`
              return <button key={mk.key} ref={ref} type="button" aria-label={label} aria-pressed={!!mk.pinned} title={label}
                className={`b3d-category${mk.pinned ? ' is-selected' : ''}${mk.matched ? ' is-match' : ''}`}
                {...selectsRoom(id)}>
                <Icon name={icon} size={16} />
                <span className="b3d-category-name">{mk.text}{mk.sub && <small>{mk.sub}</small>}</span>
              </button>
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
            const { id, type, state, unconfirmed } = mk.facility
            const on = selected?.kind === 'facility' && selected.id === id
            // The state is said in words and shown by the badge's icon, not by colour alone (#156).
            const label = `${mk.text}, ${markerStateLabels[state]}${unconfirmed ? ', Unconfirmed' : ''}`
            return (
              <button key={mk.key} ref={ref} type="button" aria-label={label} aria-pressed={on} title={label}
                className={`b3d-facility is-${state}${unconfirmed ? ' is-unconfirmed' : ''}${mk.highlighted ? ' is-highlighted' : ''}${on ? ' is-selected' : ''}`}
                onClick={(event) => {
                  // Keyboard activation has no pointer click count.
                  if (event.detail === 0 || !suppressPointerClick.current) {
                    select({ kind: 'facility', id })
                  }
                }}>
                <Icon name={facilityTypeIcons[type]} size={16} className="b3d-facility-type" />
                <span className="b3d-facility-name">{mk.text}</span>
                <span className="b3d-room-tooltip" aria-hidden="true">{label}</span>
                <StateBadge state={state} className="b3d-facility-state" />
              </button>
            )
          })}
        </div>,
        map.getCanvasContainer(),
      )
}
