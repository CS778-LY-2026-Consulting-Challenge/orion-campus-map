import type { Room } from './types'

/**
 * Rooms the public cannot use, from words in their name or details. They are
 * never offered as study spaces or toilets (#160).
 */
const RESTRICTED = /\b(restricted|staff only|staff use|authori[sz]ed|no public access|postgrad(uate)?|key access)\b/i

export function isRestricted(room: Room) {
  return RESTRICTED.test(`${room.name} ${room.details ?? ''}`)
}

export function canAddStudySpace(room: Room): boolean {
  return room.kind === 'study' && !isRestricted(room)
    && !/prayer|community|disab|resource room/i.test(`${room.name} ${room.details ?? ''}`)
}
