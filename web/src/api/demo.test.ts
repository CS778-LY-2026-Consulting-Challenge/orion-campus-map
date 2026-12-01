import { afterEach, expect, it, vi } from 'vitest'
import { getDemoBuildings } from './demo'

afterEach(() => vi.unstubAllGlobals())

it('loads a building from the API', async () => {
  const building = { id: 'demo-building', code: 'D01', name: 'Demo Building', floors: 3 }
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json([building])))

  await expect(getDemoBuildings(new AbortController().signal)).resolves.toEqual([building])
})

it('rejects invalid building data at the API entry point', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json([{ id: 'demo-building', floors: -1 }])))

  await expect(getDemoBuildings(new AbortController().signal)).rejects.toThrow()
})
