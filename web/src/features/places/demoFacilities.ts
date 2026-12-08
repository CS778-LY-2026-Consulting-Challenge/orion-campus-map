import type { BuildingData, Facility, FacilityState, FacilityType, Room, RoomKind } from '../../shared/types'

// #133 replaces these preview records with validated seed facilities. Until
// then, each floor gets a few made-up facilities in rooms of a fitting kind, in
// every marker state, so the 3D view and the cards can be checked (#156).
// None of them has been verified on site.

const SAMPLE_DATE = '2026-12-07T00:00:00Z'
const STATES: FacilityState[] = [
  { condition: 'working', presence: 'present', updatedAt: SAMPLE_DATE },
  { condition: 'unknown', presence: 'unknown', updatedAt: null },
  { condition: 'not-working', presence: 'present', updatedAt: SAMPLE_DATE },
  { condition: 'working', presence: 'absent', updatedAt: SAMPLE_DATE },
]

// Which rooms a facility type goes in; drinking water sits by the lifts.
const PLACES: { type: FacilityType; name: string; kind: RoomKind; perFloor: number }[] = [
  { type: 'water', name: 'Drinking water', kind: 'lift', perFloor: 1 },
  { type: 'microwave', name: 'Microwave', kind: 'food', perFloor: 1 },
  { type: 'printer', name: 'Printer', kind: 'study', perFloor: 1 },
  { type: 'vending', name: 'Vending machine', kind: 'food', perFloor: 1 },
]

const DEMO_PREFIX = 'demo-'

/** A made-up facility from this file, so lists can say it is a demo. */
export function isDemo(facility: Facility) {
  return facility.id.startsWith(DEMO_PREFIX)
}

export function demoFacilitiesFor(building: BuildingData): Facility[] {
  const facilities: Facility[] = []
  for (const floor of building.floors) {
    for (const place of PLACES) {
      const rooms = building.rooms.filter((room: Room) => room.floorId === floor.id && room.kind === place.kind)
      for (const room of rooms.slice(0, place.perFloor)) {
        facilities.push({
          id: `${DEMO_PREFIX}${place.type}-${room.id}`,
          type: place.type,
          floorId: floor.id,
          roomId: room.id,
          point: room.point,
          name: `${place.name} (demo)`,
          details: 'Sample card data only. This facility has not been verified.',
          state: STATES[facilities.length % STATES.length],
        })
      }
    }
  }
  return facilities
}
