import maplibregl from 'maplibre-gl'
import { expect, it, vi } from 'vitest'
import { makeFrame, type XY } from './frame'
import { placeFraming, selectionPadding } from './camera'

const box = (left: number, top: number, width: number, height: number) => ({ left, top, width, height, right: left + width, bottom: top + height })

it('ignores collapsed controls and frames above a bottom sheet on mobile', () => {
  const padding = selectionPadding(box(0, 0, 375, 667), box(12, 12, 351, 54), box(0, 0, 0, 0), box(12, 360, 351, 295))
  expect(padding).toEqual({ left: 16, right: 16, top: 82, bottom: 323 })
  expect(667 - padding.top - padding.bottom).toBeGreaterThan(200)
})

it('frames beside a desktop details card while avoiding the vertical floor controls', () => {
  const padding = selectionPadding(box(0, 0, 1000, 900), box(12, 12, 340, 80), box(930, 250, 58, 300), box(12, 110, 340, 600))
  expect(padding).toEqual({ left: 368, right: 86, top: 108, bottom: 16 })
})

it('reserves the horizontal floor selector above the map', () => {
  const padding = selectionPadding(box(0, 0, 375, 667), box(12, 12, 351, 54), box(36, 78, 303, 56))
  expect(padding.top).toBe(150)
  expect(padding.right).toBe(16)
})

it('keeps the model above the separate results panel and the bottom dock on mobile', () => {
  const padding = selectionPadding(box(0, 0, 390, 844), box(12, 12, 190, 46), box(334, 120, 48, 278), [
    box(0, 780, 390, 64), box(1, 462, 388, 307),
  ])
  expect(padding).toEqual({ left: 16, right: 72, top: 74, bottom: 398 })
  expect(844 - padding.top - padding.bottom).toBeGreaterThan(350)
})

it('uses space below side-by-side cards on a portrait tablet', () => {
  const padding = selectionPadding(box(0, 0, 820, 1180), box(12, 12, 416, 83), box(740, 380, 68, 419), [
    box(12, 109, 354, 481), box(378, 110, 354, 360),
  ])
  expect(padding).toEqual({ left: 16, right: 96, top: 606, bottom: 16 })
})

it('finds the free region below desktop results and beside the operation card', () => {
  const padding = selectionPadding(box(0, 0, 1280, 800), box(12, 12, 416, 66), box(1200, 200, 68, 419), [
    box(12, 94, 416, 480), box(440, 94, 400, 307),
  ])
  expect(padding).toEqual({ left: 444, right: 96, top: 417, bottom: 16 })
})

const frame = makeFrame([[[[174, -36], [174.001, -36], [174.001, -35.999], [174, -35.999], [174, -36]]]])
const fakeMap = (fitZoom = 22) => ({
  getContainer: () => ({ getBoundingClientRect: () => box(0, 0, 375, 667), closest: () => null }),
  getZoom: () => 18,
  getMaxZoom: () => 23,
  getBearing: () => -24,
  getPadding: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
  cameraForBounds: vi.fn(() => ({ zoom: fitZoom })),
})

it('centres precisely on a facility and zooms into its surroundings', () => {
  const target: XY = [20, -10]
  const map = fakeMap()
  const result = placeFraming(map as unknown as maplibregl.Map, frame, { point: target }, 20)
  expect(result.center).toEqual(frame.toMap(target))
  expect(result.zoom).toBe(20)
  expect(map.cameraForBounds).toHaveBeenCalledOnce()
})

it('fits room geometry rather than centring the entire floor or its label', () => {
  const polygons: XY[][][] = [[[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]]]
  const result = placeFraming(fakeMap(19) as unknown as maplibregl.Map, frame, { point: [1, 1], polygons }, 20)
  expect(maplibregl.LngLat.convert(result.center).lng).toBeCloseTo(frame.toMap([5, 5])[0], 9)
  expect(maplibregl.LngLat.convert(result.center).lat).toBeCloseTo(frame.toMap([5, 5])[1], 9)
  expect(result.zoom).toBe(19)
})
