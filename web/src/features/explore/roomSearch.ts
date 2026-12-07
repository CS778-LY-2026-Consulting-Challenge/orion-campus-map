// Room-code search in the pilot building (#159). Spaces, hyphens and letter
// case do not matter, and the building's own code can be left out, so "315-303",
// "315 303" and "303" all find room 315-303. A whole code finds that room first;
// a part of one lists the rooms it starts.
import type { BuildingData, Room } from '../../shared/types'

export type RoomMatch = { room: Room; floorName: string; exact: boolean }

const normalize = (text: string) => text.toLocaleLowerCase().replace(/[\s-]/g, '')

/** Whether a search looks like a room code: codes always have a digit. */
export function looksLikeRoomCode(query: string) {
  return /\d/.test(query)
}

export function searchRooms(data: BuildingData, query: string, limit = 8): RoomMatch[] {
  const wanted = normalize(query)
  if (!looksLikeRoomCode(wanted)) return []
  const building = normalize(data.building.code)
  // Rooms on hidden floors are not in the data; this also skips any room whose floor is missing.
  const floorName = new Map(data.floors.map((f) => [f.id, f.name]))
  const matches: RoomMatch[] = []
  for (const room of data.rooms) {
    const name = floorName.get(room.floorId)
    if (room.code === null || name === undefined) continue
    const full = normalize(room.code)
    const local = full.startsWith(building) ? full.slice(building.length) : full
    if (full === wanted || local === wanted) matches.push({ room, floorName: name, exact: true })
    else if (full.startsWith(wanted) || local.startsWith(wanted)) matches.push({ room, floorName: name, exact: false })
  }
  return matches
    .sort((a, b) => Number(b.exact) - Number(a.exact) || (a.room.code ?? '').localeCompare(b.room.code ?? '', undefined, { numeric: true }))
    .slice(0, limit)
}
