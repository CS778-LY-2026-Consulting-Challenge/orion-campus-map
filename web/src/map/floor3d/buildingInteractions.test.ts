import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type maplibregl from 'maplibre-gl'
import { bindBuildingInteractions, type BuildingViewState } from './buildingInteractions'
import { moveCentre } from './camera'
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
  vi.useFakeTimers()
  vi.stubGlobal('window', Object.assign(new EventTarget(), { setTimeout, clearTimeout }))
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
    cameraRaf: { current: 0 }, wheelRaf: { current: 0 }, suppressPointerClick: { current: false }, reduced: false,
  })
  try {
    listeners.get('click')!({ point: { x: 5, y: 5 }, originalEvent: { target: null } })
    // A tap on the floor waits to see whether a second tap makes it a double-tap; picking a spot does not.
    if (!picking) {
      expect(actions.current.pick).not.toHaveBeenCalled()
      expect(actions.current.select).not.toHaveBeenCalled()
      vi.advanceTimersByTime(300)
    }
    if (adds) expect(actions.current.pick).toHaveBeenCalledWith(0, [5, 5])
    else {
      expect(actions.current.pick).not.toHaveBeenCalled()
      expect(actions.current.select).toHaveBeenCalledWith(null)
    }
  } finally {
    dispose()
    vi.useRealTimers()
  }
})

