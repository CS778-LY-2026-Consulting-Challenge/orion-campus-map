import { expect, it } from 'vitest'
import { tileAt, tileUrl, tilesOnTheWayOut } from './earthTiles'

// A made-up point near Auckland; tiles are only counted, nothing is fetched.
const point: [number, number] = [174.77, -36.85]

it('finds the tile at a point', () => {
  expect(tileAt(point, 0)).toEqual({ z: 0, x: 0, y: 0 })
  expect(tileAt(point, 3)).toEqual({ z: 3, x: 7, y: 4 })
})

it('takes the tile at the point and its neighbours at each zoom, wrapping round the world', () => {
  const tiles = tilesOnTheWayOut(point, 3, 4)
  expect(tiles.filter((t) => t.z === 3)).toHaveLength(9)
  // East of column 7 at zoom 3 is column 0, across the date line.
  expect(tiles).toContainEqual({ z: 3, x: 0, y: 4 })
})

it('does not repeat a tile where a zoom has fewer than three columns', () => {
  expect(tilesOnTheWayOut(point, 1, 1)).toHaveLength(4)
})

it('builds a tile\'s address', () => {
  expect(tileUrl('https://tiles.example/{z}/{x}/{y}.pbf', { z: 3, x: 7, y: 4 })).toBe('https://tiles.example/3/7/4.pbf')
})
