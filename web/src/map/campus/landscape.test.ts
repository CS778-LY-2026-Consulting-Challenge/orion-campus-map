import { expect, it, vi } from 'vitest'
import type { LayerSpecification, Map } from 'maplibre-gl'
import { addLandscapeDetails } from './landscape'

it('keeps detail layers usable when the upstream water and minor-road anchors are absent', () => {
  const layers: LayerSpecification[] = [
    { id: 'park', type: 'fill', source: 'tiles', 'source-layer': 'park' },
    { id: 'highway_path', type: 'line', source: 'tiles', 'source-layer': 'transportation' },
    { id: 'place-label', type: 'symbol', source: 'tiles', 'source-layer': 'place' },
  ]
  const addLayer = vi.fn((layer: LayerSpecification, before?: string) => {
    if (before && !layers.some((existing) => existing.id === before)) throw new Error(`Missing anchor: ${before}`)
    layers.push(layer)
  })
  const map = {
    getStyle: () => ({ layers: [...layers] }), addLayer,
    setPaintProperty: vi.fn(), setLayerZoomRange: vi.fn(),
  } as unknown as Map

  expect(() => addLandscapeDetails(map, () => '#ffffff')).not.toThrow()
  expect(addLayer.mock.calls.find(([layer]) => layer.id === 'park-edge')?.[1]).toBe('highway_path')
  expect(addLayer.mock.calls.find(([layer]) => layer.id === 'footpath-trail')?.[1]).toBe('place-label')
})

it('can append path details when no following anchor exists', () => {
  const addLayer = vi.fn()
  const map = {
    getStyle: () => ({ layers: [{ id: 'highway_path', type: 'line', source: 'tiles' }] }),
    addLayer, setPaintProperty: vi.fn(), setLayerZoomRange: vi.fn(),
  } as unknown as Map
  addLandscapeDetails(map, () => '#ffffff')
  expect(addLayer.mock.calls.find(([layer]) => layer.id === 'footpath-trail')?.[1]).toBeUndefined()
})
