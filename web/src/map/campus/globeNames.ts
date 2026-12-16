import type maplibregl from 'maplibre-gl'
import type { FeatureCollection, Point } from 'geojson'
import type { LngLat } from '../../shared/types'

type Kind = 'continent' | 'ocean'

/** The names on the globe: continents in white, oceans in light blue. No countries. */
const CONTINENTS: [string, LngLat][] = [
  ['Africa', [19, 6]],
  ['Europe', [16, 51]],
  ['Asia', [92, 46]],
  ['North America', [-101, 46]],
  ['South America', [-60, -14]],
  ['Australia', [134, -25]],
  ['Antarctica', [40, -78]],
]
const OCEANS: [string, LngLat][] = [
  ['Pacific Ocean', [-150, 8]],
  ['Pacific Ocean', [168, 18]],
  ['North Atlantic Ocean', [-42, 32]],
  ['South Atlantic Ocean', [-16, -26]],
  ['Indian Ocean', [78, -18]],
  ['Southern Ocean', [-120, -62]],
  ['Arctic Ocean', [-10, 80]],
  ['Tasman Sea', [161, -40]],
]

/**
 * Continent and ocean names on the globe, in English, above the night side. They give way
 * to the base map's own place names, which start at `until`.
 */
export function addGlobeNames(map: maplibregl.Map, until: number) {
  map.addSource('globe-names', { type: 'geojson', data: names() })
  const layer = (kind: Kind, font: string, size: number, colour: string, halo: string): maplibregl.SymbolLayerSpecification => ({
    id: `globe-${kind}-names`, type: 'symbol', source: 'globe-names', maxzoom: until,
    filter: ['==', ['get', 'kind'], kind],
    layout: { 'text-field': ['get', 'name'], 'text-font': [font], 'text-size': size, 'text-max-width': 6, 'text-letter-spacing': 0.04 },
    paint: { 'text-color': colour, 'text-halo-color': halo, 'text-halo-width': 1.2, 'text-halo-blur': 1 },
  })
  map.addLayer(layer('continent', 'Noto Sans Bold', 15, '#F7F8FA', 'rgba(20, 24, 40, 0.55)'))
  map.addLayer(layer('ocean', 'Noto Sans Regular', 13, '#A8D8FF', 'rgba(10, 30, 60, 0.5)'))
}

function names(): FeatureCollection<Point> {
  const feature = (kind: Kind) => ([name, coordinates]: [string, LngLat]) =>
    ({ type: 'Feature' as const, properties: { name, kind }, geometry: { type: 'Point' as const, coordinates } })
  return { type: 'FeatureCollection', features: [...CONTINENTS.map(feature('continent')), ...OCEANS.map(feature('ocean'))] }
}
