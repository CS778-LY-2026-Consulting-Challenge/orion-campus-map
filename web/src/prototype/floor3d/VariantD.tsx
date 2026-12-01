// PROTOTYPE (#120) variant D: "Stacked floors, polished" (MapLibre only).
// A made-up seven-storey building with three states:
// - Whole building: the floors sit together under a roof, no floor picked.
// - Preview: move the mouse over a floor and it shows on its own, solid and
//   furnished, while the floors above spread upward as faded ghosts. The camera
//   does not move. Move to an empty area and the building closes up again.
// - Inside: click a floor to zoom in on it. The other floors stay as ghosts,
//   rooms and facilities open cards, and only a click on an empty area takes
//   you back to the whole building.
import maplibregl from 'maplibre-gl'
import { useEffect, useMemo, useRef, useState } from 'react'
import { toLngLat } from './data'
import { Hud, useMap } from './shared'
import { furnitureGeoJSON } from './tower/furniture'
import { D, FACILITIES, FACILITY_LABEL, FOOTPRINT, LEVELS, ROOMS, SLAB, STOREY, W, edges, facade, facilityById, roomById, slabs, tiles, walls, type Facility, type Room } from './tower/model'
import { ACCENT, FloorRail, FloorSheet, OverviewSheet, PlanToggle, STATE, T, TOWER_CSS, TopBar, UI_FONT, ViewButtons } from './tower/TowerUI'

export const name = 'Stacked floors, polished'

const N = LEVELS.length
// The building floats this high above the (invisible) ground, so floors below
// a picked one have room to move down when the building comes apart.
const BASE = 120
// Cut the building data into zoom-16 tiles (about 600 m, still 7 cm precise):
// one tile holds the whole building, so it is drawn even though the ground
// MapLibre sees is some way from the floating building.
const TILE_ZOOM = 16
const ROOF = BASE + N * STOREY
const HOVER_GAP = 5 // metres between floors while previewing (an exploded view)
const PART = 8 // extra metres the floors above and below the previewed one move away
const INSIDE_GAP = 18 // and once you are inside: the building fully taken apart
const GHOST = 0.13 // opacity of the other floors
const OVERVIEW = { pitch: 58, bearing: -32 }
const INSIDE = { pitch: 50, bearing: -24 }
const OVERVIEW_ELEVATION = BASE + (N * STOREY) / 2
const COLLAPSE_DELAY = 200 // ms on an empty area before the building closes up
const SEL = ['boolean', ['feature-state', 'selected'], false] as maplibregl.ExpressionSpecification
const HOV = ['boolean', ['feature-state', 'hover'], false] as maplibregl.ExpressionSpecification
const PARTS = ['slab', 'edge', 'tile', 'furn', 'wall', 'facade'] as const
const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const STAGGER = 110 // ms between floors in the opening build-up
// Keep the building clear of the floor rail (right) and the sheet (bottom).
const pad = (el: HTMLElement) =>
  el.clientWidth < 600 ? { top: 150, bottom: 290, left: 0, right: 84 } : { top: 110, bottom: 190, left: 20, right: 250 }

type Sel = { kind: 'room' | 'facility'; id: number } | null

const onFloor = (f: number): maplibregl.FilterSpecification => ['==', ['get', 'f'], f]
const num = (e: maplibregl.ExpressionSpecification | number, o: number): maplibregl.ExpressionSpecification => ['+', e, o]

// Each floor's height offset and opacity.
// - No floor picked: the floors sit together as one building.
// - Previewing: the building is exploded evenly around its middle, a gap
//   between every floor, and the floors above and below the previewed one
//   part further, so moving the mouse up and down flips through the floors.
// - Inside: from where the picked floor already is, the others move much
//   further away, up and down. In the flat plan view they are hidden.
const MID = (N - 1) / 2
// Where each floor sits in the even exploded view, before parting.
const exploded = (i: number) => BASE + i * STOREY + (i - MID) * HOVER_GAP
function targets(focus: number | null, inside: boolean, flat = false) {
  return LEVELS.map((_, i) => {
    if (focus === null) return { o: BASE + i * STOREY, a: 1 }
    if (!inside) return { o: exploded(i) + Math.sign(i - focus) * PART, a: i === focus ? 1 : GHOST }
    return { o: exploded(focus) + (i - focus) * (STOREY + INSIDE_GAP), a: i === focus ? 1 : flat ? 0 : GHOST * 0.6 }
  })
}

