// The outdoor campus map (#125): every University building on an OpenStreetMap
// base map. Tapping a building selects it in the app, which shows its details
// and the 3D entry point (#209). Zoomed out, where buildings are too small to
// see, each campus is named instead. While a walking route is open (#161),
// a tap chooses where it starts instead, and the route is drawn on the map.
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react'
import type { FeatureCollection } from 'geojson'
import type { Campus, CampusBuilding } from '../adapter'
import type { LngLat } from '../../shared/types'
import type { Route, RouteStart } from '../walking'
import '../../theme/tokens.css'
import './campus.css'
import { BUILDING_CODES_FROM, type CampusView } from './view'
import { addLandscapeDetails } from './landscape'
import { buildingAtPoint } from './selection'
import { fitInView, focusCampusBuilding } from './focusBuilding'

// OpenFreeMap: OpenStreetMap tiles with no key or usage limit, free for public
// and commercial use with the credit it adds to the map (#77, S1-AC01).
const BASE_STYLE = 'https://tiles.openfreemap.org/styles/positron'
// Which labels show at which zoom. From about zoom 8 every campus and research
// station fits on one screen, but their buildings are too small to see, so
// each campus is named. From zoom 14.5 the buildings are big enough to label,
// and the campus names hand over to building codes, fading across half a zoom.
const CAMPUS_NAMES_FROM = 8

type Props = {
  ref?: Ref<CampusMapHandle>
  buildings: CampusBuilding[]
  campuses: Campus[]
  /** Where the map opens. */
  view: CampusView
  selectedCode: string | null
  /** Buildings that open in 3D. */
  buildingsWith3D: ReadonlySet<string>
  onSelectBuilding: (code: string | null) => void
  onOpenBuilding3D: (code: string) => void
  /** While a walking route is open: where it starts, and the route once found. */
  route: { start: LngLat | null; found: Route | null } | null
  /** A tap or Enter on the map while a route is open: the route's start. */
  onPickStart: (start: RouteStart) => void
}

export type CampusMapHandle = { getView: () => CampusView; focusBuilding: (code: string) => void }

