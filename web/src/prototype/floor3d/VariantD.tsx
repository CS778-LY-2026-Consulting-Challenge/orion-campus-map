// PROTOTYPE (#120) variant D: "Stacked floors".
// All floors are drawn stacked like a doll's house. The current floor is solid;
// the others fade to ghosts. Tapping a ghost floor switches to it. A floor list
// on the left doubles as a legend.
import type maplibregl from 'maplibre-gl'
import { useEffect, useRef, useState } from 'react'
import { FLOORS, labelsGeoJSON, roomsGeoJSON, type FloorName } from './data'
import { ALL_LABELS, Hud, LABEL_FONT, RoomDetails, SELECTED_COLOUR, useMap, type Selected } from './shared'

export const name = 'Stacked floors'

const STOREY = 4.5
const GHOST = 0.12

export function VariantD() {
  const ref = useRef<HTMLDivElement>(null)
  const [floor, setFloor] = useState<FloorName>('G')
  const [selected, setSelected] = useState<Selected>(null)
  const selectedId = useRef<number | null>(null)

  const { map, view } = useMap(ref, { zoom: 18.3, pitch: 62, bearing: -30 }, (m) => {
    m.addSource('rooms', {
      type: 'geojson',
      data: roomsGeoJSON((r) => {
        const base = FLOORS.indexOf(r.floor as FloorName) * STOREY
        return { base, height: base + (r.kind === 'corridor' ? 0.15 : 2.8) }
      }),
    })
    m.addSource('labels', { type: 'geojson', data: labelsGeoJSON() })
    // fill-extrusion-opacity cannot vary per feature, so one layer per floor.
    for (const f of FLOORS) {
      m.addLayer({
        id: `rooms-${f}`,
        type: 'fill-extrusion',
        source: 'rooms',
        filter: ['==', ['get', 'floor'], f],
        paint: {
          'fill-extrusion-color': SELECTED_COLOUR,
          'fill-extrusion-height': ['get', 'height'],
          'fill-extrusion-base': ['get', 'base'],
          'fill-extrusion-opacity': f === 'G' ? 1 : GHOST,
        },
      })
    }
    m.addLayer({
      id: 'labels',
      type: 'symbol',
      source: 'labels',
      filter: ['==', ['get', 'floor'], 'G'],
      layout: { 'text-field': ['get', 'code'], 'text-font': LABEL_FONT, 'text-size': 12, 'text-allow-overlap': ALL_LABELS },
      paint: { 'text-color': '#102a43', 'text-halo-color': '#ffffff', 'text-halo-width': 1.5 },
    })
  })

  const clearSelection = () => {
    if (map && selectedId.current !== null) map.setFeatureState({ source: 'rooms', id: selectedId.current }, { selected: false })
    selectedId.current = null
    setSelected(null)
  }

  const changeFloor = (f: FloorName) => {
    clearSelection()
    setFloor(f)
  }

  useEffect(() => {
    if (!map) return
    for (const f of FLOORS) map.setPaintProperty(`rooms-${f}`, 'fill-extrusion-opacity', f === floor ? 1 : GHOST)
    map.setFilter('labels', ['==', ['get', 'floor'], floor])

    // Tap the current floor to select a room; tap a ghost floor to switch to it.
    const onClick = (e: maplibregl.MapMouseEvent) => {
      const hits = map.queryRenderedFeatures(e.point, { layers: FLOORS.map((f) => `rooms-${f}`) })
      const onCurrent = hits.find((h) => h.properties.floor === floor && h.properties.kind !== 'corridor')
      if (onCurrent && onCurrent.id !== undefined) {
        if (selectedId.current !== null) map.setFeatureState({ source: 'rooms', id: selectedId.current }, { selected: false })
        selectedId.current = Number(onCurrent.id)
        map.setFeatureState({ source: 'rooms', id: selectedId.current }, { selected: true })
        const p = onCurrent.properties
        setSelected({ id: selectedId.current, code: p.code, name: p.name, kind: p.kind, floor: p.floor })
        return
      }
      const other = hits.find((h) => h.properties.floor !== floor)
      if (other) {
        if (selectedId.current !== null) map.setFeatureState({ source: 'rooms', id: selectedId.current }, { selected: false })
        selectedId.current = null
        setSelected(null)
        setFloor(other.properties.floor as FloorName)
        return
      }
      if (selectedId.current !== null) map.setFeatureState({ source: 'rooms', id: selectedId.current }, { selected: false })
      selectedId.current = null
      setSelected(null)
    }
    map.on('click', onClick)
    return () => {
      map.off('click', onClick)
    }
  }, [map, floor])

  return (
    <div>
      <Hud variant={`D · ${name}`} floor={floor} selected={selected} view={view} />
      <div style={{ display: 'flex', gap: 10, alignItems: 'stretch' }}>
        <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column-reverse', justifyContent: 'center', gap: 6 }}>
          {FLOORS.map((f) => (
            <li key={f}>
              <button
                onClick={() => changeFloor(f)}
                aria-pressed={f === floor}
                style={{
                  width: 72,
                  padding: '8px 6px',
                  borderRadius: 10,
                  border: '1px solid #b9c6d2',
                  background: f === floor ? '#1f4e79' : '#ffffff',
                  color: f === floor ? '#ffffff' : '#1f2d3a',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                Level {f}
              </button>
            </li>
          ))}
        </ol>
        <div ref={ref} style={{ flex: 1, height: 'min(62vh, 460px)', borderRadius: 12, overflow: 'hidden', border: '1px solid #c7d3de' }} />
      </div>
      <div style={{ marginTop: 10, padding: '10px 12px', background: '#ffffff', border: '1px solid #d6e0e8', borderRadius: 10 }}>
        <RoomDetails selected={selected} />
      </div>
    </div>
  )
}
