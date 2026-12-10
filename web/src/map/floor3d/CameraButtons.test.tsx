import type maplibregl from 'maplibre-gl'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { TiltButtons } from './CameraButtons'
import { compassTap, tiltBy } from './cameraActions'

// A stand-in map that records how the camera was asked to move.
function fakeMap(camera: { pitch?: number; bearing?: number }) {
  return {
    getPitch: () => camera.pitch ?? 40, getBearing: () => camera.bearing ?? 0,
    easeTo: vi.fn(), jumpTo: vi.fn(), on: vi.fn(), off: vi.fn(),
  } satisfies Partial<maplibregl.Map>
}

it.each([
  { pitch: 40, step: 'up', to: 55 },
  { pitch: 40, step: 'down', to: 25 },
  { pitch: 70, step: 'up', to: 75 },
  { pitch: 10, step: 'down', to: 0 },
] as const)('tilting $step from $pitch° eases to $to°', ({ pitch, step, to }) => {
  const map = fakeMap({ pitch })
  tiltBy(map as unknown as maplibregl.Map, step, { reduced: false, onMove: vi.fn() })
  expect(map.easeTo).toHaveBeenCalledWith(expect.objectContaining({ pitch: to }))
  expect(map.jumpTo).not.toHaveBeenCalled()
})

it('tilts without easing when motion is reduced', () => {
  const map = fakeMap({ pitch: 40 })
  tiltBy(map as unknown as maplibregl.Map, 'up', { reduced: true, onMove: vi.fn() })
  expect(map.jumpTo).toHaveBeenCalledWith({ pitch: 55 })
  expect(map.easeTo).not.toHaveBeenCalled()
})

it.each([
  { reduced: false, moved: 'easeTo' },
  { reduced: true, moved: 'jumpTo' },
] as const)('the compass turns the view to face north, keeping tilt and zoom (reduced motion: $reduced)', ({ reduced, moved }) => {
  const map = fakeMap({ bearing: 63 })
  const reset = vi.fn()
  compassTap(map as unknown as maplibregl.Map, reset, { reduced, onMove: vi.fn() })
  expect(map[moved]).toHaveBeenCalledWith(expect.objectContaining({ bearing: 0 }))
  expect(map[moved].mock.calls[0][0]).not.toHaveProperty('pitch')
  expect(map[moved].mock.calls[0][0]).not.toHaveProperty('zoom')
  expect(reset).not.toHaveBeenCalled()
})

it('the compass resets the view when it already faces north', () => {
  const map = fakeMap({ bearing: 0.4 })
  const reset = vi.fn()
  const onMove = vi.fn()
  compassTap(map as unknown as maplibregl.Map, reset, { reduced: false, onMove })
  expect(reset).toHaveBeenCalled()
  expect(map.easeTo).not.toHaveBeenCalled()
  // A reset is not a move by hand: the view may frame the selection again.
  expect(onMove).not.toHaveBeenCalled()
})

const button = (html: string, label: string) => html.match(new RegExp(`<button[^>]*aria-label="${label}"[^>]*>`))?.[0]

it.each([
  { pitch: 75, up: false, down: true },
  { pitch: 40, up: true, down: true },
  { pitch: 0, up: true, down: false },
])('at $pitch° the tilt buttons can tilt up: $up, down: $down', ({ pitch, up, down }) => {
  const map = fakeMap({ pitch }) as unknown as maplibregl.Map
  const html = renderToStaticMarkup(<TiltButtons map={map} flat={false} motion={{ reduced: false, onMove: vi.fn() }} />)
  expect(button(html, 'Tilt up')).toBeDefined()
  expect(button(html, 'Tilt down')).toBeDefined()
  expect(button(html, 'Tilt up')!.includes('disabled')).toBe(!up)
  expect(button(html, 'Tilt down')!.includes('disabled')).toBe(!down)
})

it('hides the tilt buttons on the flat plan', () => {
  const map = fakeMap({ pitch: 0 }) as unknown as maplibregl.Map
  expect(renderToStaticMarkup(<TiltButtons map={map} flat motion={{ reduced: false, onMove: vi.fn() }} />)).toBe('')
})

it.each([
  { press: 'a tilt button', run: (map: maplibregl.Map, onMove: () => void) => tiltBy(map, 'up', { reduced: false, onMove }) },
  { press: 'the compass', run: (map: maplibregl.Map, onMove: () => void) => compassTap(map, vi.fn(), { reduced: false, onMove }) },
])('$press moves the view by hand, so it is not framed again over the top', ({ run }) => {
  const map = fakeMap({ pitch: 40, bearing: 63 })
  const onMove = vi.fn()
  run(map as unknown as maplibregl.Map, onMove)
  expect(onMove).toHaveBeenCalled()
  expect(onMove.mock.invocationCallOrder[0]).toBeLessThan(map.easeTo.mock.invocationCallOrder[0])
})
