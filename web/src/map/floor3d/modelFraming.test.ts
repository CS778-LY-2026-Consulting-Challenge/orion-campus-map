import { expect, it } from 'vitest'
import { modelFrameStep } from './modelFraming'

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
