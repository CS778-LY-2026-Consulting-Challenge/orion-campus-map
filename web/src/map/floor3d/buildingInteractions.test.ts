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
    enter: vi.fn(), back: vi.fn(), preview: vi.fn(), select: vi.fn(), selectRoom: vi.fn(), pick: vi.fn(), onClose: vi.fn(),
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
