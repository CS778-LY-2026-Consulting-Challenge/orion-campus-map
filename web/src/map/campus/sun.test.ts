import { expect, it } from 'vitest'
import { onGlobe, subsolarPoint } from './sun'

it('puts the sun over the tropics at the solstices and over the equator at the equinox', () => {
  expect(subsolarPoint(new Date('2026-06-21T08:24Z'))[1]).toBeCloseTo(23.44, 1)
  expect(subsolarPoint(new Date('2026-12-21T20:50Z'))[1]).toBeCloseTo(-23.44, 1)
  expect(Math.abs(subsolarPoint(new Date('2026-03-20T14:46Z'))[1])).toBeLessThan(0.05)
})

it('puts the sun over Greenwich at its noon, which the equation of time moves from 12:00 UTC', () => {
  // In early November the sun runs about 16.4 minutes fast, so at 12:00 UTC it is 4.1° west.
  expect(subsolarPoint(new Date('2026-11-03T12:00Z'))[0]).toBeCloseTo(-4.1, 1)
  // Six hours later it is a quarter of the way round, over the Pacific side of the Americas.
  expect(subsolarPoint(new Date('2026-11-03T18:00Z'))[0]).toBeCloseTo(-94.1, 0)
})

it('gives longitudes between -180° and 180°', () => {
  for (let hour = 0; hour < 24; hour++) {
    const [lng] = subsolarPoint(new Date(Date.UTC(2026, 11, 16, hour)))
    expect(lng).toBeGreaterThanOrEqual(-180)
    expect(lng).toBeLessThan(180)
  }
})

it('places points on the globe as MapLibre does', () => {
  expect(onGlobe([0, 0])).toEqual([0, 0, 1])
  expect(onGlobe([90, 0])[0]).toBeCloseTo(1)
  expect(onGlobe([0, 90])[1]).toBeCloseTo(1)
})
