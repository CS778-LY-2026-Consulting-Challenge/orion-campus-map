import type { Facility } from '../../shared/types'

export const REVIEW_AFTER_MS = 24 * 60 * 60 * 1000
export type ReviewReason = 'overdue' | 'unknown'

/** Old reports are overdue; incomplete or unreported records need a status check. */
export function facilityReviewReason(facility: Facility, now: number): ReviewReason | null {
  const { updatedAt, presence, condition } = facility.state
  if (updatedAt !== null && now - Date.parse(updatedAt) > REVIEW_AFTER_MS) return 'overdue'
  if (condition === 'partial' && (facility.state.workingCount ?? 0) + (facility.state.faultyCount ?? 0) < facility.quantity) return 'unknown'
  if (updatedAt === null || presence === 'unknown' || (presence === 'present' && condition === 'unknown')) return 'unknown'
  return null
}

export function facilityReviewGroups(facilities: Facility[], now: number) {
  const overdue: Facility[] = []
  const unknown: Facility[] = []
  for (const facility of facilities) {
    const reason = facilityReviewReason(facility, now)
    if (reason === 'overdue') overdue.push(facility)
    else if (reason === 'unknown') unknown.push(facility)
  }
  return { overdue, unknown }
}

export function sameHighlightedFacilities(ids: string[], highlightedIds: string[]) {
  const selected = new Set(highlightedIds)
  return ids.length > 0 && ids.length === selected.size && ids.every((id) => selected.has(id))
}