export function CampusMap({ ref, buildings, campuses, view, selectedCode, buildingsWith3D, onSelectBuilding, onOpenBuilding3D, route, onPickStart }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<maplibregl.Map | null>(null)
  const [focusRequest, setFocusRequest] = useState<{ code: string } | null>(null)

  useImperativeHandle(ref, () => ({
    focusBuilding: (code) => setFocusRequest({ code }),
    getView: () => {
      if (!map) return view
      const { lng, lat } = map.getCenter()
      return { center: [lng, lat], zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch() }
    },
  }), [map, view])

  useEffect(() => {
    if (!map || !focusRequest) return
    const building = buildings.find(building => building.code === focusRequest.code)
    if (!building) return
    // Measure after the selected card and the collapsed search results render.
    const scheduled = requestAnimationFrame(() => focusCampusBuilding(map, building))
    return () => cancelAnimationFrame(scheduled)
  }, [map, focusRequest, buildings])

  useEffect(() => {
    if (!container.current) return
    const m = new maplibregl.Map({
      container: container.current,
      style: BASE_STYLE,
      center: view.center,
      zoom: view.zoom,
      bearing: view.bearing,
      pitch: view.pitch,
      attributionControl: { compact: false },
    })
    m.addControl(new maplibregl.NavigationControl(), 'top-right')
    m.on('load', () => {
      const tokens = getComputedStyle(document.documentElement)
      const colour = (name: string) => tokens.getPropertyValue(name).trim()
      // Keep the real OpenStreetMap geometry and labels; recolour its existing layers.
      for (const layer of m.getStyle().layers) {
        const sourceLayer = 'source-layer' in layer ? layer['source-layer'] : undefined
        if (layer.type === 'background') m.setPaintProperty(layer.id, 'background-color', colour('--map-ground'))
        if (layer.type === 'fill') {
          const token = sourceLayer === 'water' ? '--map-water'
            : sourceLayer === 'park' || layer.id === 'landcover_wood' ? '--map-park'
            : sourceLayer === 'building' ? '--map-context-building'
            : sourceLayer === 'landuse' ? '--map-ground'
            : sourceLayer === 'transportation' || sourceLayer === 'aeroway' ? '--map-road' : null
          if (token) m.setPaintProperty(layer.id, 'fill-color', colour(token))
          // Light purple context buildings sit behind the deeper school-data outlines.
          if (sourceLayer === 'building') {
            m.setPaintProperty(layer.id, 'fill-opacity', 1)
            m.setPaintProperty(layer.id, 'fill-outline-color', colour('--map-context-building-edge'))
          }
        }
        if (layer.type === 'line') {
          if (sourceLayer === 'waterway') m.setPaintProperty(layer.id, 'line-color', colour('--map-water'))
          if (sourceLayer === 'transportation' && !layer.id.startsWith('railway')) {
            m.setPaintProperty(layer.id, 'line-color', colour(layer.id.includes('casing') ? '--secondary-edge' : layer.id === 'highway_path' ? '--footpath' : '--map-road'))
          }
        }
      }
      addLandscapeDetails(m, colour)
      m.addImage('building-tag', tag(colour('--surface-sheet'), colour('--label-stroke')), { pixelRatio: 2, stretchX: [[16, 24]], stretchY: [[14, 18]], content: [16, 6, 24, 26] })
      m.addImage('building-tag-selected', tag(colour('--surface-kiwi'), colour('--building-selected-outline')), { pixelRatio: 2, stretchX: [[16, 24]], stretchY: [[14, 18]], content: [16, 6, 24, 26] })
      m.addSource('buildings', { type: 'geojson', data: outlines(buildings), promoteId: 'code' })
      m.addSource('building-points', { type: 'geojson', data: points(buildings) })
      m.addSource('campuses', { type: 'geojson', data: campusPoints(campuses) })
      m.addLayer({
        id: 'building-fill', type: 'fill', source: 'buildings',
        paint: {
          'fill-color': ['case', ['boolean', ['feature-state', 'selected'], false], colour('--map-campus-building-selected'), colour('--map-campus-building')],
          'fill-opacity': 1,
        },
      })
      m.addLayer({ id: 'building-line', type: 'line', source: 'buildings', paint: { 'line-color': colour('--map-campus-building-edge'), 'line-width': 1 } })
      m.addLayer({
        id: 'building-selected-outline', type: 'line', source: 'buildings',
        paint: {
          'line-color': colour('--map-campus-building-selected-edge'),
          'line-width': parseFloat(colour('--building-selected-stroke')),
          'line-dasharray': [8 / 3, 2],
          'line-opacity': ['case', ['boolean', ['feature-state', 'selected'], false], 1, 0],
        },
      })
      m.addLayer({
        id: 'building-label', type: 'symbol', source: 'building-points', minzoom: BUILDING_CODES_FROM,
        layout: {
          // The code always; the name too once zoomed in far enough to fit.
          'text-field': ['step', ['zoom'], ['get', 'code'], 17.5, ['format', ['get', 'code'], {}, '\n', {}, ['get', 'name'], { 'font-scale': 0.85 }]],
          'text-font': ['Noto Sans Bold'],
          'text-size': 12,
          'text-max-width': 9,
          'icon-image': 'building-tag', 'icon-text-fit': 'both', 'icon-text-fit-padding': [5, 11, 5, 11],
          'text-allow-overlap': false, 'icon-allow-overlap': false,
        },
        paint: {
          'text-color': colour('--ink'),
          'icon-opacity': ['interpolate', ['linear'], ['zoom'], BUILDING_CODES_FROM, 0, BUILDING_CODES_FROM + 0.5, 1],
          'text-opacity': ['interpolate', ['linear'], ['zoom'], BUILDING_CODES_FROM, 0, BUILDING_CODES_FROM + 0.5, 1],
        },
      })
      // The walking route, under the labels: a dashed approach from the start to the nearest path,
      // the walk itself on a white casing, and dots at the start and the entrance.
      m.addSource('route', { type: 'geojson', data: EMPTY })
      m.addLayer({ id: 'route-approach', type: 'line', source: 'route', filter: ['==', ['get', 'part'], 'approach'],
        layout: { 'line-cap': 'round' }, paint: { 'line-color': colour('--ink-muted'), 'line-width': 3, 'line-dasharray': [0.5, 2] } }, 'building-label')
      m.addLayer({ id: 'route-casing', type: 'line', source: 'route', filter: ['==', ['get', 'part'], 'walk'],
        layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': '#ffffff', 'line-width': 10 } }, 'building-label')
      m.addLayer({ id: 'route-line', type: 'line', source: 'route', filter: ['==', ['get', 'part'], 'walk'],
        layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': colour('--primary'), 'line-width': 6 } }, 'building-label')
      m.addLayer({ id: 'route-ends', type: 'circle', source: 'route', filter: ['==', ['geometry-type'], 'Point'],
        paint: {
          'circle-radius': 7, 'circle-stroke-width': 3, 'circle-stroke-color': '#ffffff',
          'circle-color': ['match', ['get', 'part'], 'door', colour('--primary'), colour('--brand-plum')],
        } })
      // Campus names on a solid tag, so they stand out from the base map's place names.
      m.addImage('campus-tag', tag(colour('--brand-plum')), { pixelRatio: 2, stretchX: [[16, 24]], stretchY: [[14, 18]], content: [16, 6, 24, 26] })
      const fade = ['interpolate', ['linear'], ['zoom'], CAMPUS_NAMES_FROM, 0, CAMPUS_NAMES_FROM + 0.5, 1, BUILDING_CODES_FROM, 1, BUILDING_CODES_FROM + 0.5, 0] as maplibregl.ExpressionSpecification
      m.addLayer({
        id: 'campus-label', type: 'symbol', source: 'campuses', minzoom: CAMPUS_NAMES_FROM, maxzoom: BUILDING_CODES_FROM + 0.5,
        layout: {
          'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'], 'text-size': 14, 'text-max-width': 12,
          'icon-image': 'campus-tag', 'icon-text-fit': 'both', 'icon-text-fit-padding': [3, 8, 3, 8],
        },
        paint: { 'text-color': '#ffffff', 'text-opacity': fade, 'icon-opacity': fade },
      })
      setMap(m)
    })
    return () => {
      m.remove()
      setMap(null)
    }
    // The view is only where the map opens; later changes come from the map itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buildings, campuses])

  // Tap a building to select it; tap anywhere else to clear. While a route is
  // open, a tap chooses its start instead, and so does Enter, at the map's middle.
  const choosingStart = route !== null
  useEffect(() => {
    if (!map || !choosingStart) return
    const canvas = map.getCanvas()
    canvas.style.cursor = 'crosshair'
    const onClick = (e: maplibregl.MapMouseEvent) => onPickStart({ point: [e.lngLat.lng, e.lngLat.lat], building: buildingAtPoint(map, e.point) })
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Enter') return
      const { lng, lat } = map.getCenter()
      onPickStart({ point: [lng, lat], building: buildingAtPoint(map, map.project([lng, lat])) })
    }
    map.on('click', onClick)
    canvas.addEventListener('keydown', onKey)
    return () => {
      canvas.style.cursor = ''
      map.off('click', onClick)
      canvas.removeEventListener('keydown', onKey)
    }
  }, [map, choosingStart, onPickStart])

  useEffect(() => {
    if (!map || choosingStart) return
    let selectionTimer: number | undefined
    const cancelSelection = () => window.clearTimeout(selectionTimer)
    const onClick = (e: maplibregl.MapMouseEvent) => {
      cancelSelection()
      const code = buildingAtPoint(map, e.point)
      const touch = 'pointerType' in e.originalEvent && e.originalEvent.pointerType === 'touch'
      // Give the second mouse click a chance to reach the map before the detail panel opens.
      if (code !== null && buildingsWith3D.has(code) && !touch) {
        selectionTimer = window.setTimeout(() => onSelectBuilding(code), 300)
      } else {
        onSelectBuilding(code)
      }
    }
    const onDoubleClick = (e: maplibregl.MapMouseEvent) => {
      const code = buildingAtPoint(map, e.point)
      if (code === null || !buildingsWith3D.has(code)) return
      e.preventDefault()
      cancelSelection()
      onOpenBuilding3D(code)
    }
    const pointer = (on: boolean) => () => {
      map.getCanvas().style.cursor = on ? 'pointer' : ''
    }
    const enter = pointer(true)
    const leave = pointer(false)
    map.on('click', onClick)
    map.on('dblclick', onDoubleClick)
    map.on('mouseenter', ['building-fill', 'building-label'], enter)
    map.on('mouseleave', ['building-fill', 'building-label'], leave)
    return () => {
      cancelSelection()
      map.off('click', onClick)
      map.off('dblclick', onDoubleClick)
      map.off('mouseenter', ['building-fill', 'building-label'], enter)
      map.off('mouseleave', ['building-fill', 'building-label'], leave)
    }
  }, [map, choosingStart, buildingsWith3D, onSelectBuilding, onOpenBuilding3D])

  // Draw the route, and bring a new one into view, clear of the panels.
  const start = route?.start ?? null
  const found = route?.found ?? null
  useEffect(() => {
    if (!map) return
    const source = map.getSource<maplibregl.GeoJSONSource>('route')
    source?.setData(routeFeatures(start, found))
    if (found) fitInView(map, [...found.line, ...(found.approach ?? [])], 18)
  }, [map, start, found])

  // Highlight the selected building. No effect cleanup: on unmount the map is
  // removed first, and its feature state goes with it.
  const highlighted = useRef<string | null>(null)
  useEffect(() => {
    if (!map) return
    if (highlighted.current !== null) map.setFeatureState({ source: 'buildings', id: highlighted.current }, { selected: false })
    if (selectedCode !== null) map.setFeatureState({ source: 'buildings', id: selectedCode }, { selected: true })
    const selected: maplibregl.ExpressionSpecification = ['==', ['get', 'code'], selectedCode]
    map.setLayoutProperty('building-label', 'icon-image', ['case', selected, 'building-tag-selected', 'building-tag'])
    const tokens = getComputedStyle(document.documentElement)
    map.setPaintProperty('building-label', 'text-color', ['case', selected,
      tokens.getPropertyValue('--brand-plum').trim(), tokens.getPropertyValue('--ink').trim()])
    highlighted.current = selectedCode
  }, [map, selectedCode])

  return (
    <div className="campus" onKeyDown={(event) => {
      if (event.key === 'Escape' && !choosingStart) onSelectBuilding(null)
    }}>
      <div ref={container} className="campus-map" />
    </div>
  )
}

const EMPTY: FeatureCollection = { type: 'FeatureCollection', features: [] }

/**
 * The route's parts as map features: the start, and once found the approach, the walk and the
 * entrance. A walk that leaves a building starts at its entrance, not where the building was tapped.
 */
function routeFeatures(tapped: LngLat | null, found: Route | null): FeatureCollection {
  const line = (part: string, coordinates: LngLat[]) => ({ type: 'Feature' as const, geometry: { type: 'LineString' as const, coordinates }, properties: { part } })
  const point = (part: string, coordinates: LngLat) => ({ type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates }, properties: { part } })
  const start = found ? found.approach?.[0] ?? found.line[0] : tapped
  return {
    type: 'FeatureCollection',
    features: [
      ...(found?.approach ? [line('approach', found.approach)] : []),
      ...(found ? [line('walk', found.line), point('door', found.door)] : []),
      ...(start ? [point('start', start)] : []),
    ],
  }
}

function outlines(buildings: CampusBuilding[]): FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: buildings.map((b) => ({
      type: 'Feature',
      geometry: { type: 'MultiPolygon', coordinates: b.shape },
      properties: { code: b.code, name: b.name },
    })),
  }
}

function points(buildings: CampusBuilding[]): FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: buildings.map((b) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: b.point },
      properties: { code: b.code, name: b.name },
    })),
  }
}

function campusPoints(campuses: Campus[]): FeatureCollection {
  return {
    type: 'FeatureCollection',
    features: campuses.map((c) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: c.point }, properties: { name: c.name } })),
  }
}

/** A rounded tag, 40 by 32 pixels at double resolution, stretched to fit each campus name. */
function tag(colour: string, stroke?: string): ImageData {
  const canvas = document.createElement('canvas')
  canvas.width = 40
  canvas.height = 32
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('The browser cannot draw the campus name tags')
  ctx.fillStyle = colour
  ctx.beginPath()
  ctx.roundRect(1, 1, 38, 30, 15)
  ctx.fill()
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = 2
    ctx.stroke()
  }
  return ctx.getImageData(0, 0, 40, 32)
}
