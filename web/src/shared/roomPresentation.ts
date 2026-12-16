import type { IconName } from './brand'
import type { Room, ToiletType } from './types'
import { placeSubtypeLabel } from './placeCategories'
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
