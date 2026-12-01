// PROTOTYPE (#120) variant D: "MapLibre, polished".
// Variant B's cut-away style (floor tiles and thin walls) in a product-like
// screen: search, floor picker, rotate and 2D/3D buttons, room card with a
// state, and a smooth fly-to when a room is chosen.
import type maplibregl from 'maplibre-gl'
import { useEffect, useRef, useState } from 'react'
import { labelsGeoJSON, roomsGeoJSON, slabGeoJSON, toLngLat, wallsGeoJSON, type FloorName, type Room } from './data'
import { Hud, LABEL_FONT, useMap } from './shared'
import { ProductShell, ViewControls, roomById, toSelected } from './ui'

export const name = 'MapLibre, polished'

const HOME = { zoom: 19.9, pitch: 52, bearing: -18 }
const onFloor = (f: FloorName): maplibregl.FilterSpecification => ['==', ['get', 'floor'], f]

export function VariantD() {
  const ref = useRef<HTMLDivElement>(null)
  const [floor, setFloor] = useState<FloorName>('G')
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [is3d, setIs3d] = useState(true)
  const shown = useRef<number | null>(null)

  const { map, view } = useMap(ref, HOME, (m) => {
    m.setLight({ anchor: 'viewport', color: '#ffffff', intensity: 0.32, position: [1.3, 210, 35] })
    m.addSource('slab', { type: 'geojson', data: slabGeoJSON() })
    m.addSource('rooms', { type: 'geojson', data: roomsGeoJSON(() => ({ base: 0.25, height: 0.4 })) })
    m.addSource('walls', { type: 'geojson', data: wallsGeoJSON(0.22) })
    m.addSource('labels', { type: 'geojson', data: labelsGeoJSON() })
    m.addLayer({
      id: 'slab',
      type: 'fill-extrusion',
      source: 'slab',
      filter: onFloor('G'),
      paint: { 'fill-extrusion-color': '#c9d3dd', 'fill-extrusion-height': 0.25, 'fill-extrusion-base': 0, 'fill-extrusion-vertical-gradient': true },
    })
    m.addLayer({
      id: 'rooms',
      type: 'fill-extrusion',
      source: 'rooms',
      filter: onFloor('G'),
      paint: {
        'fill-extrusion-color': ['case', ['boolean', ['feature-state', 'selected'], false], '#ff6b4a', ['get', 'colour']],
        'fill-extrusion-height': ['case', ['boolean', ['feature-state', 'selected'], false], 1.6, ['get', 'height']],
        'fill-extrusion-base': ['get', 'base'],
        'fill-extrusion-height-transition': { duration: 300 },
      },
    })
    m.addLayer({
      id: 'walls',
      type: 'fill-extrusion',
      source: 'walls',
      filter: onFloor('G'),
      paint: { 'fill-extrusion-color': '#fbfcfd', 'fill-extrusion-height': 2.7, 'fill-extrusion-base': 0.25, 'fill-extrusion-vertical-gradient': true },
    })
    m.addLayer({
      id: 'labels',
      type: 'symbol',
      source: 'labels',
      filter: onFloor('G'),
      layout: {
        'text-field': ['match', ['get', 'kind'], 'toilet', 'WC', 'lift', 'Lift', 'stairs', 'Stairs', ['get', 'code']],
        'text-font': LABEL_FONT,
        'text-size': ['interpolate', ['linear'], ['zoom'], 17.5, 9, 19, 12, 20.5, 15],
        'text-optional': true,
      },
      paint: { 'text-color': '#13263a', 'text-halo-color': 'rgba(255,255,255,0.95)', 'text-halo-width': 1.6 },
    })
    m.on('click', (e) => {
      const hit = m.queryRenderedFeatures(e.point, { layers: ['rooms'] }).find((f) => f.properties.kind !== 'corridor')
      setSelectedId(hit && hit.id !== undefined ? Number(hit.id) : null)
    })
    m.on('mouseenter', 'rooms', () => (m.getCanvas().style.cursor = 'pointer'))
    m.on('mouseleave', 'rooms', () => (m.getCanvas().style.cursor = ''))
  })

  useEffect(() => {
    if (!map) return
    for (const id of ['slab', 'rooms', 'walls', 'labels']) map.setFilter(id, onFloor(floor))
  }, [map, floor])

  useEffect(() => {
    if (!map) return
    if (shown.current !== null) map.setFeatureState({ source: 'rooms', id: shown.current }, { selected: false })
    shown.current = selectedId
    const room = roomById(selectedId)
    if (!room) return
    map.setFeatureState({ source: 'rooms', id: room.id }, { selected: true })
    map.easeTo({ center: toLngLat(room.x + room.w / 2, room.y + room.h / 2 - 6), zoom: Math.max(map.getZoom(), 19.4), duration: 650 })
  }, [map, selectedId])

  const pick = (room: Room) => {
    setFloor(room.floor as FloorName)
    setSelectedId(room.id)
  }

  return (
    <ProductShell
      floor={floor}
      onFloor={(f) => {
        setSelectedId(null)
        setFloor(f)
      }}
      room={roomById(selectedId)}
      onCloseRoom={() => setSelectedId(null)}
      onPick={pick}
      controls={
        <ViewControls
          bearing={view.bearing}
          is3d={is3d}
          onRotate={(deg) => map?.easeTo({ bearing: map.getBearing() + deg, duration: 400 })}
          onReset={() => {
            setIs3d(true)
            map?.easeTo({ ...HOME, center: map.getCenter(), duration: 500 })
          }}
          onToggle3d={() => {
            const next = !is3d
            setIs3d(next)
            map?.easeTo({ pitch: next ? HOME.pitch : 0, duration: 450 })
          }}
        />
      }
    >
      <div ref={ref} style={{ position: 'absolute', inset: 0 }} />
      <Hud variant={`D · ${name}`} floor={floor} selected={toSelected(roomById(selectedId))} view={view} corner="bottom-right" />
    </ProductShell>
  )
}
