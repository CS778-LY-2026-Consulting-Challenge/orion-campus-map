// Gives a building's floors the walls drawn on the University's floor plans:
// walls where the plan draws them, with doorways, instead of a wall round
// every room. Each floor changes over when its plan has been read; until then,
// and wherever a plan cannot be read, the floor keeps a wall round every room.
import { useEffect } from 'react'
import type { Floor } from '../../shared/types'
import { loadFloorPlanSource, type FloorPlanSource } from '../adapter'
import type { Diorama } from './diorama/Diorama'
import type { Frame } from './frame'
import { loadPlanRaster } from './planRaster'
import { planWalls } from './planWalls'
import type { Scene } from './scene'

/** Buildings drawn from the floor plans and the routing graph: walls, doorways and entrances, checked floor by floor. */
export const DETAILED_BUILDINGS: ReadonlySet<string> = new Set(['315'])
/** Below this share of room edges drawn as wall, a floor's plan does not match its rooms. */
const MIN_COVERAGE = 0.4

export function usePlanWalls(diorama: Diorama | null, code: string, floors: Floor[], scene: Scene, frame: Frame) {
  useEffect(() => {
    if (!diorama || !DETAILED_BUILDINGS.has(code)) return
    const controller = new AbortController()
    const { signal } = controller
    // A floor that cannot be read keeps a wall round every room, which still shows the rooms.
    const warn = (error: unknown) => { if (!signal.aborted) console.warn('A floor plan could not be read', error) }
    const readFloor = async (source: FloorPlanSource, f: number, level: string) => {
      // Real positions: toMap is where the view draws them, moved for drawing.
      const outline = scene.outlines[f].flat(2).map(frame.toLngLat)
      const { raster, toPixel } = await loadPlanRaster(source, level, outline, signal)
      const rooms = scene.rooms.filter((r) => r.f === f && r.hasGeometry)
      // Only spaces the data marks as not for use can be solid wall; a lift or a room never is.
      const notForUse = new Set(rooms.filter((r) => r.kind === 'other').map((r) => r.polygons))
      const walls = planWalls(rooms.map((r) => r.polygons), raster, (p) => toPixel(frame.toLngLat(p)), (room) => notForUse.has(room))
      if (!signal.aborted && walls.coverage >= MIN_COVERAGE) diorama.setPlanWalls(f, walls)
    }
    const read = async () => {
      const source = await loadFloorPlanSource(code, signal)
      // One floor at a time: each plan picture is a few megabytes of pixels.
      for (const [f, floor] of floors.entries()) {
        const level = source.levels.get(floor.id)
        if (level === undefined || signal.aborted) continue
        await readFloor(source, f, level).catch(warn)
      }
    }
    read().catch(warn)
    return () => controller.abort()
  }, [diorama, code, floors, scene, frame])
}
