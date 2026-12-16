// The outdoor campus map (#125): every University building on an OpenStreetMap
// base map. Tapping a building selects it in the app, which shows its details
// and the 3D entry point (#209). Zoomed out, where buildings are too small to
// see, each campus is named instead. The Directions button opens a walking
// route (#161): while it is open, a tap chooses one of its ends instead, and
// the route is drawn on the map.
// The locate button, under the zoom buttons, flies the map to where the
// student is, at any time.
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { useEffect, useEffectEvent, useImperativeHandle, useRef, useState, type Ref } from 'react'
import { createPortal } from 'react-dom'
import { Icon } from '../../shared/brand'
import { LOCATE_MESSAGES, UNSURE, askForCompass, followHeading, followLocation, locate, type LocateFailure, type Located } from '../../features/route/myLocation'
import { distance } from '../paths'
import type { FeatureCollection } from 'geojson'
import { UNIVERSITY_CREDIT, type Campus, type CampusBuilding } from '../adapter'
import type { LngLat } from '../../shared/types'
import type { Route, RouteEnd } from '../walking'
import '../../theme/tokens.css'
import './campus.css'
import { BUILDING_CODES_FROM, globeFitZoom, lowestZoom, type CampusView } from './view'
import { addLandscapeDetails } from './landscape'
import { dayAndNight } from './dayAndNight'
import { addGlobeNames } from './globeNames'
import { buildingAtPoint } from './selection'
import { fitInView, focusCampusBuilding } from './focusBuilding'
import { prefetchTiles, tileUrl, tilesOnTheWayOut } from './earthTiles'
import wholeEarth from './blue-marble-earth.jpg'

// OpenFreeMap: OpenStreetMap tiles with no key or usage limit, free for public
// and commercial use with the credit it adds to the map (#77, S1-AC01).
const BASE_STYLE = 'https://tiles.openfreemap.org/styles/positron'
// Which labels show at which zoom. From about zoom 8 every campus and research
// station fits on one screen, but their buildings are too small to see, so
// each campus is named. From zoom 14.5 the buildings are big enough to label,
// and the campus names hand over to building codes, fading across half a zoom.
const CAMPUS_NAMES_FROM = 8
// Zoomed out, the map is a globe in NASA's Blue Marble colours (public domain, credited on the
// map), which fades into the street map between these zoom levels. Its tiles go to zoom 8.
const BLUE_MARBLE = 'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_ShadedRelief_Bathymetry/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg'
/** How long the dot keeps following after the locate button, in milliseconds: then GPS and the compass rest. */
const SENSORS_FOR = 15 * 60_000
const EARTH_UNTIL = 5
const STREETS_FROM = 8
/** Web Mercator stops short of the poles: the whole-earth picture spans these latitudes. */
const MERCATOR_EDGE = 85.051129
// NASA's ocean is a deep navy; lifted and made more vivid, it reads as the lighter blue map apps use.
const EARTH_COLOURS = { 'raster-brightness-min': 0.3, 'raster-contrast': 0.05, 'raster-saturation': 0.5 }
/** Zoomed further out than this, the globe shows only continent and ocean names: the base map's crowd it. */
const NAMES_FROM = 4

/**
 * The moment the globe shows: now, or in development a fixed `?time=` such as
 * `2026-12-16T08:00Z`, read once when the map opens. A time that is not a date is an error.
 */
function globeClock(): () => Date {
  const asked = import.meta.env.DEV ? new URLSearchParams(location.search).get('time') : null
  if (asked === null) return () => new Date()
  const at = new Date(asked)
  if (Number.isNaN(at.getTime())) throw new Error(`?time= is not a date: ${asked}`)
  return () => at
}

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
  /** While a walking route is open: its ends as chosen so far, and the route once found. */
  route: { from: LngLat | null; to: LngLat | null; found: Route | null } | null
  /** A tap or Enter on the map while a route is open: one of its ends. */
  onPickEnd: (end: RouteEnd) => void
  /** The Directions button: opens a walking route. */
  onDirections: () => void
  /** The student's position, once they ask for it: `accuracy` in metres; a new `asked` flies the map there. */
  myLocation: { point: LngLat; accuracy: number; asked: number } | null
  /** The locate button found the student's position. */
  onLocated: (located: Located) => void
  /** The student moved, or the position settled, after the locate button found it. */
  onMoved: (located: Located) => void
}

