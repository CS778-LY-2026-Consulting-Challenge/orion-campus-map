import { expect, it, vi } from 'vitest'
import type maplibregl from 'maplibre-gl'
import type { CampusBuilding } from '../adapter'
import { focusCampusBuilding } from './focusBuilding'

const building: CampusBuilding = {
  id: 'demo', code: 'D01', name: 'Demo Hall', point: [1, 1],
  shape: [[[[0, 0], [2, 0], [2, 2], [0, 2], [0, 0]]]],
}
const rect = (left: number, top: number, width: number, height: number) => ({ left, top, width, height, right: left + width, bottom: top + height })
function view(width: number, height: number, overlays: Record<string, ReturnType<typeof rect>>) {
  const fitBounds = vi.fn<maplibregl.Map['fitBounds']>()
  const map = {
    fitBounds,
    getContainer: () => ({
      getBoundingClientRect: () => rect(0, 0, width, height),
      closest: () => ({ querySelector: (selector: string) => overlays[selector] ? { getBoundingClientRect: () => overlays[selector] } : null }),
    }),
  } as unknown as maplibregl.Map
  return { map, fitBounds }
}

it('fits the whole selected footprint above the mobile information panel and navigation', () => {
  const { map, fitBounds } = view(390, 844, {
    '.app-explore-header': rect(16, 24, 358, 60),
    '.app-building-panel': rect(0, 480, 390, 292),
    '.app-mobile-nav': rect(0, 772, 390, 72),
    '.app-desktop-sidebar': rect(0, 0, 0, 0),
  })
  focusCampusBuilding(map, building)
  const [bounds, options] = fitBounds.mock.calls[0]
  expect((bounds as maplibregl.LngLatBounds).toArray()).toEqual([[0, 0], [2, 2]])
  expect(options?.padding).toEqual({ top: 104, left: 20, right: 20, bottom: 384 })
  expect(options?.maxZoom).toBe(18)
})

it('uses the space beside the desktop information panel', () => {
  const { map, fitBounds } = view(1280, 800, {
    '.app-explore-header': rect(108, 20, 1100, 126),
    '.app-building-panel': rect(108, 166, 390, 590),
    '.app-desktop-sidebar': rect(0, 0, 88, 800),
  })
  focusCampusBuilding(map, building)
  expect(fitBounds.mock.calls[0][1]?.padding).toEqual({ top: 166, left: 518, right: 20, bottom: 20 })
})

it('can locate a building that has a label point but no footprint', () => {
  const { map, fitBounds } = view(390, 844, {})
  focusCampusBuilding(map, { ...building, shape: [] })
  expect((fitBounds.mock.calls[0][0] as maplibregl.LngLatBounds).toArray()).toEqual([[1, 1], [1, 1]])
})
