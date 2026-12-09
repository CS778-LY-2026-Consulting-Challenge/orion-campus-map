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
  return room.kind === 'study' && !isRestricted(room)
    && !/prayer|community|disab|resource room/i.test(`${room.name} ${room.details ?? ''}`)
}

/** Room categories offered by both the overview and the map filter. */
export const MAP_ROOM_KINDS = ['study', 'toilet', 'teaching', 'lab', 'food', 'service', 'office', 'lift', 'stairs', 'other'] as const satisfies readonly Room['kind'][]

export function isListedMapRoom(room: Room): boolean {
  return room.kind === 'study' ? isOpenStudySpace(room) : !isRestricted(room)
}