export type CampusMapHandle = { getView: () => CampusView; focusBuilding: (code: string) => void; findMe: () => void }

export function CampusMap({ ref, buildings, campuses, view, selectedCode, buildingsWith3D, onSelectBuilding, onOpenBuilding3D, route, onPickEnd, onDirections, myLocation, onLocated, onMoved }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<maplibregl.Map | null>(null)
  const [focusRequest, setFocusRequest] = useState<{ code: string } | null>(null)
  const [locateButton, setLocateButton] = useState<HTMLButtonElement | null>(null)
  const [directionsButton, setDirectionsButton] = useState<HTMLButtonElement | null>(null)
  const openDirections = useEffectEvent(() => onDirections())
  useEffect(() => {
    if (!directionsButton) return
    const click = () => openDirections()
    directionsButton.addEventListener('click', click)
    return () => directionsButton.removeEventListener('click', click)
  }, [directionsButton])
  // Finding the student's position, and what to say about it: why there is none, or how unsure it is.
  const [locating, setLocating] = useState<{ state: 'finding' } | { state: 'failed'; why: LocateFailure } | { state: 'unsure'; metres: number } | null>(null)
  // Asked for by the locate button, or by the directions panel (through the handle).
  // After the first fix, the dot follows the student (and the map with it, until they move the
  // map themselves), and on a phone a fan shows which way they face.
  const stopFollowing = useRef<(() => void) | null>(null)
  const stopHeading = useRef<(() => void) | null>(null)
  const following = useRef(false)
  const [heading, setHeading] = useState<number | null>(null)
  // GPS and the compass cost battery: they stop when the page is put away, after a while, and when
  // the map closes. The dot stays where it was; the locate button starts them again.
  const stopTimer = useRef(0)
  const stopSensors = () => {
    window.clearTimeout(stopTimer.current)
    stopFollowing.current?.()
    stopHeading.current?.()
    stopFollowing.current = null
    stopHeading.current = null
    following.current = false
  }
  useEffect(() => {
    const putAway = () => { if (document.hidden) stopSensors() }
    document.addEventListener('visibilitychange', putAway)
    return () => {
      document.removeEventListener('visibilitychange', putAway)
      stopSensors()
    }
  }, [])
  const findMe = () => {
    if (locating?.state === 'finding') return
    // Safari lets the compass be read only when asked straight from a tap.
    const compass = stopHeading.current ? null : askForCompass()
    setLocating({ state: 'finding' })
    locate().then((located) => {
      setLocating(located.accuracy > UNSURE ? { state: 'unsure', metres: located.accuracy } : null)
      following.current = true
      onLocated(located)
      stopFollowing.current ??= followLocation((fix) => latestOnMoved.current(fix))
      window.clearTimeout(stopTimer.current)
      stopTimer.current = window.setTimeout(stopSensors, SENSORS_FOR)
      void compass?.then((allowed) => {
        if (!allowed || stopHeading.current) return
        // Small wobbles of the compass are not redrawn.
        stopHeading.current = followHeading((degrees) => setHeading((last) => (last === null || Math.abs(((degrees - last + 540) % 360) - 180) > 3 ? degrees : last)))
      })
    }, (why: LocateFailure) => setLocating({ state: 'failed', why }))
  }
  const latestFindMe = useRef(findMe)
  const latestOnMoved = useRef(onMoved)
  useEffect(() => {
    latestFindMe.current = findMe
    latestOnMoved.current = onMoved
  })
  useEffect(() => {
    if (!locateButton) return
    const click = () => latestFindMe.current()
    locateButton.addEventListener('click', click)
    return () => locateButton.removeEventListener('click', click)
  }, [locateButton])
  const finding = locating?.state === 'finding'
  useEffect(() => {
    if (!locateButton) return
    const label = finding ? 'Finding your location' : 'Show my location'
    locateButton.setAttribute('aria-label', label)
    locateButton.setAttribute('title', label)
    locateButton.setAttribute('aria-busy', String(finding))
  }, [locateButton, finding])
  // A note goes after a while; finding stays until it ends.
  useEffect(() => {
    if (!locating || locating.state === 'finding') return
    const timer = window.setTimeout(() => setLocating(null), 8000)
    return () => window.clearTimeout(timer)
  }, [locating])

  useImperativeHandle(ref, () => ({
    focusBuilding: (code) => setFocusRequest({ code }),
    findMe: () => latestFindMe.current(),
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
      // The lowest zoom is set below, for each latitude.
      minZoom: 0,
      attributionControl: { compact: false, customAttribution: UNIVERSITY_CREDIT },
    })
    m.addControl(new maplibregl.NavigationControl(), 'top-right')
    // Zoomed right out, the whole globe fits the screen with a margin, wherever it is turned:
    // MapLibre's own minimum zoom would leave it bigger away from the equator. MapLibre's limits
    // still apply first (the maximum zoom, and the flat map's edges); this only raises the lowest
    // zoom. The screen's size is the transform's, which a resize sets before it constrains.
    m.setTransformConstrain((lngLat, zoom) => {
      const kept = m.transform.defaultConstrain(lngLat, zoom)
      const lowest = lowestZoom(globeFitZoom(m.transform.width, m.transform.height), kept.center.lat)
      return { center: kept.center, zoom: Math.min(m.getMaxZoom(), Math.max(kept.zoom, lowest)) }
    })
    // A map zoomed right out stays zoomed right out when the screen changes size, as when a phone
    // turns: the globe fits the new screen, rather than keeping the size that fitted the old one.
    let fitted = { width: m.transform.width, height: m.transform.height }
    m.on('resize', () => {
      const lat = m.getCenter().lat
      const wasLowest = m.getZoom() <= lowestZoom(globeFitZoom(fitted.width, fitted.height), lat) + 0.01
      fitted = { width: m.transform.width, height: m.transform.height }
      if (wasLowest) m.setZoom(lowestZoom(globeFitZoom(fitted.width, fitted.height), lat))
    })
    // Directions and locate, in a group of their own under the zoom buttons; their icons and clicks come from React.
    const group = document.createElement('div')
    group.className = 'maplibregl-ctrl maplibregl-ctrl-group'
    const button = (name: string, label: string) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.className = name
      if (label) {
        b.setAttribute('aria-label', label)
        b.setAttribute('title', label)
      }
      group.append(b)
      return b
    }
    const directions = button('campus-directions', 'Directions')
    const locateHere = button('campus-locate', '')
    m.addControl({ onAdd: () => group, onRemove: () => group.remove() }, 'top-right')
    setDirectionsButton(directions)
    setLocateButton(locateHere)
    // The credits' height, so the cards above them keep clear (#289). It changes with the
    // screen's width, and when the globe adds NASA's credit.
    const credits = container.current.querySelector<HTMLElement>('.maplibregl-ctrl-bottom-right')!
    const page = document.documentElement.style
    const creditsResized = new ResizeObserver(() => page.setProperty('--map-credit-height', `${credits.offsetHeight}px`))
    creditsResized.observe(credits)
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
      // A coarse copy of the sea, from tiles no finer than zoom 6, under the street map: zooming out
      // faster than the finer tiles load, the sea round the old view still shows as sea, instead of
      // the land colour that made the loaded part look like a card laid on the map.
      // The tile addresses are given, not the tile list's: with the list, the list's own maxzoom would win.
      const streets = m.getSource<maplibregl.VectorTileSource>('openmaptiles')?.tiles
      if (streets) {
        m.addSource('coarse', { type: 'vector', tiles: streets, maxzoom: 6 })
        // Its coastline is rough, so it fades out where the street map's own coast is close enough to see.
        m.addLayer({ id: 'coarse-water', type: 'fill', source: 'coarse', 'source-layer': 'water', maxzoom: 12,
          paint: { 'fill-color': colour('--map-water'), 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 9, 1, 12, 0] } },
          m.getStyle().layers[1]?.id)
      }
      // The whole Earth as a globe, not a flat map repeated side by side; MapLibre turns it into the
      // flat map as it zooms in. Its satellite colours lie over the base map's land and sea, under its
      // place names, and fade out as the streets come in.
      m.setProjection({ type: 'globe' })
      const credit = '<a href="https://earthobservatory.nasa.gov/features/BlueMarble">NASA Blue Marble</a>, <a href="https://earthobservatory.nasa.gov/features/NightLights">Black Marble</a>'
      const fading: maplibregl.ExpressionSpecification = ['interpolate', ['linear'], ['zoom'], EARTH_UNTIL, 1, STREETS_FROM, 0]
      const firstLabel = m.getStyle().layers.find((layer) => layer.type === 'symbol')?.id
      for (const layer of m.getStyle().layers) {
        if (layer.type === 'symbol') m.setLayerZoomRange(layer.id, Math.max(layer.minzoom ?? 0, NAMES_FROM), layer.maxzoom ?? 24)
      }
      // The whole Earth in one small picture shipped with the app, so the globe is there at once;
      // NASA's tiles come in over it, fading in as they arrive, with the detail.
      m.addSource('whole-earth', {
        type: 'image', url: wholeEarth,
        coordinates: [[-180, MERCATOR_EDGE], [180, MERCATOR_EDGE], [180, -MERCATOR_EDGE], [-180, -MERCATOR_EDGE]],
      })
      m.addLayer({ id: 'whole-earth', type: 'raster', source: 'whole-earth', maxzoom: STREETS_FROM,
        paint: { 'raster-opacity': fading, 'raster-fade-duration': 0, ...EARTH_COLOURS } }, firstLabel)
      m.addSource('blue-marble', { type: 'raster', tiles: [BLUE_MARBLE], tileSize: 256, maxzoom: 8, attribution: credit })
      m.addLayer({ id: 'blue-marble', type: 'raster', source: 'blue-marble', maxzoom: STREETS_FROM,
        paint: { 'raster-opacity': fading, 'raster-fade-duration': 400, ...EARTH_COLOURS } }, firstLabel)
      // MapLibre's air round the globe, fading out as the streets come in. The day and night layer
      // turns it off and draws its own, unless the browser has no WebGL 2.
      m.setSky({
        'sky-color': '#000000', 'horizon-color': '#A9CCF2', 'fog-color': '#DCEBFA',
        'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, EARTH_UNTIL, 1, STREETS_FROM, 0],
      })
      // Day and night as they are now, and a glow of air round the globe. They fade out with the
      // satellite colours: `fading` above, in JavaScript, as the layer is drawn by hand.
      const earthShows = (zoom: number) => Math.min(1, Math.max(0, (STREETS_FROM - zoom) / (STREETS_FROM - EARTH_UNTIL)))
      m.addLayer(dayAndNight({ strength: earthShows, now: globeClock() }), firstLabel)
      // The satellite tiles a zoom out from here passes through are fetched ahead, while the browser is idle.
      m.once('idle', () => {
        const { lng, lat } = m.getCenter()
        prefetchTiles(tilesOnTheWayOut([lng, lat], 3, STREETS_FROM).map((t) => tileUrl(BLUE_MARBLE, t)))
      })
      // Round the globe is a black, starry sky (campus.css), shown only zoomed out, so opening the
      // app never flashes it before the street map loads.
      const space = () => container.current?.classList.toggle('is-space', m.getZoom() < STREETS_FROM)
      m.on('zoom', space)
      space()
      addLandscapeDetails(m, colour)
      addGlobeNames(m, NAMES_FROM)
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
      // The phone's position: a blue dot in a pale circle as wide as the position is unsure.
      m.addSource('my-location', { type: 'geojson', data: EMPTY })
      m.addLayer({ id: 'my-location-halo', type: 'circle', source: 'my-location',
        paint: {
          // `r0` is the circle's radius in pixels at zoom 0; each zoom level doubles it.
          'circle-radius': ['interpolate', ['exponential', 2], ['zoom'], 0, ['get', 'r0'], 22, ['*', ['get', 'r0'], 2 ** 22]],
          'circle-color': colour('--map-my-location'), 'circle-opacity': 0.15,
          'circle-stroke-width': 1, 'circle-stroke-color': colour('--map-my-location'), 'circle-stroke-opacity': 0.35,
        } })
      // Which way the student faces: a fan under the dot, turned with the map.
      m.addImage('my-heading', headingFan(colour('--map-my-location')), { pixelRatio: 2 })
      // `heading` is below zero while unknown (a computer has no compass); the fan then stays hidden.
      m.addLayer({ id: 'my-location-heading', type: 'symbol', source: 'my-location',
        layout: { 'icon-image': 'my-heading', 'icon-size': 2, 'icon-rotate': ['get', 'heading'], 'icon-rotation-alignment': 'map', 'icon-allow-overlap': true, 'icon-ignore-placement': true },
        paint: { 'icon-opacity': ['case', ['>=', ['get', 'heading'], 0], 1, 0] } })
      m.addLayer({ id: 'my-location-dot', type: 'circle', source: 'my-location',
        paint: { 'circle-radius': 8, 'circle-color': colour('--map-my-location'), 'circle-stroke-width': 3, 'circle-stroke-color': '#ffffff' } })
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
      creditsResized.disconnect()
      page.removeProperty('--map-credit-height')
      m.remove()
      setMap(null)
    }
    // The view is only where the map opens; later changes come from the map itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buildings, campuses])

  // Tap a building to select it; tap anywhere else to clear. While a route is
  // open, a tap chooses one of its ends instead, and so does Enter, at the map's middle.
  const choosingStart = route !== null
  useEffect(() => {
    if (!map || !choosingStart) return
    const canvas = map.getCanvas()
    canvas.style.cursor = 'crosshair'
    const onClick = (e: maplibregl.MapMouseEvent) => onPickEnd({ point: [e.lngLat.lng, e.lngLat.lat], building: buildingAtPoint(map, e.point) })
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Enter') return
      const { lng, lat } = map.getCenter()
      onPickEnd({ point: [lng, lat], building: buildingAtPoint(map, map.project([lng, lat])) })
    }
    map.on('click', onClick)
    canvas.addEventListener('keydown', onKey)
    return () => {
      canvas.style.cursor = ''
      map.off('click', onClick)
      canvas.removeEventListener('keydown', onKey)
    }
  }, [map, choosingStart, onPickEnd])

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

  // Asked for the phone's position, the map flies there from wherever it is, even
  // the whole world, and shows the dot; a route from there opens out once it lands.
  const flying = useRef(false)
  const afterFlight = useRef<(() => void) | null>(null)
  const located = myLocation?.asked ?? null
  useEffect(() => {
    if (!map) return
    map.getSource<maplibregl.GeoJSONSource>('my-location')?.setData(myLocation ? locationFeature(myLocation, heading) : EMPTY)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, myLocation?.point, myLocation?.accuracy, heading])
  // While following, the map keeps the dot in view as the student walks; not for a new request,
  // which the flight below takes there (an ease started now would end it at once).
  const flownFor = useRef<number | null>(null)
  useEffect(() => {
    if (map && myLocation && following.current && !flying.current && myLocation.asked === flownFor.current) map.easeTo({ center: myLocation.point, duration: 600 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, myLocation?.point])
  // Moving the map by hand stops it following; the locate button starts it again.
  useEffect(() => {
    if (!map) return
    const stop = () => { following.current = false }
    map.on('dragstart', stop)
    return () => { map.off('dragstart', stop) }
  }, [map])
  useEffect(() => {
    if (!map || located === null || !myLocation) return
    flownFor.current = located
    // Only the flight's own end counts: another move ending meanwhile does not land it.
    const landed = (event: { locateFlight?: boolean }) => {
      if (!event.locateFlight) return
      map.off('moveend', landed)
      flying.current = false
      const next = afterFlight.current
      afterFlight.current = null
      next?.()
    }
    flying.current = true
    afterFlight.current = null
    map.on('moveend', landed)
    // The flight takes longer the further out it starts, up to 4.5 s: MapLibre's own timing would
    // take far longer from the whole world, and its maxDuration jumps instead. MapLibre also jumps
    // where the system asks for reduced motion.
    const zoom = 17.5
    const duration = Math.min(4500, 1200 + Math.abs(zoom - map.getZoom()) * 200)
    map.flyTo({ center: myLocation.point, zoom, bearing: 0, pitch: 0, curve: 1.42, duration }, { locateFlight: true })
    return () => { map.off('moveend', landed) }
    // Only a new request flies, not the dot moving.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, located])

  // Draw the route, and bring a new one into view, clear of the panels.
  const from = route?.from ?? null
  const to = route?.to ?? null
  const found = route?.found ?? null
  useEffect(() => {
    if (!map) return
    const source = map.getSource<maplibregl.GeoJSONSource>('route')
    source?.setData(routeFeatures(from, to, found))
    if (!found) return
    // Showing the whole route, the map stops following the dot; the locate button starts it again.
    const show = () => {
      following.current = false
      fitInView(map, [...found.line, ...(found.approach ?? []), ...(found.after ?? [])], 18)
    }
    if (flying.current) afterFlight.current = show
    else show()
  }, [map, from, to, found])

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

  const note = locating?.state === 'failed' ? LOCATE_MESSAGES[locating.why]
    : locating?.state === 'unsure' ? `Your location may be off by about ${distance(locating.metres)}.` : null
  return (
    <div className="campus" onKeyDown={(event) => {
      if (event.key === 'Escape' && !choosingStart) onSelectBuilding(null)
    }}>
      <div ref={container} className="campus-map" />
      {locateButton && createPortal(<Icon name="locate" size={20} />, locateButton)}
      {directionsButton && createPortal(<Icon name="route" size={20} />, directionsButton)}
      {note && <p className="campus-locate-note" role="status">{note}</p>}
    </div>
  )
}

const EMPTY: FeatureCollection = { type: 'FeatureCollection', features: [] }

/** The student's position as a map feature, with its circle's radius in pixels at zoom 0 (512-pixel tiles), and which way they face, if known. */
function locationFeature({ point, accuracy }: { point: LngLat; accuracy: number }, heading: number | null): FeatureCollection {
  const metresPerPixel = (40_075_016.686 * Math.cos((point[1] * Math.PI) / 180)) / 512
  const properties = { r0: accuracy / metresPerPixel, heading: heading ?? -1 }
  return { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: point }, properties }] }
}

