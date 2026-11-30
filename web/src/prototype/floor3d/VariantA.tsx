// PROTOTYPE (#120) variant A: "Solid blocks in the page".
// The map sits inside the existing map panel. Rooms are tall solid blocks,
// one floor at a time, with a vertical floor switcher on the map and details
// in a strip under it.
import { useEffect, useRef, useState } from 'react'
import { labelsGeoJSON, roomsGeoJSON, type FloorName } from './data'
import { ALL_LABELS, FloorTabs, Hud, LABEL_FONT, RoomDetails, SELECTED_COLOUR, useMap, wireSelection, type Selected } from './shared'

export const name = 'Solid blocks in the page'

export function VariantA() {
  const ref = useRef<HTMLDivElement>(null)
  const [floor, setFloor] = useState<FloorName>('G')
  const [selected, setSelected] = useState<Selected>(null)

  const { map, view } = useMap(ref, { zoom: 18.7, pitch: 55, bearing: -25 }, (m) => {
    m.addSource('rooms', {
      type: 'geojson',
      data: roomsGeoJSON((r) => ({ base: 0, height: r.kind === 'corridor' ? 0.1 : r.kind === 'lift' ? 3.4 : 3 })),
    })
    m.addSource('labels', { type: 'geojson', data: labelsGeoJSON() })
    m.addLayer({
      id: 'rooms',
      type: 'fill-extrusion',
      source: 'rooms',
      filter: ['==', ['get', 'floor'], 'G'],
      paint: {
        'fill-extrusion-color': SELECTED_COLOUR,
        'fill-extrusion-height': ['get', 'height'],
        'fill-extrusion-base': ['get', 'base'],
        'fill-extrusion-opacity': 0.95,
      },
    })
    m.addLayer({
      id: 'labels',
      type: 'symbol',
      source: 'labels',
      filter: ['==', ['get', 'floor'], 'G'],
      layout: {
        'text-field': ['get', 'code'],
        'text-font': LABEL_FONT,
        'text-size': 12,
        'text-allow-overlap': ALL_LABELS,
      },
      paint: { 'text-color': '#102a43', 'text-halo-color': '#ffffff', 'text-halo-width': 1.5 },
    })
    wireSelection(m, 'rooms', ['rooms'], setSelected)
  })

  useEffect(() => {
    if (!map) return
    map.setFilter('rooms', ['==', ['get', 'floor'], floor])
    map.setFilter('labels', ['==', ['get', 'floor'], floor])
  }, [map, floor])

  return (
    <div>
      <Hud variant={`A · ${name}`} floor={floor} selected={selected} view={view} />
      <div style={{ position: 'relative' }}>
        <div ref={ref} style={{ height: 'min(62vh, 460px)', borderRadius: 12, overflow: 'hidden', border: '1px solid #c7d3de' }} />
        <div style={{ position: 'absolute', right: 10, top: 10 }}>
          <FloorTabs floor={floor} onChange={(f) => { setFloor(f); setSelected(null) }} vertical />
        </div>
      </div>
      <div style={{ marginTop: 10, padding: '10px 12px', background: '#ffffff', border: '1px solid #d6e0e8', borderRadius: 10 }}>
        <RoomDetails selected={selected} />
      </div>
    </div>
  )
}
