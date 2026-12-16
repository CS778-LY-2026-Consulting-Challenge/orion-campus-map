import { expect, it } from 'vitest'
import { globeFitZoom, lowestZoom } from './view'

/** How wide the globe looks at a zoom, on a map of this height: MapLibre's camera sees it in perspective. */
function seenWidth(zoom: number, height: number) {
  const radius = (512 * 2 ** zoom) / (2 * Math.PI)
  const camera = (0.5 / Math.tan(0.6435011087932844 / 2)) * height
  return 2 * camera * Math.tan(Math.asin(radius / (camera + radius)))
}

it('fits the whole globe across a phone, with a margin', () => {
  expect(seenWidth(globeFitZoom(375, 740), 740)).toBeCloseTo(375 * 0.86)
})

it('fits the whole globe to a computer screen\'s height', () => {
  expect(seenWidth(globeFitZoom(1440, 800), 800)).toBeCloseTo(800 * 0.86)
})

it('lets the map zoom out further away from the equator, where MapLibre draws the globe bigger', () => {
  expect(lowestZoom(2, 0)).toBe(2)
  expect(lowestZoom(2, 60)).toBeCloseTo(1)
  expect(lowestZoom(2, -60)).toBeCloseTo(1)
})