/** A fan pointing up from the middle, 120 by 120 pixels at double resolution, fading out at its edge. */
function headingFan(colour: string): ImageData {
  const canvas = document.createElement('canvas')
  canvas.width = 120
  canvas.height = 120
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('The browser cannot draw the heading fan')
  const fade = ctx.createRadialGradient(60, 60, 8, 60, 60, 58)
  fade.addColorStop(0, colour)
  fade.addColorStop(0.45, colour)
  fade.addColorStop(1, 'rgba(255, 255, 255, 0)')
  ctx.globalAlpha = 0.6
  ctx.fillStyle = fade
  ctx.beginPath()
  ctx.moveTo(60, 60)
  ctx.arc(60, 60, 58, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5)
  ctx.closePath()
  ctx.fill()
  return ctx.getImageData(0, 0, 120, 120)
}

/**
 * The route's parts as map features: its ends as chosen, and once found, the dashed stretches off
 * the paths and the walk. A walk that leaves a building starts at its entrance, not where the
 * building was tapped, and one to a building ends at its entrance.
 */
function routeFeatures(from: LngLat | null, to: LngLat | null, found: Route | null): FeatureCollection {
  const line = (part: string, coordinates: LngLat[]) => ({ type: 'Feature' as const, geometry: { type: 'LineString' as const, coordinates }, properties: { part } })
  const point = (part: string, coordinates: LngLat) => ({ type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates }, properties: { part } })
  const start = found ? found.approach?.[0] ?? found.line[0] : from
  const end = found ? found.end : to
  return {
    type: 'FeatureCollection',
    features: [
      ...[found?.approach, found?.after].flatMap((stretch) => (stretch ? [line('approach', stretch)] : [])),
      ...(found ? [line('walk', found.line)] : []),
      ...(end ? [point('door', end)] : []),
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
