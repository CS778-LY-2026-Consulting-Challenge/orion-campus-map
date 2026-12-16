import { useState } from 'react'
import type { Facility, Room } from '../../shared/types'
import { Icon } from '../../shared/brand'
import { facilityTypeIcons, markerState, markerStateLabels } from '../../map/floor3d/facilityState'
import { CategoryReview } from './CategoryReview'
import { useNow } from './useNow'
import { reportSummary, updatedLabel } from './updateChoices'
import { categoryIsHighlighted, summarizeFacilities, summarizeRooms, type SummaryCategory } from './facilitySummary'

type Props = {
  facilities: Facility[]
  rooms?: Room[]
  highlightedIds?: string[]
  onSelect: (id: string) => void
  onHighlight?: (ids: string[]) => void
}

function FacilityRows({ facilities, onSelect }: Pick<Props, 'facilities' | 'onSelect'>) {
  const now = useNow()
  return <ul className="room-facility-list">
    {facilities.map((facility) => {
      const state = markerState(facility.state, facility.quantity)
      return <li key={facility.id}>
        <button type="button" onClick={() => onSelect(facility.id)}>
          <span className="room-facility-icon"><Icon name={facilityTypeIcons[facility.type]} size={21} /></span>
          <span className="room-facility-name">
            <strong>{facility.name}{facility.quantity > 1 && ` ×${facility.quantity}`}</strong>
            <span className={`room-facility-status is-${state}`}>{facility.quantity > 1 ? reportSummary(facility).headline : markerStateLabels[state]}</span>
            {facility.unconfirmed && <small className="facility-unconfirmed">Unconfirmed</small>}
            {facility.state.updatedAt && <small className="room-facility-updated">
              Updated {updatedLabel(facility.state.updatedAt, now)}
            </small>}
          </span>
          <Icon name="back" size={16} className="room-facility-chevron" />
        </button>
      </li>
    })}
  </ul>
}

function CategoryRows({ categories, rooms, highlightedIds, onHighlight }: {
  categories: SummaryCategory[]
  rooms: Room[]
  highlightedIds: string[]
  onHighlight: (ids: string[]) => void
}) {
  const now = useNow()
  const selected = categories.filter(({ ids }) => categoryIsHighlighted(ids, highlightedIds))
  return <>
    <ul className="room-facility-list facility-category-rows">
      {categories.map(({ key, group, label, icon, count, ids, members, summary }) => {
        const active = categoryIsHighlighted(ids, highlightedIds)
        return <li key={key} className={active ? 'facility-category-item is-highlighted' : 'facility-category-item'}>
          <button type="button" aria-pressed={active}
            aria-label={`Highlight ${count} ${label} ${group === 'room' ? 'rooms' : 'facilities'} on map`}
            onClick={() => onHighlight(active ? [] : ids)}>
            <span className="room-facility-icon"><Icon name={icon} size={21} /></span>
            <span className="room-facility-name">
              <strong>{label}</strong><span className="room-facility-status">{summary}</span>
            </span>
            <span className="facility-category-total">{count}</span><Icon name="locate" size={17} />
          </button>
          <CategoryReview facilities={members} rooms={rooms} highlightedIds={highlightedIds} now={now} onHighlight={onHighlight} />
        </li>
      })}
    </ul>
    {selected.length > 0 && <span className="facility-selection-status" role="status">
      {selected.map(({ label }) => label).join(', ')} highlighted on the map.
    </span>}
  </>
}

export function FacilityList({ facilities, onSelect, onHighlight, highlightedIds = [], rooms = [] }: Props) {
  const { categories, total } = summarizeFacilities(facilities)
  return <section className="room-facilities" aria-label="Facilities at this place">
    <h3>Recorded facilities <span>{total}</span></h3>
    {total === 0 ? <p className="room-facility-empty">No facilities recorded yet.</p>
      : onHighlight ? <CategoryRows categories={categories} rooms={rooms} highlightedIds={highlightedIds} onHighlight={onHighlight} />
        : <FacilityRows facilities={facilities} onSelect={onSelect} />}
  </section>
}

/** Room categories from the map data, independent of the facility API. */
export function MapRoomList({ rooms, highlightedIds = [], onHighlight }: { rooms: Room[]; highlightedIds?: string[]; onHighlight: (ids: string[]) => void }) {
  const [expanded, setExpanded] = useState(false)
  const categories = summarizeRooms(rooms)
  const common = categories.filter(({ key }) => key === 'study' || key === 'toilets')
  const moreCount = categories.length - common.length
  if (categories.length === 0) return null
  return <section className="room-facilities map-rooms" aria-label="Rooms on the University map">
    <h3>Rooms on the University map</h3>
    <CategoryRows categories={expanded ? categories : common} rooms={rooms} highlightedIds={highlightedIds} onHighlight={onHighlight} />
    {moreCount > 0 && <button type="button" className="map-room-more" aria-expanded={expanded}
      onClick={() => setExpanded(!expanded)}>
      <Icon name={expanded ? 'up' : 'down'} size={16} />
      {expanded ? 'Show fewer room types' : 'More room types'}
      {!expanded && <span>{moreCount}</span>}
    </button>}
  </section>
}