// Labels floating just above the floor you are inside, drawn as HTML so they
// sit at the floor's height (MapLibre symbol labels stay on the ground).
type Label = { key: string; f: number; x: number; y: number; text: string; sub?: string; kind: 'room' | 'facility'; color?: string }
function labelsFor(f: number): Label[] {
  const rooms = ROOMS.filter((r) => r.floor === f && !['corridor', 'void', 'store'].includes(r.kind) && r.w * r.h >= 6).map((r): Label => ({
    key: `r${r.id}`, f, x: r.x + r.w / 2, y: r.y + r.h / 2, kind: 'room',
    text: r.kind === 'toilet' ? 'WC' : r.kind === 'lift' ? 'Lift' : r.kind === 'stairs' ? 'Stairs' : r.name,
    sub: r.w * r.h >= 60 ? r.code : undefined,
  }))
  const facs = FACILITIES.filter((x) => x.floor === f && !['toilet', 'study'].includes(x.type)).map((x): Label => ({
    key: `f${x.id}`, f, x: x.x, y: x.y, kind: 'facility', text: FACILITY_LABEL[x.type], color: STATE[x.state].color,
  }))
  return [...rooms, ...facs]
}

export function VariantD() {
  const ref = useRef<HTMLDivElement>(null)
  const [inside, setInside] = useState(false)
  const [focus, setFocus] = useState<number | null>(null)
  const [sel, setSel] = useState<Sel>(null)
  const [flat, setFlat] = useState(false)
  const live = useRef({ inside, focus, flat })
  live.current = { inside, focus, flat }
  // Start with every floor flat and invisible; the first animation builds the
  // building up one floor at a time.
  const cur = useRef(targets(null, false).map((t) => (REDUCED ? { ...t } : { o: t.o - 12, a: 0 })))
  const roof = useRef(REDUCED ? 1 : 0)
  const startAt = useRef<number[]>(LEVELS.map((_, f) => performance.now() + 400 + f * STAGGER))
  const raf = useRef(0)
  const fitZoom = useRef(17.6)
  const planZoom = useRef(18)

  const { map, view } = useMap(ref, { zoom: 17.6, ...OVERVIEW }, (m) => {
    m.setCenterClampedToGround(false)
    m.setLight({ anchor: 'map', color: '#ffffff', intensity: 0.5, position: [1.3, 210, 36] })
    m.setPaintProperty('background', 'background-color', T.bg)
    m.addSource('slab', { type: 'geojson', data: slabs(), maxzoom: TILE_ZOOM })
    m.addSource('edge', { type: 'geojson', data: edges(), maxzoom: TILE_ZOOM })
    m.addSource('tile', { type: 'geojson', data: tiles(), maxzoom: TILE_ZOOM })
    m.addSource('wall', { type: 'geojson', data: walls(), promoteId: 'rid', maxzoom: TILE_ZOOM })
    m.addSource('facade', { type: 'geojson', data: facade(), maxzoom: TILE_ZOOM })
    m.addSource('furn', { type: 'geojson', data: furnitureGeoJSON(), promoteId: 'fid', maxzoom: TILE_ZOOM })
    for (let f = 0; f < N; f++) {
      const o = cur.current[f].o
      const common = { 'fill-extrusion-base': num(['get', 'b'], o), 'fill-extrusion-height': num(['get', 'h'], o) }
      m.addLayer({ id: `slab-${f}`, type: 'fill-extrusion', source: 'slab', filter: onFloor(f), paint: { ...common, 'fill-extrusion-color': ['get', 'c'] } })
      m.addLayer({ id: `edge-${f}`, type: 'fill-extrusion', source: 'edge', filter: onFloor(f), paint: { ...common, 'fill-extrusion-color': '#8aa0b8' } })
      m.addLayer({ id: `tile-${f}`, type: 'fill-extrusion', source: 'tile', filter: onFloor(f),
        paint: { ...common, 'fill-extrusion-color': ['case', SEL, ACCENT, HOV, '#ffd9c4', ['get', 'c']] } })
      m.addLayer({ id: `furn-${f}`, type: 'fill-extrusion', source: 'furn', filter: onFloor(f), layout: { visibility: 'none' }, paint: { ...common, 'fill-extrusion-color': ['case', SEL, '#ffd166', ['get', 'c']] } })
      m.addLayer({ id: `wall-${f}`, type: 'fill-extrusion', source: 'wall', filter: onFloor(f), paint: { ...common, 'fill-extrusion-color': ['case', SEL, '#ff9a6b', ['get', 'c']], 'fill-extrusion-vertical-gradient': true } })
      m.addLayer({ id: `facade-${f}`, type: 'fill-extrusion', source: 'facade', filter: onFloor(f), paint: { ...common, 'fill-extrusion-color': ['get', 'c'] } })
    }
    // A roof over the whole building, shown only when the floors are together.
    m.addLayer({ id: 'roof', type: 'fill-extrusion', source: 'slab', filter: onFloor(N - 1),
      paint: { 'fill-extrusion-base': ROOF - 0.25, 'fill-extrusion-height': ROOF, 'fill-extrusion-color': '#d3dbe4', 'fill-extrusion-opacity': 0 } })
    m.scrollZoom.disable()
  })

  const overviewCam = () => ({ center: toLngLat(W / 2, D / 2), elevation: OVERVIEW_ELEVATION, zoom: fitZoom.current, ...OVERVIEW })
  const planCam = (f: number) => ({ center: toLngLat(W / 2, D / 2), elevation: targets(f, true)[f].o, zoom: planZoom.current, pitch: 0, bearing: 0 })
  const insideCam = (f: number) => ({ center: toLngLat(W / 2, D / 2), elevation: targets(f, true)[f].o + 1, zoom: fitZoom.current + (window.innerWidth < 600 ? 0.4 : 0.75), ...INSIDE })

  // First camera: fit the footprint, then step back for the height of the stack.
  useEffect(() => {
    if (!map) return
    const cam = map.cameraForBounds(FOOTPRINT, { padding: pad(map.getContainer()), bearing: OVERVIEW.bearing })
    // Phones have room below the stack, so the building can be a little bigger.
    // Step back a little so the floors have room to come apart around a preview.
    fitZoom.current = (cam?.zoom ?? 18) + (map.getContainer().clientWidth < 600 ? -0.15 : -0.45)
    planZoom.current = map.cameraForBounds(FOOTPRINT, { padding: pad(map.getContainer()), bearing: 0, pitch: 0 })?.zoom ?? 18
    map.jumpTo({ ...overviewCam(), padding: pad(map.getContainer()) })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map])

  // Animate each floor (and the roof) toward its target.
  useEffect(() => {
    if (!map) return
    const goal = targets(focus, inside, flat)
    const roofGoal = focus === null ? 1 : 0
    const apply = (f: number) => {
      const { o, a } = cur.current[f]
      const on = f === focus
      const tileLift = ['case', SEL, 0.3, 0] as maplibregl.ExpressionSpecification
      for (const p of PARTS) {
        const id = `${p}-${f}`
        map.setPaintProperty(id, 'fill-extrusion-base', num(['get', 'b'], o))
        map.setPaintProperty(id, 'fill-extrusion-height', p === 'tile' ? ['+', ['get', 'h'], o, tileLift] : num(['get', 'h'], o))
        const visible = a > 0.01 && (p !== 'furn' || on)
        map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none')
      }
      map.setPaintProperty(`slab-${f}`, 'fill-extrusion-opacity', a)
      map.setPaintProperty(`tile-${f}`, 'fill-extrusion-opacity', a)
      map.setPaintProperty(`furn-${f}`, 'fill-extrusion-opacity', a)
      // Solid walls on the floor in view, for a clear 3D read; ghosts stay faint.
      map.setPaintProperty(`wall-${f}`, 'fill-extrusion-opacity', a)
      map.setPaintProperty(`facade-${f}`, 'fill-extrusion-opacity', on ? (inside ? 0.12 : 0.22) : a * 0.5)
      map.setPaintProperty(`edge-${f}`, 'fill-extrusion-opacity', on ? a : Math.min(0.5, a * 3.5))
      map.setPaintProperty(`edge-${f}`, 'fill-extrusion-color', on ? ACCENT : '#8aa0b8')
    }
    const ease = (from: number, to: number, snap: number) => (Math.abs(to - from) < snap ? to : from + (to - from) * 0.18)
    const step = () => {
      let moving = false
      const now = performance.now()
      cur.current.forEach((c, f) => {
        if (now < startAt.current[f]) {
          moving = true
          apply(f)
          return
        }
        const no = ease(c.o, goal[f].o, 0.02)
        const na = ease(c.a, goal[f].a, 0.005)
        if (no !== c.o || na !== c.a) moving = true
        c.o = no
        c.a = na
        apply(f)
      })
      if (now >= startAt.current[N - 1]) {
        const r = ease(roof.current, roofGoal, 0.01)
        if (r !== roof.current) moving = true
        roof.current = r
      }
      map.setPaintProperty('roof', 'fill-extrusion-opacity', roof.current)
      map.setLayoutProperty('roof', 'visibility', roof.current > 0.01 ? 'visible' : 'none')
      if (moving) raf.current = requestAnimationFrame(step)
    }
    cancelAnimationFrame(raf.current)
    step()
    if (inside) map.scrollZoom.enable()
    else map.scrollZoom.disable()
    return () => cancelAnimationFrame(raf.current)
  }, [map, inside, focus, flat])

  // Selection highlight.
  const shown = useRef<Sel>(null)
  useEffect(() => {
    if (!map) return
    const set = (s: Sel, v: boolean) => {
      if (!s) return
      if (s.kind === 'room') {
        map.setFeatureState({ source: 'tile', id: s.id }, { selected: v })
        map.setFeatureState({ source: 'wall', id: s.id }, { selected: v })
      } else map.setFeatureState({ source: 'furn', id: s.id }, { selected: v })
    }
    set(shown.current, false)
    set(sel, true)
    shown.current = sel
  }, [map, sel])

  // Camera moves are animated here: easeTo leaves the centre's height alone,
  // and setting the height during an easeTo stops it.
  const camRaf = useRef(0)
  const moveTo = (cam: ReturnType<typeof overviewCam>, duration: number) => {
    if (!map) return
    const from = { c: map.getCenter(), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing(), elevation: map.getCenterElevation() }
    const to = { c: maplibregl.LngLat.convert(cam.center), ...cam }
    // Turn the short way round.
    const db = ((to.bearing - from.bearing + 540) % 360) - 180
    const padding = pad(map.getContainer())
    const t0 = performance.now()
    cancelAnimationFrame(camRaf.current)
    const lerp = (x: number, y: number, k: number) => x + (y - x) * k
    const tick = () => {
      const t = REDUCED ? 1 : Math.min(1, (performance.now() - t0) / duration)
      const k = 1 - (1 - t) ** 3
      map.jumpTo({
        center: [lerp(from.c.lng, to.c.lng, k), lerp(from.c.lat, to.c.lat, k)],
        zoom: lerp(from.zoom, to.zoom, k), pitch: lerp(from.pitch, to.pitch, k), bearing: from.bearing + db * k,
        elevation: lerp(from.elevation, to.elevation, k), padding,
      })
      if (t < 1) camRaf.current = requestAnimationFrame(tick)
    }
    tick()
  }
  const enter = (f: number) => {
    setSel(null)
    setFocus(f)
    setInside(true)
    moveTo(live.current.flat ? planCam(f) : insideCam(f), 900)
  }
  const back = () => {
    setSel(null)
    setInside(false)
    setFlat(false)
    setFocus(null)
    moveTo(overviewCam(), 900)
  }
  const preview = (f: number | null) => {
    if (!live.current.inside) setFocus(f)
  }
  const enterRef = useRef(enter)
  const backRef = useRef(back)
  enterRef.current = enter
  backRef.current = back

  const flyTo = (x: number, y: number) =>
    map && moveTo({ center: toLngLat(x, y), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing(), elevation: map.getCenterElevation() }, 600)
  const flyRef = useRef(flyTo)
  flyRef.current = flyTo

  // Before going in: hover previews the floor under the mouse, an empty area
  // closes the building up, a click goes in (on touch, the first tap previews).
  // Inside: hover lights up rooms, a click selects a room or a facility, and a
  // click on an empty area goes back to the whole building.
  useEffect(() => {
    if (!map) return
    const el = map.getCanvasContainer()
    let collapse = 0
    const cancelCollapse = () => {
      clearTimeout(collapse)
      collapse = 0
    }
    let acc = 0
    let last = 0
    const onWheel = (e: WheelEvent) => {
      if (live.current.inside) return
      e.preventDefault()
      if (e.ctrlKey) {
        map.setZoom(map.getZoom() - e.deltaY * 0.01)
        return
      }
      acc += e.deltaY
      const now = performance.now()
      if (Math.abs(acc) < 60 || now - last < 140) return
      const dir = acc > 0 ? -1 : 1
      acc = 0
      last = now
      cancelCollapse()
      setFocus((f) => (f === null ? (dir > 0 ? 0 : N - 1) : Math.min(N - 1, Math.max(0, f + dir))))
    }
    let hovered: number | null = null
    let recheck = 0
    const onMove = (e: maplibregl.MapMouseEvent) => {
      const { inside: ins, focus: fo } = live.current
      if (!ins) {
        const f = floorUnder(map, e.point, fo)
        map.getCanvas().style.cursor = f === null ? '' : 'pointer'
        if (f !== null) {
          cancelCollapse()
          if (f !== fo) setFocus(f)
          // The building explodes when the first floor is previewed, which moves
          // the floors under a still mouse: look again once it has settled.
          if (fo === null) {
            clearTimeout(recheck)
            recheck = window.setTimeout(() => {
              const { inside: i2, focus: f2 } = live.current
              const again = i2 ? null : floorUnder(map, e.point, f2)
              if (again !== null && again !== f2) setFocus(again)
            }, 600)
          }
        } else if (fo !== null && !collapse) {
          collapse = window.setTimeout(() => {
            collapse = 0
            if (!live.current.inside) setFocus(null)
          }, COLLAPSE_DELAY)
        }
        return
      }
      const id = fo === null ? null : roomAt(map, e.point, fo, cur.current[fo].o)?.id ?? null
      if (id === hovered) return
      if (hovered !== null) map.setFeatureState({ source: 'tile', id: hovered }, { hover: false })
      hovered = id
      if (id !== null) map.setFeatureState({ source: 'tile', id }, { hover: true })
      map.getCanvas().style.cursor = id === null ? '' : 'pointer'
    }
    // Leaving the map for a panel keeps the preview, so its button stays usable.
    const onOut = () => cancelCollapse()
    const onClick = (e: maplibregl.MapMouseEvent) => {
      const { inside: ins, focus: fo } = live.current
      if (!ins || fo === null) {
        const f = floorUnder(map, e.point, fo)
        cancelCollapse()
        // A mouse has already previewed by hovering, so a click goes in. On
        // touch the first tap previews and a second tap on it goes in.
        const touch = (e.originalEvent as PointerEvent).pointerType === 'touch'
        if (f === null) setFocus(null)
        else if (f === fo || !touch) enterRef.current(f)
        else setFocus(f)
        return
      }
      // Facilities are small: take the nearest one close to the tap, then the room.
      const fac = facilityAt(map, e.point, fo, cur.current[fo].o)
      if (fac) {
        setSel({ kind: 'facility', id: fac.id })
        flyRef.current(fac.x, fac.y)
        return
      }
      const rm = roomAt(map, e.point, fo, cur.current[fo].o)
      if (rm) {
        setSel({ kind: 'room', id: rm.id })
        flyRef.current(rm.x + rm.w / 2, rm.y + rm.h / 2)
        return
      }
      // A click on the building clears the card; a click on empty space goes
      // back to the whole building.
      if (onBuilding(map, e.point, cur.current)) setSel(null)
      else backRef.current()
    }
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA')) return
      const { inside: ins, focus: fo } = live.current
      if (!ins && e.key === 'ArrowUp') setFocus(fo === null ? 0 : Math.min(N - 1, fo + 1))
      if (!ins && e.key === 'ArrowDown') setFocus(fo === null ? N - 1 : Math.max(0, fo - 1))
      if (!ins && e.key === 'Enter' && fo !== null) enterRef.current(fo)
      if (e.key === 'Escape') backRef.current()
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    map.on('mousemove', onMove)
    map.on('mouseout', onOut)
    map.on('click', onClick)
    window.addEventListener('keydown', onKey)
    return () => {
      cancelCollapse()
      clearTimeout(recheck)
      el.removeEventListener('wheel', onWheel)
      map.off('mousemove', onMove)
      map.off('mouseout', onOut)
      map.off('click', onClick)
      window.removeEventListener('keydown', onKey)
    }
  }, [map])

  // Floating labels for the floor you are inside, moved on every map frame.
  const labels = useMemo(() => (inside && focus !== null ? labelsFor(focus) : []), [inside, focus])
  const labelEls = useRef(new Map<string, HTMLDivElement>())
  const labelsLive = useRef(labels)
  labelsLive.current = labels
  useEffect(() => {
    if (!map) return
    const place = () => {
      const z = map.getZoom()
      for (const l of labelsLive.current) {
        const el = labelEls.current.get(l.key)
        if (!el) continue
        const p = project3d(map, l.x, l.y, cur.current[l.f].o + SLAB + (l.kind === 'facility' ? 2.3 : 1.4))
        el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, -50%)`
        // Facility names only once zoomed in enough to fit.
        el.style.opacity = l.kind === 'facility' ? (z > fitZoom.current + 1.2 ? '1' : '0') : '1'
      }
    }
    map.on('render', place)
    place()
    return () => {
      map.off('render', place)
    }
  }, [map, labels])

  const pick = ({ room, facility }: { room?: Room; facility?: Facility }) => {
    const f = room ? room.floor : facility!.floor
    const already = inside && focus === f
    if (!already) enter(f)
    setTimeout(() => {
      setSel(room ? { kind: 'room', id: room.id } : { kind: 'facility', id: facility!.id })
      if (room) flyRef.current(room.x + room.w / 2, room.y + room.h / 2)
      else flyRef.current(facility!.x, facility!.y)
    }, already ? 0 : 950)
  }

  const room = sel?.kind === 'room' ? roomById(sel.id) : null
  const fac = sel?.kind === 'facility' ? facilityById(sel.id) : null

  return (
    <div className="d-root" style={{ position: 'fixed', inset: 0, zIndex: 1000, background: T.bg, fontFamily: UI_FONT, color: T.ink, overflow: 'hidden' }}>
      <style>{TOWER_CSS}</style>
      <div ref={ref} style={{ position: 'absolute', inset: 0 }} />
      <div aria-hidden="true" style={{ position: 'absolute', inset: 0, zIndex: 2, pointerEvents: 'none', overflow: 'hidden' }}>
        {labels.map((l) => (
          <div key={l.key} ref={(el) => { if (el) labelEls.current.set(l.key, el); else labelEls.current.delete(l.key) }}
            style={{ position: 'absolute', left: 0, top: 0, whiteSpace: 'nowrap', transition: 'opacity 0.2s', willChange: 'transform',
              ...(l.kind === 'room'
                ? { font: '700 11px system-ui, sans-serif', color: T.ink, background: 'rgba(255,255,255,0.88)', padding: '2px 6px', borderRadius: 6, boxShadow: '0 1px 4px rgba(19,38,58,0.18)', textAlign: 'center', lineHeight: 1.2 }
                : { font: '700 10px system-ui, sans-serif', color: '#fff', background: l.color, padding: '1px 6px', borderRadius: 99 }) }}>
            {l.text}
            {l.sub && <div style={{ fontWeight: 600, fontSize: 9, color: T.muted }}>{l.sub}</div>}
          </div>
        ))}
      </div>
      <TopBar floor={inside ? focus : null} onBack={back} onPick={pick} />
      <div className="d-side" style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', zIndex: 3, display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'flex-end' }}>
        <FloorRail focus={focus} inside={inside} onPreview={preview} onEnter={(f) => (inside && f === focus ? undefined : enter(f))} />
        {inside && focus !== null && <PlanToggle flat={flat} onToggle={() => { setFlat(!flat); moveTo(flat ? insideCam(focus) : planCam(focus), 700) }} />}
        <div className="d-viewbtns"><ViewButtons bearing={view.bearing}
          onZoom={(d) => map?.easeTo({ zoom: map.getZoom() + d, duration: 300 })}
          onRotate={(d) => map?.easeTo({ bearing: map.getBearing() + d, duration: 400 })}
          onReset={() => moveTo(inside && focus !== null ? (flat ? planCam(focus) : insideCam(focus)) : overviewCam(), 500)} /></div>
      </div>
      {inside && focus !== null
        ? <FloorSheet floor={focus} room={room} facility={fac} onClose={() => setSel(null)} />
        : <OverviewSheet focus={focus} onEnter={() => focus !== null && enter(focus)} />}
      <Hud variant={`D · ${name}`} floor={focus === null ? 'All' : LEVELS[focus].name}
        selected={room ? { id: room.id, code: room.code, name: room.name, kind: room.kind, floor: LEVELS[room.floor].name } : null} view={view} corner="bottom-right" />
    </div>
  )
}

// Which floor the pointer is over, or null for an empty area. The building is
// cut into one band per floor along its centre line, at the pointer's position
// along the building, using the even exploded view (without the parting).
// Each band reaches halfway into the gaps around its floor, so the targets are
// big. The previewed floor sits at its place in that view (only the others
// part), so the pointer is always on it, and moving up or down walks through
// the floors in order, each one coming down or up to meet the pointer.
function floorUnder(map: maplibregl.Map, pt: maplibregl.Point, focus: number | null) {
  const offs = LEVELS.map((_, i) => (focus === null ? BASE + i * STOREY : exploded(i)))
  const a = project3d(map, 0, D / 2, BASE)
  const b = project3d(map, W, D / 2, BASE)
  const t = (pt.x - a.x) / (b.x - a.x || 1)
  if (t < -0.12 || t > 1.12) return null
  const x = Math.min(1, Math.max(0, t)) * W
  const front = project3d(map, x, 0, offs[0]).y
  const back = project3d(map, x, D, offs[N - 1] + STOREY).y
  if (pt.y > front + 8 || pt.y < back - 8) return null
  for (let i = N - 1; i >= 1; i--) {
    const split = (offs[i - 1] + STOREY + offs[i]) / 2
    if (pt.y <= project3d(map, x, D / 2, split).y) return i
  }
  return 0
}

// Picking by geometry: project the plan onto the screen with the same camera
// matrix as the drawing. (MapLibre's own hit test ignores the raised camera
// centre, so it misses what is drawn.)
function roomAt(map: maplibregl.Map, pt: maplibregl.Point, f: number, o: number) {
  const z = o + SLAB + 0.1
  return ROOMS.find((r) => r.floor === f && r.kind !== 'corridor' && r.kind !== 'void' &&
    inside2d(pt, [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]].map(([x, y]) => project3d(map, x, y, z)))) ?? null
}

function facilityAt(map: maplibregl.Map, pt: maplibregl.Point, f: number, o: number) {
  let best: Facility | null = null
  let bestD = 18 // px
  for (const x of FACILITIES) {
    if (x.floor !== f) continue
    const p = project3d(map, x.x, x.y, o + SLAB + 1)
    const d = Math.hypot(p.x - pt.x, p.y - pt.y)
    if (d < bestD) {
      best = x
      bestD = d
    }
  }
  return best
}

// Whether the point is over any visible floor's box.
function onBuilding(map: maplibregl.Map, pt: maplibregl.Point, floors: { o: number; a: number }[]) {
  const corners: [number, number][] = [[0, 0], [W, 0], [W, D], [0, D]]
  return floors.some(({ o, a }) => a > 0.01 &&
    inside2d(pt, hull(corners.flatMap(([x, y]) => [project3d(map, x, y, o), project3d(map, x, y, o + STOREY)]))))
}

function inside2d(p: { x: number; y: number }, poly: { x: number; y: number }[]) {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const a = poly[i]
    const c = poly[j]
    if (a.y > p.y !== c.y > p.y && p.x < ((c.x - a.x) * (p.y - a.y)) / (c.y - a.y) + a.x) hit = !hit
  }
  return hit
}

// Convex hull of screen points (monotone chain).
function hull(pts: { x: number; y: number }[]) {
  const s = [...pts].sort((a, b) => a.x - b.x || a.y - b.y)
  const cross = (o: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)
  const half = (list: { x: number; y: number }[]) => {
    const out: { x: number; y: number }[] = []
    for (const p of list) {
      while (out.length >= 2 && cross(out[out.length - 2], out[out.length - 1], p) <= 0) out.pop()
      out.push(p)
    }
    return out.slice(0, -1)
  }
  return [...half(s), ...half([...s].reverse())]
}

// Screen position of a building point (metres) at a height above the ground.
// MapLibre's project() only knows the ground, so use the camera matrix that
// custom 3D layers use.
function project3d(map: maplibregl.Map, x: number, y: number, alt: number) {
  const m = map.transform.getProjectionDataForCustomLayer(false).mainMatrix
  const c = maplibregl.MercatorCoordinate.fromLngLat(toLngLat(x, y), alt)
  const cx = m[0] * c.x + m[4] * c.y + m[8] * c.z + m[12]
  const cy = m[1] * c.x + m[5] * c.y + m[9] * c.z + m[13]
  const cw = m[3] * c.x + m[7] * c.y + m[11] * c.z + m[15]
  const { clientWidth: w, clientHeight: h } = map.getContainer()
  return { x: ((cx / cw + 1) / 2) * w, y: ((1 - cy / cw) / 2) * h }
}
