// PROTOTYPE (#120) variant B: "Full-screen cut-away".
// Takes over the whole screen like a phone map app. Rooms are flat coloured
// floor tiles with thin walls (a cut-away look), floor tabs along the top and
// a bottom sheet for details.
import type maplibregl from 'maplibre-gl'
import { useEffect, useRef, useState } from 'react'
import { labelsGeoJSON, roomsGeoJSON, slabGeoJSON, wallsGeoJSON, type FloorName } from './data'
import { ALL_LABELS, FloorTabs, Hud, LABEL_FONT, RoomDetails, SELECTED_COLOUR, useMap, wireSelection, type Selected } from './shared'

export const name = 'Full-screen cut-away'

export function VariantB() {
  const ref = useRef<HTMLDivElement>(null)
  const [floor, setFloor] = useState<FloorName>('G')
  const [selected, setSelected] = useState<Selected>(null)

  const { map, view } = useMap(ref, { zoom: 18.9, pitch: 50, bearing: -15 }, (m) => {
    m.addSource('slab', { type: 'geojson', data: slabGeoJSON() })
    m.addSource('rooms', { type: 'geojson', data: roomsGeoJSON(() => ({ base: 0.2, height: 0.35 })) })
    m.addSource('walls', { type: 'geojson', data: wallsGeoJSON() })
    m.addSource('labels', { type: 'geojson', data: labelsGeoJSON() })
    const onFloor: maplibregl.FilterSpecification = ['==', ['get', 'floor'], 'G']
    m.addLayer({
      id: 'slab',
      type: 'fill-extrusion',
      source: 'slab',
      filter: onFloor,
      paint: { 'fill-extrusion-color': '#cfd8e0', 'fill-extrusion-height': 0.2, 'fill-extrusion-base': 0 },
    })
    m.addLayer({
      id: 'rooms',
      type: 'fill-extrusion',
      source: 'rooms',
      filter: onFloor,
      paint: { 'fill-extrusion-color': SELECTED_COLOUR, 'fill-extrusion-height': ['get', 'height'], 'fill-extrusion-base': ['get', 'base'] },
    })
    m.addLayer({
      id: 'walls',
      type: 'fill-extrusion',
      source: 'walls',
      filter: onFloor,
      paint: { 'fill-extrusion-color': '#f7f9fb', 'fill-extrusion-height': 2.6, 'fill-extrusion-base': 0.2 },
    })
    m.addLayer({
      id: 'labels',
      type: 'symbol',
      source: 'labels',
      filter: onFloor,
      layout: { 'text-field': ['get', 'code'], 'text-font': LABEL_FONT, 'text-size': 13, 'text-allow-overlap': ALL_LABELS },
      paint: { 'text-color': '#0b1f33', 'text-halo-color': '#ffffff', 'text-halo-width': 2 },
    })
    wireSelection(m, 'rooms', ['rooms'], setSelected)
  })

  useEffect(() => {
    if (!map) return
    for (const id of ['slab', 'rooms', 'walls', 'labels']) map.setFilter(id, ['==', ['get', 'floor'], floor])
  }, [map, floor])

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: '#eef2f5' }}>
      <Hud variant={`B · ${name}`} floor={floor} selected={selected} view={view} />
      <div ref={ref} style={{ position: 'absolute', inset: 0 }} />
      <div style={{ position: 'absolute', top: 10, right: 10, display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(255,255,255,0.9)', padding: 6, borderRadius: 12 }}>
        <span style={{ fontSize: 12, color: '#566b7f', paddingLeft: 4 }}>Floor</span>
        <FloorTabs floor={floor} onChange={(f) => { setFloor(f); setSelected(null) }} />
      </div>
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          padding: '14px 16px 72px',
          background: '#ffffff',
          borderRadius: '16px 16px 0 0',
          boxShadow: '0 -4px 18px rgba(0,0,0,0.12)',
          transform: selected ? 'translateY(0)' : 'translateY(calc(100% - 118px))',
          transition: 'transform 0.2s',
        }}
      >
        <div style={{ width: 36, height: 4, background: '#c7d3de', borderRadius: 2, margin: '0 auto 10px' }} />
        <RoomDetails selected={selected} />
      </div>
    </div>
  )
}
