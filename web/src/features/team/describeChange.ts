// A waiting change in words (#306): what it is, and each value it would change.
import type { BuildingData, WaitingChange } from '../../shared/types'
import { metres } from '../../map/entrances'
import { describeLocation } from '../add/location'

export type ChangeRow = { label: string; from: string; to: string }

export const changeTitles: Record<WaitingChange['kind'], string> = {
  added: 'New facility',
  edited: 'Correction',
  removed: 'Request to remove',
}

export function changeRows({ facility, proposed }: WaitingChange, building: BuildingData): ChangeRow[] {
  if (!proposed) return []
  const rows: ChangeRow[] = []
  const { name, quantity, place, details } = proposed
  if (name !== null) rows.push({ label: 'Name', from: facility.name, to: name })
  if (quantity !== null) rows.push({ label: 'Total', from: String(facility.quantity), to: String(quantity) })
  if (place !== null) {
    const from = describeLocation(building, facility)
    const to = describeLocation(building, place)
    // A pin moved within one room reads the same, so say how far it moves.
    rows.push({ label: 'Place', from, to: from === to ? `Same place, ${Math.max(1, Math.round(metres(facility.point, place.point)))} m away` : to })
  }
  if (details !== null) rows.push({ label: 'Details', from: facility.details ?? 'None', to: details || 'None' })
  return rows
}

/** What rejecting does, said before it is sent. A student's typed text goes for good (#305). */
export function rejectionWarning({ kind, proposed }: WaitingChange): string {
  if (kind === 'removed') return 'It stays on the map.'
  if (kind === 'added') return 'It leaves the map for everyone. A typed name and details are deleted and cannot be brought back.'
  const kept = 'Everyone keeps seeing the current information.'
  return proposed && (proposed.name !== null || proposed.details !== null)
    ? `${kept} The proposed name and details are deleted and cannot be brought back.`
    : kept
}
