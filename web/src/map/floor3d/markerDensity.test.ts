import { expect, it } from 'vitest'
import { markerDensity, visibleMarkers, type DensityMarker } from './markerDensity'

const markers: DensityMarker[] = Array.from({ length: 40 }, (_, i) => ({
  id: String(i), x: 40 + i % 10 * 90, y: 40 + Math.floor(i / 10) * 160,
  halfWidth: 13, halfHeight: 13, required: false, matchesFilter: false, group: 'place', tier: 0,
}))

it('scales the budget with viewport size and zoom relative to the floor fit', () => {
  expect(markerDensity(1000, 700, 0).budget).toBe(7)
  expect(markerDensity(1000, 700, 0.7).budget).toBe(14)
  expect(markerDensity(1000, 700, 1.5).budget).toBe(26)
  expect(markerDensity(390, 700, 0).budget).toBe(3)
  for (const zoom of [0, 0.7, 1.5]) {
    expect(visibleMarkers(markers, 1000, 700, zoom, false)).toHaveLength(markerDensity(1000, 700, zoom).budget)
  }
})

it('keeps background markers at their actual positions and hides collisions', () => {
  const first = markers[0]
  const result = visibleMarkers([first, { ...first, id: 'collision', x: first.x + 20 }], 1000, 700, 0, false)
  expect(result).toEqual([first])
})

it('shows only explicit results when filtering, even at the lowest zoom', () => {
  const requested = markers.map((marker, i) => ({ ...marker, required: i < 12, matchesFilter: i < 12 }))
  expect(visibleMarkers(requested, 1000, 700, -1, true).map(({ id }) => id)).toEqual(requested.slice(0, 12).map(({ id }) => id))
})

it('excludes offscreen markers from the budget', () => {
  expect(visibleMarkers([{ ...markers[0], x: -100 }], 390, 700, 0, false)).toEqual([])
})

it('shares default space between categories rather than filling it with stairs', () => {
  const grouped = markers.map((marker, i) => ({ ...marker, group: i < 30 ? 'stairs' : 'toilet' }))
  const result = visibleMarkers(grouped, 1000, 700, 0, false)
  expect(result.slice(0, 2).map(({ id }) => id)).toEqual(['0', '30'])
})


it('fills the budget with lifts, stairs, toilets and facilities before room categories', () => {
  // A phone at the opening zoom has room for three.
  const floor: DensityMarker[] = [
    ...['a', 'b', 'c', 'd'].map((icon, i) => ({ ...markers[i], group: `category:${icon}`, tier: 1 as const })),
    { ...markers[10], group: 'facility' }, { ...markers[11], group: 'facility' }, { ...markers[12], group: 'stairs' },
  ]
  expect(visibleMarkers(floor, 390, 700, 0, false).map(({ id }) => id).sort()).toEqual(['10', '11', '12'])
})

it('gives room names only the space the icons leave', () => {
  const mixed = markers.map((marker, i) => i < 20 ? { ...marker, group: 'name', tier: 2 as const } : { ...marker, group: `category:${i % 3}`, tier: 1 as const })
  const result = visibleMarkers(mixed, 1000, 700, 0, false)
  expect(result).toHaveLength(7)
  expect(result.every(({ id }) => Number(id) >= 20)).toBe(true)
})

it('hides background markers for an active filter with zero matches and restores them when cleared', () => {
  expect(visibleMarkers(markers, 1000, 700, 0, true)).toEqual([])
  expect(visibleMarkers(markers, 1000, 700, 0, false)).toHaveLength(7)
})

it('does not retain a previously selected marker when it does not match the active filter', () => {
  const selected = { ...markers[0], required: true }
  expect(visibleMarkers([selected], 1000, 700, 0, true)).toEqual([])
  expect(visibleMarkers([selected], 1000, 700, 0, false)).toEqual([selected])
})
