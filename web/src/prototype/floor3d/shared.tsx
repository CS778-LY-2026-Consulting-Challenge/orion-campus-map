// PROTOTYPE (#120): throwaway helpers shared by the three variants.
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useEffect, useRef, useState } from 'react'
import { BUILDING, CENTER, FLOORS, toLngLat, type FloorName } from './data'

export const SEARCH = new URLSearchParams(window.location.search)
// ?coop=1 turns on MapLibre's cooperative gestures (two fingers to move the map
// on phones, Ctrl/Cmd + wheel to zoom on laptops) to test scroll conflicts.
export const COOPERATIVE = SEARCH.get('coop') === '1'
// ?labels=all forces every room-code label to show, even when they overlap.
export const ALL_LABELS = SEARCH.get('labels') === 'all'

const BLANK_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
  sources: {},
  layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#eef2f5' } }],
}

export const LABEL_FONT = ['Open Sans Semibold']

export type MapView = { zoom: number; pitch: number; bearing: number }

export function useMap(
  containerRef: React.RefObject<HTMLDivElement | null>,
  initial: { zoom: number; pitch: number; bearing: number },
  onLoad: (map: maplibregl.Map) => void,
) {
  const [map, setMap] = useState<maplibregl.Map | null>(null)
  const [view, setView] = useState<MapView>(initial)
  const onLoadRef = useRef(onLoad)

  useEffect(() => {
    if (!containerRef.current) return
    const m = new maplibregl.Map({
      container: containerRef.current,
      style: BLANK_STYLE,
      center: CENTER,
      ...initial,
      maxPitch: 80,
      cooperativeGestures: COOPERATIVE,
      attributionControl: false,
    })
    m.on('load', () => {
      onLoadRef.current(m)
      // Fit the whole building on screen, whatever the screen size.
      const camera = m.cameraForBounds([toLngLat(-2, -2), toLngLat(BUILDING.width + 2, BUILDING.depth + 2)], {
        padding: 24,
        bearing: initial.bearing,
      })
      if (camera?.zoom !== undefined) m.jumpTo({ center: CENTER, zoom: Math.min(camera.zoom, initial.zoom), bearing: initial.bearing, pitch: initial.pitch })
      setMap(m)
    })
    const update =() => setView({ zoom: m.getZoom(), pitch: m.getPitch(), bearing: m.getBearing() })
    m.on('move', update)
    return () => m.remove()
    // initial is a constant per variant
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [containerRef])

  return { map, view }
}

// Frames per second, measured with requestAnimationFrame.
export function useFps() {
  const [fps, setFps] = useState(0)
  useEffect(() => {
    let frames = 0
    let last = performance.now()
    let raf = 0
    const tick = (now: number) => {
      frames++
      if (now - last >= 1000) {
        setFps(Math.round((frames * 1000) / (now - last)))
        frames = 0
        last = now
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  return fps
}

export type Selected = { id: number; code: string; name: string; kind: string; floor: string } | null

// Tap or click a room in `layerIds` to select it; tap elsewhere to clear.
export function wireSelection(map: maplibregl.Map, source: string, layerIds: string[], onSelect: (s: Selected) => void) {
  let current: number | null = null
  const set = (id: number | null) => {
    if (current !== null) map.setFeatureState({ source, id: current }, { selected: false })
    current = id
    if (id !== null) map.setFeatureState({ source, id }, { selected: true })
  }
  map.on('click', (e) => {
    const hit = map.queryRenderedFeatures(e.point, { layers: layerIds }).find((f) => f.properties.kind !== 'corridor')
    if (!hit || hit.id === undefined) {
      set(null)
      onSelect(null)
      return
    }
    set(Number(hit.id))
    const p = hit.properties
    onSelect({ id: Number(hit.id), code: p.code, name: p.name, kind: p.kind, floor: p.floor })
  })
  for (const id of layerIds) {
    map.on('mouseenter', id, () => (map.getCanvas().style.cursor = 'pointer'))
    map.on('mouseleave', id, () => (map.getCanvas().style.cursor = ''))
  }
}

export const SELECTED_COLOUR: maplibregl.ExpressionSpecification = [
  'case',
  ['boolean', ['feature-state', 'selected'], false],
  '#e5484d',
  ['get', 'colour'],
]

export function FloorTabs({ floor, onChange, vertical = false }: { floor: FloorName; onChange: (f: FloorName) => void; vertical?: boolean }) {
  return (
    <div role="tablist" aria-label="Floor" style={{ display: 'flex', flexDirection: vertical ? 'column-reverse' : 'row', gap: 6 }}>
      {FLOORS.map((f) => (
        <button
          key={f}
          role="tab"
          aria-selected={f === floor}
          onClick={() => onChange(f)}
          style={{
            minWidth: 40,
            minHeight: 40,
            borderRadius: 10,
            border: '1px solid #b9c6d2',
            background: f === floor ? '#1f4e79' : '#ffffff',
            color: f === floor ? '#ffffff' : '#1f2d3a',
            fontWeight: 700,
            fontSize: 15,
            cursor: 'pointer',
          }}
        >
          {f}
        </button>
      ))}
    </div>
  )
}

// Surfaces the prototype's state on screen (prototype rule: show the state).
export function Hud({
  variant,
  floor,
  selected,
  view,
  corner = 'top-left',
}: {
  variant: string
  floor: string
  selected: Selected
  view: MapView
  corner?: 'top-left' | 'bottom-right'
}) {
  const fps = useFps()
  const [open, setOpen] = useState(corner === 'top-left' && window.innerWidth > 600)
  const place = corner === 'top-left' ? { top: 8, left: 8 } : { bottom: 70, right: 12 }
  return (
    <div
      style={{
        position: 'fixed',
        ...place,
        zIndex: 1001,
        background: 'rgba(17, 24, 39, 0.82)',
        color: '#e5f0ff',
        font: '11px/1.45 ui-monospace, Menlo, monospace',
        padding: '6px 8px',
        borderRadius: 8,
        maxWidth: 230,
      }}
    >
      <button onClick={() => setOpen(!open)} style={{ all: 'unset', cursor: 'pointer', fontWeight: 700 }}>
        PROTOTYPE #120 {open ? '▾' : '▸'}
      </button>
      {open && (
        <div>
          <div>variant: {variant}</div>
          <div>floor: {floor}</div>
          <div>selected: {selected ? `${selected.code} ${selected.name} (${selected.kind})` : '—'}</div>
          <div style={{ color: fps < 30 ? '#ff9b9b' : '#9bffb4' }}>fps: {fps}</div>
          <div>
            zoom {view.zoom.toFixed(1)} · pitch {view.pitch.toFixed(0)} · bearing {view.bearing.toFixed(0)}
          </div>
          <div>dpr: {window.devicePixelRatio} · coop gestures: {COOPERATIVE ? 'on' : 'off'}</div>
          <div>labels: {ALL_LABELS ? 'all (overlap)' : 'auto'}</div>
        </div>
      )}
    </div>
  )
}

export function RoomDetails({ selected }: { selected: Selected }) {
  if (!selected) return <p style={{ margin: 0, color: '#566b7f' }}>Tap a room to see its details.</p>
  return (
    <div>
      <strong style={{ fontSize: 17 }}>{selected.code}</strong> · {selected.name}
      <div style={{ color: '#566b7f', fontSize: 13 }}>
        Floor {selected.floor} · {selected.kind} · state: Unknown (placeholder)
      </div>
    </div>
  )
}
