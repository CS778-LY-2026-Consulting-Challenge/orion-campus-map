import type { Facility, Room } from '../../shared/types'
import { facilityTypeLabels } from '../../shared/placeLabels'
import { updatedLabel } from './updateChoices'
import { facilityReviewGroups, sameHighlightedFacilities, type ReviewReason } from './facilityReview'

type Props = {
  facilities: Facility[]
  rooms: Room[]
  highlightedIds: string[]
  now: number
  onHighlight: (ids: string[]) => void
}

const descriptions: Record<ReviewReason, string> = {
  overdue: 'Last report is over 24 hours old',
  unknown: 'Status needs confirmation',
}

export function CategoryReview({ facilities, rooms, highlightedIds, now, onHighlight }: Props) {
  const groups = facilityReviewGroups(facilities, now)
  const type = facilities[0]?.type
  if (!type || (!groups.overdue.length && !groups.unknown.length)) return null
  const selected = (['overdue', 'unknown'] as const).find((reason) => sameHighlightedFacilities(groups[reason].map((facility) => facility.id), highlightedIds))

  const details = (selected ? groups[selected] : []).map((facility) => {
    const location = rooms.find((room) => room.id === facility.roomId)?.code ?? null
    const customName = facility.name !== facilityTypeLabels[type]
    const name = customName ? facility.name : location ?? (selected && groups[selected].length > 1 ? facility.name : null)
    return { facility, location, name }
  }).filter(({ facility, location, name }) => name || location || facility.state.updatedAt)

  return <>
    <div className="facility-review-actions">
      <span className="facility-review-label">Status needs confirmation</span>
      {(['overdue', 'unknown'] as const).map((reason) => {
        const members = groups[reason]
        if (!members.length) return null
        const label = reason === 'overdue' ? `${members.length} overdue` : `${members.length} unknown`
        return <button key={reason} type="button" className="facility-review-link"
          aria-label={`Highlight ${label} ${facilityTypeLabels[type]} facilities`}
          aria-pressed={selected === reason} title={descriptions[reason]}
          onClick={() => onHighlight(selected === reason ? [] : members.map((facility) => facility.id))}>
          {label}
        </button>
      })}
    </div>
    {details.length > 0 && <div className="facility-review-details" role="region" aria-label={`${facilityTypeLabels[type]} records to review`}>
      <ul>{details.map(({ facility, location, name }) => <li key={facility.id}>
        {name && <strong>{name}</strong>}
        {location && name !== location && <span>{location}</span>}
        {facility.state.updatedAt && <small>Updated {updatedLabel(facility.state.updatedAt, now)}</small>}
      </li>)}</ul>
    </div>}
  </>
}
