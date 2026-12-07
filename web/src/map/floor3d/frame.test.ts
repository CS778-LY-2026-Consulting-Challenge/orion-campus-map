import { expect, it } from 'vitest'
import type { LngLat } from '../../shared/types'
import { makeFrame } from './frame'

// A building about 40 m across, near Kate Edger.
const frame = makeFrame([[[[174.7676, -36.8512], [174.7681, -36.8512], [174.7681, -36.8508], [174.7676, -36.8508], [174.7676, -36.8512]]]])

it('turns a plan position back into the same real point, so a picked spot is saved where it was picked', () => {
  const picked: LngLat = [174.76785, -36.85095]
  const [lng, lat] = frame.toLngLat(frame.toLocal(picked))
  expect(lng).toBeCloseTo(picked[0], 9)
  expect(lat).toBeCloseTo(picked[1], 9)
})

it('places a saved point back on the plan spot it was picked from, as facility markers do', () => {
  const spot: [number, number] = [6.5, -3.25]
  const [x, y] = frame.toLocal(frame.toLngLat(spot))
  expect(x).toBeCloseTo(spot[0], 6)
  expect(y).toBeCloseTo(spot[1], 6)
})
