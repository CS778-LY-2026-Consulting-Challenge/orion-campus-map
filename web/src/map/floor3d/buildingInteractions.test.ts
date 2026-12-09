import { afterEach, expect, it, vi } from 'vitest'
import type maplibregl from 'maplibre-gl'
import { bindBuildingInteractions, type BuildingViewState } from './buildingInteractions'
import type { Frame } from './frame'
import type { Scene } from './scene'

vi.mock('./camera', () => ({ planPointAt: () => [5, 5], projector: vi.fn(), panBuilding: vi.fn(), moveCentre: vi.fn() }))

afterEach(() => vi.unstubAllGlobals())

it.each([
  { selected: { kind: 'facility' as const, id: 'test-water' }, picking: false, adds: false },
  { selected: { kind: 'room' as const, id: 'test-room' }, picking: false, adds: false },
  { selected: null, picking: false, adds: true },
  { selected: null, picking: true, adds: true },
])('floor tap with selection $selected and picking=$picking', ({ selected, picking, adds }) => {
  vi.stubGlobal('window', new EventTarget())
  vi.stubGlobal('Element', class {})
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  const listeners = new Map<string, (event: unknown) => void>()
  const map = {
    getCanvasContainer: () => new EventTarget(),
    on: (name: string, handler: (event: unknown) => void) => listeners.set(name, handler),
    off: vi.fn(),
  } as unknown as maplibregl.Map
  const live: { current: BuildingViewState } = {
    current: { focus: 0, inside: true, flat: false, picking, locked: false, selected },
  }
  const actions = { current: {
    enter: vi.fn(), back: vi.fn(), preview: vi.fn(), select: vi.fn(), selectRoom: vi.fn(), pick: vi.fn(), onClose: vi.fn(), onCameraGesture: vi.fn(),
  } }
  const scene = {
    rooms: [], outlines: [[[[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]]]],
  } as unknown as Scene
  const dispose = bindBuildingInteractions({
    map, diorama: null, frame: {} as Frame, scene, count: 1, poses: { current: [{ o: 0, a: 1 }] }, live, actions,
    cameraRaf: { current: 0 }, wheelRaf: { current: 0 }, suppressPointerClick: { current: false },
  })
  try {
    listeners.get('click')!({ point: { x: 5, y: 5 }, originalEvent: { target: null } })
    if (adds) expect(actions.current.pick).toHaveBeenCalledWith(0, [5, 5])
    else {
      expect(actions.current.pick).not.toHaveBeenCalled()
      expect(actions.current.select).toHaveBeenCalledWith(null)
    }
  } finally { dispose() }
})

// An element that knows which of the 3D view's parts it sits in.
class InView {
  private readonly within: string[]
  constructor(within: string[]) { this.within = within }
  closest(selector: string) { return this.within.includes(selector) ? this : null }
}

it.each([
  { onto: 'the floor card', within: ['.b3d'], closes: false },
  { onto: 'the floor rail', within: ['.b3d', '.b3d-side'], closes: false },
  { onto: 'the time and weather buttons', within: ['.b3d', '.b3d-scene'], closes: true },
  { onto: 'the page outside the view', within: [], closes: true },
])('a previewed floor off the map onto $onto: closes=$closes', ({ within, closes }) => {
  vi.useFakeTimers()
  vi.stubGlobal('window', Object.assign(new EventTarget(), { setTimeout }))
  vi.stubGlobal('Element', InView)
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  const listeners = new Map<string, (event: unknown) => void>()
  const map = {
    getCanvasContainer: () => new EventTarget(),
    on: (name: string, handler: (event: unknown) => void) => listeners.set(name, handler),
    off: vi.fn(),
  } as unknown as maplibregl.Map
  const live = { current: { focus: 1, inside: false, flat: false, picking: false, locked: false, selected: null } }
  const actions = { current: {
    enter: vi.fn(), back: vi.fn(), preview: vi.fn(), select: vi.fn(), selectRoom: vi.fn(), pick: vi.fn(), onClose: vi.fn(), onCameraGesture: vi.fn(),
  } }
  const dispose = bindBuildingInteractions({
    map, diorama: null, frame: {} as Frame, scene: { rooms: [], outlines: [] } as unknown as Scene, count: 2,
    poses: { current: [{ o: 0, a: 1 }, { o: 4, a: 1 }] }, live, actions,
    cameraRaf: { current: 0 }, wheelRaf: { current: 0 }, suppressPointerClick: { current: false },
  })
  try {
    listeners.get('mouseout')!({ originalEvent: { relatedTarget: new InView(within) } })
    vi.advanceTimersByTime(1000)
    if (closes) expect(actions.current.preview).toHaveBeenCalledWith(null)
    else expect(actions.current.preview).not.toHaveBeenCalled()
  } finally {
    dispose()
    vi.useRealTimers()
  }
})

it('recognizes custom dragging, pinch and wheel as manual camera control without treating a tap as a drag', () => {
  const events = new EventTarget()
  vi.stubGlobal('window', events)
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1))
  const surface = Object.assign(new EventTarget(), { getBoundingClientRect: () => ({ left: 0, top: 0 }) })
  const canvas = { style: { cursor: '' } }
  const actions = { current: {
    enter: vi.fn(), back: vi.fn(), preview: vi.fn(), select: vi.fn(), selectRoom: vi.fn(), pick: vi.fn(), onClose: vi.fn(), onCameraGesture: vi.fn(),
  } }
  const map = {
    getCanvasContainer: () => surface, getCanvas: () => canvas,
    getZoom: () => 17, getMinZoom: () => 10, getMaxZoom: () => 25,
    on: vi.fn(), off: vi.fn(),
  } as unknown as maplibregl.Map
  const dispose = bindBuildingInteractions({
    map, diorama: null, frame: {} as Frame, scene: { rooms: [], outlines: [] } as unknown as Scene, count: 1,
    poses: { current: [{ o: 0, a: 1 }] },
    live: { current: { focus: 0, inside: true, flat: false, picking: false, locked: false, selected: { kind: 'facility', id: 'test-water' } } },
    actions, cameraRaf: { current: 0 }, wheelRaf: { current: 0 }, suppressPointerClick: { current: false },
  })
  const pointer = (type: string, pointerId: number, x: number) => Object.assign(new Event(type), { button: 0, pointerId, clientX: x, clientY: 10 })
  try {
    surface.dispatchEvent(pointer('pointerdown', 1, 10))
    events.dispatchEvent(pointer('pointermove', 1, 12))
    expect(actions.current.onCameraGesture).not.toHaveBeenCalled()
    events.dispatchEvent(pointer('pointermove', 1, 20))
    expect(actions.current.onCameraGesture).toHaveBeenCalledTimes(1)
    events.dispatchEvent(pointer('pointerup', 1, 20))
    surface.dispatchEvent(pointer('pointerdown', 2, 10))
    surface.dispatchEvent(pointer('pointerdown', 3, 20))
    expect(actions.current.onCameraGesture).toHaveBeenCalledTimes(2)
    surface.dispatchEvent(Object.assign(new Event('wheel', { cancelable: true }), { clientX: 10, clientY: 10, deltaY: 50, deltaMode: 0 }))
    expect(actions.current.onCameraGesture).toHaveBeenCalledTimes(3)
  } finally { dispose() }
})
