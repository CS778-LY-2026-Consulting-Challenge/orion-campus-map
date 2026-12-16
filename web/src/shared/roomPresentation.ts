import type { IconName } from './brand'
import type { Room, ToiletType } from './types'
import { placeSubtypeLabel, type PlaceSubtype } from './placeCategories'
import { isListedMapRoom } from './placeEligibility'
import { roomKindLabels } from './placeLabels'

export const TOILET_PRESENTATION: Record<ToiletType, { label: string; icon: IconName }> = {
  Female: { label: "Women's toilet", icon: 'toiletFemale' },
  Male: { label: "Men's toilet", icon: 'toiletMale' },
  Unisex: { label: 'Unisex toilet', icon: 'toiletUnisex' },
  'Gender Diverse': { label: 'Gender diverse toilet', icon: 'toiletInclusive' },
  Accessible: { label: 'Accessible toilet', icon: 'accessible' },
  Shower: { label: 'Shower', icon: 'shower' },
  Squat: { label: 'Squat toilet', icon: 'squatToilet' },
}

export function roomWayfinding(room: Pick<Room, 'kind' | 'toiletType'>): { label: string; icon: IconName; tone: 'toilet' | 'shower' | 'circulation' } | null {
  if (room.kind === 'toilet') return {
    ...(room.toiletType ? TOILET_PRESENTATION[room.toiletType] : { label: 'Toilet', icon: 'toilet' as const }),
    tone: room.toiletType === 'Shower' ? 'shower' : 'toilet',
  }
  if (room.kind === 'lift' || room.kind === 'stairs') return {
    label: room.kind === 'lift' ? 'Lift' : 'Stairs', icon: room.kind, tone: 'circulation',
  }
  return null
}

/** What a room is, for its card: the toilet or wayfinding label, else its agreed subtype (#301), else its kind. */
export function roomTypeLabel(room: Pick<Room, 'kind' | 'toiletType' | 'place'>): string {
  return roomWayfinding(room)?.label ?? (room.place ? placeSubtypeLabel(room.place.subtype) : roomKindLabels[room.kind])
}

/** The icon for each agreed subtype (#301), from the design in #302: related subtypes share one. */
export const PLACE_ICONS: Record<PlaceSubtype, IconName> = {
  study: 'study', library: 'library',
  teaching: 'teaching', 'lecture-theatre': 'teaching', 'computer-room': 'computer',
  'specialist-lab': 'lab', 'research-lab': 'lab', 'postgraduate-lab': 'lab', 'undergraduate-lab': 'lab', music: 'lab', media: 'lab',
  toilet: 'toilet', shower: 'shower',
  food: 'food', bar: 'bar',
  'student-hub': 'support', health: 'support', 'disability-support': 'support', parenting: 'support', kitchen: 'kitchen',
  gym: 'gym', community: 'community',
  grocery: 'shopping', pharmacy: 'shopping', post: 'shopping', retail: 'shopping',
  'bike-storage': 'bike', 'vehicle-parking': 'parking',
}

/** The place icons once each, named as in the design (#302), for the legend. Toilets and showers are listed with their types. */
export const PLACE_ICON_LEGEND: readonly RoomCategory[] = [
  { icon: 'study', label: 'Study space' }, { icon: 'library', label: 'Library' },
  { icon: 'teaching', label: 'Teaching' }, { icon: 'computer', label: 'Computer room' }, { icon: 'lab', label: 'Specialist lab' },
  { icon: 'food', label: 'Food venue' }, { icon: 'bar', label: 'Bar' },
  { icon: 'support', label: 'Student service' }, { icon: 'kitchen', label: 'Kitchen' },
  { icon: 'gym', label: 'Gym' }, { icon: 'community', label: 'Community space' },
  { icon: 'shopping', label: 'Shopping' }, { icon: 'bike', label: 'Bike storage' }, { icon: 'parking', label: 'Vehicle parking' },
]

/** How a room's category shows: its icon, and its subtype in words. */
export type RoomCategory = { icon: IconName; label: string }

/**
 * The category a room shows on the 3D floor. Only rooms that lists offer have one, so a
 * staff-only study room never looks open. Toilets, lifts and stairs keep their own icons
 * (`roomWayfinding`).
 */
export function roomCategory(room: Room): RoomCategory | null {
  if (!room.place || roomWayfinding(room) || !isListedMapRoom(room)) return null
  return { icon: PLACE_ICONS[room.place.subtype], label: placeSubtypeLabel(room.place.subtype) }
}