// An element that knows which of the 3D view's parts it sits in.
class InView {
  private readonly within: string[]
  constructor(within: string[]) { this.within = within }
  closest(selector: string) { return selector.split(', ').some((one) => this.within.includes(one)) ? this : null }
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
    cameraRaf: { current: 0 }, wheelRaf: { current: 0 }, suppressPointerClick: { current: false }, reduced: false,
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

it.each(['.b3d-facility', '.b3d-room-icon', '.b3d-category'])('leaves a click on a %s marker to the marker', (marker) => {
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
  const actions = { current: {
    enter: vi.fn(), back: vi.fn(), preview: vi.fn(), select: vi.fn(), selectRoom: vi.fn(), pick: vi.fn(), onClose: vi.fn(), onCameraGesture: vi.fn(),
  } }
  const dispose = bindBuildingInteractions({
    map, diorama: null, frame: {} as Frame, scene: { rooms: [], outlines: [] } as unknown as Scene, count: 1,
    poses: { current: [{ o: 0, a: 1 }] },
    live: { current: { focus: 0, inside: true, flat: false, picking: false, locked: false, selected: null } },
    actions, cameraRaf: { current: 0 }, wheelRaf: { current: 0 }, suppressPointerClick: { current: false }, reduced: false,
  })
  try {
    listeners.get('click')!({ point: { x: 10, y: 10 }, originalEvent: { target: new InView(['.b3d', marker]) } })
    // A tap on the floor waits for a possible second tap before it acts.
    vi.advanceTimersByTime(1000)
    for (const action of Object.values(actions.current)) expect(action).not.toHaveBeenCalled()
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
    actions, cameraRaf: { current: 0 }, wheelRaf: { current: 0 }, suppressPointerClick: { current: false }, reduced: false,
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

// Two-finger touch (#275): a stand-in map that records every camera change.
function touchView(view: Partial<BuildingViewState> = {}, reduced = false) {
  vi.stubGlobal('window', Object.assign(new EventTarget(), { setTimeout, clearTimeout }))
  vi.stubGlobal('Element', class {})
  vi.stubGlobal('cancelAnimationFrame', vi.fn())
  vi.stubGlobal('requestAnimationFrame', vi.fn(() => 1))
  const surface = Object.assign(new EventTarget(), { getBoundingClientRect: () => ({ left: 0, top: 0 }) })
  const camera = { zoom: 18, bearing: 0, pitch: 40 }
  const jumpTo = vi.fn((to: Partial<typeof camera>) => Object.assign(camera, to))
  const map = {
    getCanvasContainer: () => surface, getCanvas: () => ({ style: { cursor: '' } }),
    getZoom: () => camera.zoom, getBearing: () => camera.bearing, getPitch: () => camera.pitch,
    getMinZoom: () => 10, getMaxZoom: () => 25, getCenterElevation: () => 0,
    transform: { centerPoint: { x: 150, y: 300 } },
    jumpTo, on: (name: string, handler: (event: unknown) => void) => listeners.set(name, handler), off: vi.fn(),
  } as unknown as maplibregl.Map
  const listeners = new Map<string, (event: unknown) => void>()
  const actions = { current: {
    enter: vi.fn(), back: vi.fn(), preview: vi.fn(), select: vi.fn(), selectRoom: vi.fn(), pick: vi.fn(), onClose: vi.fn(), onCameraGesture: vi.fn(),
  } }
  const live: { current: BuildingViewState } = { current: { focus: 0, inside: true, flat: false, picking: false, locked: false, selected: null, ...view } }
  const dispose = bindBuildingInteractions({
    map, diorama: null, frame: {} as Frame, count: 1,
    scene: { rooms: [], outlines: [[[[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]]]] } as unknown as Scene,
    poses: { current: [{ o: 0, a: 1 }] },
    live, actions, cameraRaf: { current: 0 }, wheelRaf: { current: 0 }, suppressPointerClick: { current: false }, reduced,
  })
  const click = (x: number, y: number) => listeners.get('click')!({ point: { x, y }, originalEvent: { target: null } })
  type Finger = [x: number, y: number]
  const touch = (type: string, ...fingers: Finger[]) => surface.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), {
    touches: fingers.map(([clientX, clientY], identifier) => ({ identifier, clientX, clientY })),
  }))
  /** Two fingers from `from` to `to` in ten even steps, then lifted. */
  const twoFingers = (from: [Finger, Finger], to: [Finger, Finger]) => {
    touch('touchstart', ...from)
    for (let i = 1; i <= 10; i++) {
      const at = (f: 0 | 1): Finger => [from[f][0] + ((to[f][0] - from[f][0]) * i) / 10, from[f][1] + ((to[f][1] - from[f][1]) * i) / 10]
      touch('touchmove', at(0), at(1))
    }
    touch('touchend')
  }
  return { camera, jumpTo, actions, live, twoFingers, click, dispose }
}

it('tilts when two fingers move up together, and changes nothing else', () => {
  const view = touchView()
  try {
    view.twoFingers([[100, 300], [200, 300]], [[100, 260], [200, 260]])
    expect(view.camera.pitch).toBeGreaterThan(40)
    expect(view.camera.zoom).toBe(18)
    expect(view.camera.bearing).toBe(0)
  } finally { view.dispose() }
})

it.each([
  { move: 'a pinch apart', to: [[60, 300], [240, 300]], zooms: true, turns: false },
  { move: 'a twist', to: [[115, 265], [185, 335]], zooms: false, turns: true },
  { move: 'a sideways drag', to: [[160, 300], [260, 300]], zooms: false, turns: false },
] as const)('$move pans, zooms and turns around the fingers, and never tilts', ({ to, zooms, turns }) => {
  const view = touchView()
  vi.mocked(moveCentre).mockClear()
  try {
    view.twoFingers([[100, 300], [200, 300]], [[...to[0]], [...to[1]]])
    expect(view.camera.pitch).toBe(40)
    expect(view.camera.zoom > 18).toBe(zooms)
    expect(view.camera.bearing !== 0).toBe(turns)
    // The point between the fingers is kept under them.
    expect(moveCentre).toHaveBeenCalled()
  } finally { view.dispose() }
})

it.each([
  { move: 'up together', to: [[100, 260], [200, 260]] },
  { move: 'in a twist', to: [[115, 265], [185, 335]] },
] as const)('on the flat plan, two fingers moving $move neither tilt nor turn', ({ to }) => {
  const view = touchView({ flat: true })
  try {
    view.twoFingers([[100, 300], [200, 300]], [[...to[0]], [...to[1]]])
    expect(view.camera.pitch).toBe(40)
    expect(view.camera.bearing).toBe(0)
  } finally { view.dispose() }
})

describe('double-tap and double-click', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('zoom in one level inside a floor and do nothing else', () => {
    const view = touchView({}, true)
    try {
      view.click(5, 5)
      vi.advanceTimersByTime(150)
      view.click(7, 6)
      vi.advanceTimersByTime(1000)
      expect(view.camera.zoom).toBe(19)
      expect(view.actions.current.pick).not.toHaveBeenCalled()
      expect(view.actions.current.select).not.toHaveBeenCalled()
      expect(view.actions.current.back).not.toHaveBeenCalled()
    } finally { view.dispose() }
  })

  it('ease the zoom in unless motion is reduced', () => {
    const view = touchView()
    vi.stubGlobal('requestAnimationFrame', (run: FrameRequestCallback) => setTimeout(() => run(performance.now()), 16))
    try {
      view.click(5, 5)
      view.click(5, 5)
      const first = view.camera.zoom
      vi.advanceTimersByTime(1000)
      expect(first).toBeLessThan(19)
      expect(view.camera.zoom).toBe(19)
    } finally { view.dispose() }
  })

  it('leave two taps far apart as two single taps', () => {
    const view = touchView()
    try {
      view.click(5, 5)
      view.click(200, 200)
      vi.advanceTimersByTime(1000)
      expect(view.camera.zoom).toBe(18)
      expect(view.actions.current.pick).toHaveBeenCalledTimes(2)
    } finally { view.dispose() }
  })

  it.each([
    { change: 'the view leaves the floor', after: (v: ReturnType<typeof touchView>) => { v.live.current = { ...v.live.current, inside: false, focus: null } } },
    { change: 'another floor opens', after: (v: ReturnType<typeof touchView>) => { v.live.current = { ...v.live.current, focus: 1 } } },
    { change: 'the flat plan opens', after: (v: ReturnType<typeof touchView>) => { v.live.current = { ...v.live.current, flat: true } } },
    { change: 'placing a facility starts', after: (v: ReturnType<typeof touchView>) => { v.live.current = { ...v.live.current, picking: true } } },
    { change: 'two fingers move the view', after: (v: ReturnType<typeof touchView>) => v.twoFingers([[100, 300], [200, 300]], [[60, 300], [240, 300]]) },
  ])('drop a waiting tap when $change', ({ after }) => {
    const view = touchView()
    try {
      view.click(5, 5)
      after(view)
      vi.advanceTimersByTime(1000)
      expect(view.actions.current.pick).not.toHaveBeenCalled()
      expect(view.actions.current.select).not.toHaveBeenCalled()
      expect(view.actions.current.back).not.toHaveBeenCalled()
    } finally { view.dispose() }
  })

  it('do not zoom in the whole-building view, where a tap acts at once', () => {
    const view = touchView({ inside: false, focus: null })
    try {
      view.click(5, 5)
      // A mouse click on a floor goes in at once.
      expect(view.actions.current.enter).toHaveBeenCalledWith(0)
      view.click(5, 5)
      vi.advanceTimersByTime(1000)
      expect(view.camera.zoom).toBe(18)
    } finally { view.dispose() }
  })
})
