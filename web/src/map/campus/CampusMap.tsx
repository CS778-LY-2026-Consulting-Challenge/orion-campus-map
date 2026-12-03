// The outdoor campus map (#125): every University building on an OpenStreetMap
// base map. Tapping a building shows its name and building code. Zoomed out,
// where buildings are too small to see, each campus is named instead.
// Buildings with a 3D view open it from their details (#126).
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { FeatureCollection } from 'geojson'
import type { Campus, CampusBuilding } from '../adapter'
import '../../theme/tokens.css'
import './campus.css'
import type { CampusView } from './view'

// OpenFreeMap: OpenStreetMap tiles with no key or usage limit, free for public
// and commercial use with the credit it adds to the map (#77, S1-AC01).
const BASE_STYLE = 'https://tiles.openfreemap.org/styles/positron'
// A tap this close to a small building still selects it.
const TAP_SLOP = 8
// Which labels show at which zoom. From about zoom 8 every campus and research
// station fits on one screen, but their buildings are too small to see, so
// each campus is named. From zoom 14.5 the buildings are big enough to label,
// and the campus names hand over to building codes, fading across half a zoom.
const CAMPUS_NAMES_FROM = 8
const BUILDING_CODES_FROM = 14.5
const CAMPUS_COLOUR = '#4b2fa6' // white text on it: about 9:1

type Props = {
  buildings: CampusBuilding[]
  campuses: Campus[]
  /** Where the map opens. */
  view: CampusView
  /** Codes of the buildings that have a 3D view. */
  with3D: string[]
  /** Open a building's 3D view, with where the map was, to come back to. */
  onOpen3D: (code: string, view: CampusView) => void
}

export function CampusMap({ buildings, campuses, view, with3D, onOpen3D }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<maplibregl.Map | null>(null)
  const [selectedCode, setSelectedCode] = useState<string | null>(view.selectedCode)
  const byCode = useMemo(() => new Map(buildings.map((b) => [b.code, b])), [buildings])
  const selected = selectedCode === null ? null : byCode.get(selectedCode) ?? null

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
      m.addSource('buildings', { type: 'geojson', data: outlines(buildings), promoteId: 'code' })
      m.addSource('building-points', { type: 'geojson', data: points(buildings) })
      m.addSource('campuses', { type: 'geojson', data: campusPoints(campuses) })
      m.addLayer({
        id: 'building-fill', type: 'fill', source: 'buildings',
        paint: {
          'fill-color': ['case', ['boolean', ['feature-state', 'selected'], false], '#ff7a45', '#d9d0f2'],
          'fill-opacity': 0.85,
        },
      })
      m.addLayer({ id: 'building-line', type: 'line', source: 'buildings', paint: { 'line-color': '#8f7fc9', 'line-width': 1 } })
      m.addLayer({
        id: 'building-label', type: 'symbol', source: 'building-points', minzoom: BUILDING_CODES_FROM,
        layout: {
          // The code always; the name too once zoomed in far enough to fit.
          'text-field': ['step', ['zoom'], ['get', 'code'], 17.5, ['format', ['get', 'code'], {}, '\n', {}, ['get', 'name'], { 'font-scale': 0.85 }]],
          'text-font': ['Noto Sans Bold'],
          'text-size': 12,
          'text-max-width': 9,
        },
        paint: {
          'text-color': '#13263a', 'text-halo-color': '#ffffff', 'text-halo-width': 1.5,
          'text-opacity': ['interpolate', ['linear'], ['zoom'], BUILDING_CODES_FROM, 0, BUILDING_CODES_FROM + 0.5, 1],
        },
      })
      // Campus names on a solid tag, so they stand out from the base map's place names.
      m.addImage('campus-tag', tag(CAMPUS_COLOUR), { pixelRatio: 2, stretchX: [[12, 28]], stretchY: [[12, 20]], content: [12, 4, 28, 28] })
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

  // Tap a building to select it; tap anywhere else to clear.
  useEffect(() => {
    if (!map) return
    const onClick = (e: maplibregl.MapMouseEvent) => {
      const { x, y } = e.point
      const hit = map.queryRenderedFeatures([[x - TAP_SLOP, y - TAP_SLOP], [x + TAP_SLOP, y + TAP_SLOP]], { layers: ['building-fill'] })[0]
      setSelectedCode(hit ? String(hit.properties.code) : null)
    }
    const pointer = (on: boolean) => () => {
      map.getCanvas().style.cursor = on ? 'pointer' : ''
    }
    const enter = pointer(true)
    const leave = pointer(false)
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedCode(null)
    }
    map.on('click', onClick)
    map.on('mouseenter', 'building-fill', enter)
    map.on('mouseleave', 'building-fill', leave)
    window.addEventListener('keydown', onKey)
    return () => {
      map.off('click', onClick)
      map.off('mouseenter', 'building-fill', enter)
      map.off('mouseleave', 'building-fill', leave)
      window.removeEventListener('keydown', onKey)
    }
  }, [map])

  // Highlight the selected building. No effect cleanup: on unmount the map is
  // removed first, and its feature state goes with it.
  const highlighted = useRef<string | null>(null)
  useEffect(() => {
    if (!map) return
    if (highlighted.current !== null) map.setFeatureState({ source: 'buildings', id: highlighted.current }, { selected: false })
    if (selectedCode !== null) map.setFeatureState({ source: 'buildings', id: selectedCode }, { selected: true })
    highlighted.current = selectedCode
  }, [map, selectedCode])

  const open3D = (code: string) => {
    if (!map) return
    const { lng, lat } = map.getCenter()
    onOpen3D(code, { center: [lng, lat], zoom: map.getZoom(), bearing: map.getBearing(), pitch: map.getPitch(), selectedCode: code })
  }

  return (
    <div className="campus">
      <div ref={container} className="campus-map" />
      <aside className="campus-panel" aria-live="polite">
        {selected ? (
          <div className="campus-building">
            <div>
              <span className="campus-code">Building {selected.code}</span>
              <h2>{selected.name}</h2>
              {with3D.includes(selected.code) && (
                <button type="button" className="campus-open" onClick={() => open3D(selected.code)}>
                  View floors in 3D
                </button>
              )}
            </div>
            <button type="button" className="campus-close" onClick={() => setSelectedCode(null)} aria-label="Close building details" title="Close (Esc)">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
            </button>
          </div>
        ) : (
          <p className="campus-hint">Tap a building to see its name and number.</p>
        )}
      </aside>
    </div>
  )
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
function tag(colour: string): ImageData {
  const canvas = document.createElement('canvas')
  canvas.width = 40
  canvas.height = 32
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('The browser cannot draw the campus name tags')
  ctx.fillStyle = colour
  ctx.beginPath()
  ctx.roundRect(0, 0, 40, 32, 12)
  ctx.fill()
  return ctx.getImageData(0, 0, 40, 32)
}
