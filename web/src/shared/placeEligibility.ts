import type { IconName } from './brand'
import { PLACE_GROUPS, placeGroupLabels } from './placeCategories'
import type { Room } from './types'

/**
 * Rooms the public cannot use, from words in their name or details. They are
 * never offered as study spaces or toilets (#160).
 */
const RESTRICTED = /\b(restricted|staff only|staff use|authori[sz]ed|no public access|postgrad(uate)?|key access)\b/i

export function isRestricted(room: Room) {
  return RESTRICTED.test(`${room.name} ${room.details ?? ''}`)
}

/** An open study space (see GLOSSARY.md): a designated study room the public can use. */
export function isOpenStudySpace(room: Room): boolean {
  return room.place?.subtype === 'study' && !isRestricted(room)
    && !/prayer|community|disab|resource room/i.test(`${room.name} ${room.details ?? ''}`)
}

/** Whether lists, filters and counts offer the room: it has an agreed category (#300) and the public can use it. */
export function isListedMapRoom(room: Room): boolean {
  if (!room.place) return false
  return room.place.subtype === 'study' ? isOpenStudySpace(room) : !isRestricted(room)
}

/**
 * The room categories the overview and the map filter offer: open study
 * spaces first, as students look for them most, then the seven browse groups.
 */
export const MAP_ROOM_CATEGORIES = ['study', ...PLACE_GROUPS] as const
export type MapRoomCategory = (typeof MAP_ROOM_CATEGORIES)[number]

export const mapRoomCategoryLabels: Record<MapRoomCategory, string> = { study: 'Study space', ...placeGroupLabels }

export const mapRoomCategoryIcons: Record<MapRoomCategory, IconName> = {
  study: 'study', learning: 'teaching', toilets: 'toilet', food: 'food', services: 'support',
  'things-to-do': 'star', shopping: 'shopping', parking: 'parking',
}

/** The categories a listed room is in. A room in several groups is still one room. */
export function mapRoomCategories(room: Room): MapRoomCategory[] {
  if (!isListedMapRoom(room) || !room.place) return []
  const groups: MapRoomCategory[] = room.place.groups
  return room.place.subtype === 'study' ? ['study', ...groups] : groups
}
