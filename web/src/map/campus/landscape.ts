import type { Map } from 'maplibre-gl'

/** Add detail from the existing vector tiles, without inventing paths or green spaces. */
export function addLandscapeDetails(map: Map, colour: (name: string) => string) {
  const layers = map.getStyle().layers
  const park = layers.find((layer) => layer.id === 'park')
  const wood = layers.find((layer) => layer.id === 'landcover_wood')
  const path = layers.find((layer) => layer.id === 'highway_path')
  const minor = layers.find((layer) => layer.id === 'highway_minor')

  if (park?.type === 'fill') {
    map.addLayer({
      id: 'park-edge', type: 'line', source: park.source,
      'source-layer': park['source-layer'], filter: park.filter,
      paint: {
        'line-color': colour('--park-edge'),
        'line-width': ['interpolate', ['linear'], ['zoom'], 12, 0.4, 17, 1.2],
        'line-opacity': 0.7,
      },
    }, layers.find((layer) => layer.id === 'water')?.id ?? layers[layers.indexOf(park) + 1]?.id)
  }
  if (wood?.type === 'fill') {
    map.setPaintProperty(wood.id, 'fill-color', colour('--tree'))
    map.addLayer({
      id: 'grass-detail', type: 'fill', source: wood.source,
      'source-layer': 'landcover', minzoom: 12,
      filter: ['all', ['==', ['geometry-type'], 'Polygon'], ['==', ['get', 'class'], 'grass']],
      paint: { 'fill-color': colour('--map-park'), 'fill-opacity': 0.85 },
    }, wood.id)
  }
  if (minor?.type === 'line') {
    const width = ['interpolate', ['linear'], ['zoom'],
      13, ['match', ['get', 'class'], 'minor', 1.5, 0.7],
      16, ['match', ['get', 'class'], 'minor', 5, 'service', 3, 2],
      19, ['match', ['get', 'class'], 'minor', 15, 'service', 9, 5],
    ]
    map.addLayer({
      ...minor, id: 'minor-road-edge',
      paint: {
        'line-color': colour('--secondary-edge'),
        'line-width': ['interpolate', ['linear'], ['zoom'], 13, 2.5, 16,
          ['match', ['get', 'class'], 'minor', 7, 'service', 5, 3.5],
          19, ['match', ['get', 'class'], 'minor', 18, 'service', 12, 7]],
        'line-opacity': 0.65,
      },
    }, minor.id)
    map.setPaintProperty(minor.id, 'line-width', width)
    map.setPaintProperty(minor.id, 'line-color', ['match', ['get', 'class'], 'minor', colour('--map-road'), colour('--footpath')])
    map.setPaintProperty(minor.id, 'line-opacity', 1)
  }
  if (path?.type === 'line') {
    map.addLayer({
      ...path, id: 'footpath-edge', minzoom: 14,
      paint: {
        'line-color': colour('--footpath-edge'),
        'line-width': ['interpolate', ['linear'], ['zoom'], 14, 2, 16, 4.5, 19, 8],
      },
    }, path.id)
    map.setLayerZoomRange(path.id, 14, 24)
    map.setPaintProperty(path.id, 'line-color', colour('--footpath'))
    map.setPaintProperty(path.id, 'line-opacity', 1)
    map.setPaintProperty(path.id, 'line-width', ['interpolate', ['linear'], ['zoom'], 14, 1, 16, 2.5, 19, 5.5])
    map.addLayer({
      ...path, id: 'footpath-trail', minzoom: 15,
      paint: {
        'line-color': colour('--ink-muted'), 'line-opacity': 0.65,
        'line-width': ['interpolate', ['linear'], ['zoom'], 15, 0.7, 19, 1.2],
        'line-dasharray': [1, 3],
      },
    }, minor?.id ?? layers[layers.indexOf(path) + 1]?.id)
  }
  for (const layer of layers) {
    if (layer.type === 'symbol' && 'source-layer' in layer && layer['source-layer'] === 'transportation_name' && layer.id.startsWith('highway-name')) {
      map.setPaintProperty(layer.id, 'text-color', colour('--ink-muted'))
      map.setPaintProperty(layer.id, 'text-halo-color', colour('--surface-sheet'))
      map.setPaintProperty(layer.id, 'text-halo-width', 1.5)
    }
  }
}
