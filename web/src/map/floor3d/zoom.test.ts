import { describe, expect, it } from 'vitest'
import { compactMarkers, minZoom, wheelZoomDelta } from './zoom'

const views = { buildingZoom: 17, floorZoom: 17.5, planZoom: 18 }

describe('minZoom', () => {
  it('stops a little past the whole floor inside a floor, in 3D and on the flat plan', () => {
    expect(minZoom({ ...views, inside: true, flat: false })).toBeCloseTo(17)
    expect(minZoom({ ...views, inside: true, flat: true })).toBeCloseTo(17.5)
  })

  it('lets the whole building zoom out further', () => {
    expect(minZoom({ ...views, inside: false, flat: false })).toBeCloseTo(15.5)
  })
})

it('leaves room to zoom out into compact markers before the limit', () => {
  const limit = minZoom({ ...views, inside: true, flat: false })
  expect(compactMarkers(limit, { ...views, flat: false })).toBe(true)
})

describe('compactMarkers', () => {
  it('shrinks markers only when zoomed out below the view the floor opens with', () => {
    expect(compactMarkers(17.5, { ...views, flat: false })).toBe(false)
    expect(compactMarkers(17.4, { ...views, flat: false })).toBe(false)
    expect(compactMarkers(17.2, { ...views, flat: false })).toBe(true)
  })

  it('measures the flat plan against the plan view', () => {
    expect(compactMarkers(17.7, { ...views, flat: true })).toBe(true)
    expect(compactMarkers(18, { ...views, flat: true })).toBe(false)
  })
})

describe('wheelZoomDelta', () => {
  it('zooms in when the wheel turns away from the user, and out the other way', () => {
    expect(wheelZoomDelta({ deltaY: -100, deltaMode: 0, ctrlKey: false })).toBeGreaterThan(0)
    expect(wheelZoomDelta({ deltaY: 100, deltaMode: 0, ctrlKey: false })).toBeLessThan(0)
  })

  it('zooms faster per pixel for a trackpad pinch', () => {
    expect(wheelZoomDelta({ deltaY: -10, deltaMode: 0, ctrlKey: true })).toBeGreaterThan(wheelZoomDelta({ deltaY: -10, deltaMode: 0, ctrlKey: false }))
  })

  it('never jumps more than one level at once', () => {
    expect(wheelZoomDelta({ deltaY: -5000, deltaMode: 0, ctrlKey: true })).toBe(1)
    expect(wheelZoomDelta({ deltaY: 30, deltaMode: 2, ctrlKey: false })).toBe(-1)
  })
})
