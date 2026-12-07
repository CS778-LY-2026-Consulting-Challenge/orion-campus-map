// Picking a location on a floor for a new facility (#168). The app turns
// picking on while its add form is open (#150), and gets the floor, the room
// and the position back.
import type { XY } from './frame'
import { inPolygon, roomAt, type Scene } from './scene'

/**
 * What is at a plan point on floor `f`: the room there, or no room on open
 * floor. Null when the point is off the floor, so nothing is picked there.
 */
export function pickAt(scene: Pick<Scene, 'outlines' | 'rooms'>, f: number, p: XY): { roomId: string | null } | null {
  const room = roomAt(scene.rooms, f, p)
  if (room) return { roomId: room.id }
  return scene.outlines[f].some((poly) => inPolygon(p, poly)) ? { roomId: null } : null
}
