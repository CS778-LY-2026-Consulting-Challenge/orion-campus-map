// Test-only: the agreed place (#301) the adapter gives a typical room of each
// kind, so made-up rooms in tests look like converted ones.
import type { Place } from '../shared/placeCategories'
import type { Room, RoomKind } from '../shared/types'

const PLACES: Record<RoomKind, Place | null> = {
  study: { subtype: 'study', groups: ['learning'] },
  teaching: { subtype: 'teaching', groups: ['learning'] },
  lab: { subtype: 'specialist-lab', groups: ['learning'] },
  toilet: { subtype: 'toilet', groups: ['toilets'] },
  food: { subtype: 'food', groups: ['food'] },
  service: { subtype: 'student-hub', groups: ['services'] },
  office: null, lift: null, stairs: null, other: null,
}

export function placed(kind: RoomKind, name = 'Room'): Pick<Room, 'place' | 'source'> {
  return { place: PLACES[kind], source: { name, type: kind, categories: [] } }
}
