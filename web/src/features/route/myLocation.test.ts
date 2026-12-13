import { expect, it } from 'vitest'
import { followHeading, followLocation, locate } from './myLocation'

// A made-up position. No one's real location is stored here.
const ERRORS = { PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 } as const
const answering = (answer: { accuracy: number } | { code: number }): Geolocation => ({
  getCurrentPosition: (found, failed) => {
    if ('accuracy' in answer) found({ coords: { latitude: -36.85, longitude: 174.77, accuracy: answer.accuracy } } as GeolocationPosition)
    else failed?.({ code: answer.code, message: '', ...ERRORS })
  },
  clearWatch: () => {},
  watchPosition: () => 0,
})

it('gives the position, longitude first', async () => {
  await expect(locate(answering({ accuracy: 12 }))).resolves.toEqual({ point: [174.77, -36.85], accuracy: 12 })
})

it('takes a computer\'s rougher position, but not one too rough to start from', async () => {
  await expect(locate(answering({ accuracy: 80 }))).resolves.toMatchObject({ accuracy: 80 })
  await expect(locate(answering({ accuracy: 4000 }))).rejects.toBe('rough')
})

it('says why there is no position', async () => {
  await expect(locate(answering({ code: 1 }))).rejects.toBe('denied')
  await expect(locate(answering({ code: 3 }))).rejects.toBe('timeout')
  await expect(locate(answering({ code: 2 }))).rejects.toBe('unavailable')
  await expect(locate(undefined)).rejects.toBe('unsupported')
})

it('keeps sending fixes as the student moves, skipping rough ones, until stopped', () => {
  const fixes: number[] = []
  let send: PositionCallback = () => {}
  let cleared = false
  const watching = { ...answering({ accuracy: 1 }), watchPosition: (found: PositionCallback) => { send = found; return 7 }, clearWatch: (id: number) => { cleared = id === 7 } }
  const stop = followLocation((located) => fixes.push(located.accuracy), watching)
  for (const accuracy of [60, 4000, 12]) send({ coords: { latitude: -36.85, longitude: 174.77, accuracy } } as GeolocationPosition)
  stop()
  expect(fixes).toEqual([60, 12])
  expect(cleared).toBe(true)
})

it('turns compass events into a heading clockwise from north', () => {
  const target = new EventTarget() as unknown as Window
  const headings: number[] = []
  const stop = followHeading((degrees) => headings.push(degrees), target)
  target.dispatchEvent(Object.assign(new Event('deviceorientation'), { webkitCompassHeading: 90 }))
  target.dispatchEvent(Object.assign(new Event('deviceorientationabsolute'), { alpha: 90, absolute: true }))
  stop()
  target.dispatchEvent(Object.assign(new Event('deviceorientation'), { webkitCompassHeading: 10 }))
  expect(headings).toEqual([90, 270])
})
