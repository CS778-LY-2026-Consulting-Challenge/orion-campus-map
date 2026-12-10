import { expect, it } from 'vitest'
import { modelFrameStep } from './modelFraming'
import { selectionPadding } from './camera'

it('fits a full model into the area above a mobile bottom panel', () => {
  const result = modelFrameStep([{ x: 0, y: 0 }, { x: 400, y: 500 }], 375, 667, { left: 16, right: 68, top: 70, bottom: 285 })
  expect(result.scale * 400).toBeLessThan(375 - 16 - 68)
  expect(result.scale * 500).toBeLessThan(667 - 70 - 285)
  expect(result.centre).toEqual({ x: 200, y: 250 })
})

it('zooms in when the entire projected floor leaves unused map space', () => {
  const result = modelFrameStep([{ x: 100, y: 100 }, { x: 200, y: 150 }], 1000, 800, { left: 370, right: 70, top: 70, bottom: 16 })
  expect(result.scale).toBeGreaterThan(1)
  expect(result.scale * 100).toBeCloseTo(.94 * 560)
})

it('can enlarge a floor while keeping it within the header, rail and card clearances', () => {
  const box = (left: number, top: number, width: number, height: number) => ({ left, top, width, height, right: left + width, bottom: top + height })
  const viewport = box(0, 0, 390, 844), header = box(12, 12, 190, 46), rail = box(334, 120, 48, 278)
  const card = box(0, 533, 390, 311)
  const points = [{ x: 0, y: 0 }, { x: 300, y: 240 }]
  const previous = modelFrameStep(points, 390, 844, selectionPadding(viewport, header, rail, card))
  const padding = selectionPadding(viewport, header, rail, card, 8)
  const enlarged = modelFrameStep(points, 390, 844, padding, .98)
  expect(enlarged.scale).toBeGreaterThan(previous.scale * 1.08)
  expect(enlarged.scale * 300).toBeLessThan(390 - padding.left - padding.right)
  expect(enlarged.scale * 240).toBeLessThan(844 - padding.top - padding.bottom)
})
