import { facilityTypeLabels } from '../../shared/placeLabels'
import type { Facility, Room } from '../../shared/types'
import { Icon } from '../../shared/brand'
import { facilityTypeIcons, markerState, markerStateLabels } from '../../map/floor3d/facilityState'
import { useNow } from './useNow'
import { updatedLabel } from './updateChoices'
import { categoryIsHighlighted, summarizeFacilities } from './facilitySummary'

type Props = {
  facilities: Facility[]
  studyRooms?: Room[]
  highlightedIds?: string[]
  onSelect: (id: string) => void
  onHighlight?: (ids: string[]) => void
}

type Category = ReturnType<typeof summarizeFacilities>['categories'][number]

function FacilityRows({ facilities, onSelect }: Pick<Props, 'facilities' | 'onSelect'>) {
  const now = useNow()
  const dateTime = new Intl.DateTimeFormat('en-NZ', { dateStyle: 'medium', timeStyle: 'short' })
  return <ul className="room-facility-list">
    {facilities.map((facility) => {
      const state = markerState(facility.state)
      return <li key={facility.id}>
        <button type="button" onClick={() => onSelect(facility.id)}>
          <span className="room-facility-icon"><Icon name={facilityTypeIcons[facility.type]} size={21} /></span>
          <span className="room-facility-name">
            <strong>{facility.name}</strong>
            <span className={`room-facility-status is-${state}`}>{markerStateLabels[state]}</span>
            {facility.state.updatedAt && <small className="room-facility-updated">
              Updated {updatedLabel(facility.state.updatedAt, now, dateTime)}
            </small>}
          </span>
          <Icon name="back" size={16} className="room-facility-chevron" />
        </button>
      </li>
    })}
  </ul>
}

function CategoryRows({ categories, highlightedIds, onHighlight }: {
  categories: Category[]
  highlightedIds: string[]
  onHighlight: (ids: string[]) => void
}) {
  const selected = categories.filter(({ ids }) => categoryIsHighlighted(ids, highlightedIds))
  return <>
    <ul className="room-facility-list facility-category-rows">
      {categories.map(({ type, count, ids, summary }) => {
        const active = categoryIsHighlighted(ids, highlightedIds)
        return <li key={type}>
          <button type="button" aria-pressed={active}
            aria-label={`Highlight ${count} ${facilityTypeLabels[type]} facilities on map`}
            onClick={() => onHighlight(active ? [] : ids)}>
            <span className="room-facility-icon"><Icon name={facilityTypeIcons[type]} size={21} /></span>
            <span className="room-facility-name">
              <strong>{facilityTypeLabels[type]}</strong><span className="room-facility-status">{summary}</span>
            </span>
            <span className="facility-category-total">{count}</span><Icon name="locate" size={17} />
          </button>
        </li>
      })}
    </ul>
    {selected.length > 0 && <span className="facility-selection-status" role="status">
      {selected.map(({ type }) => facilityTypeLabels[type]).join(', ')} highlighted on the map.
    </span>}
  </>
}

export function FacilityList({ facilities, onSelect, onHighlight, highlightedIds = [], studyRooms = [] }: Props) {
  const { real, demo, categories, total } = summarizeFacilities(facilities, studyRooms)
  return <section className="room-facilities" aria-label="Facilities at this place">
    <h3>Recorded facilities <span>{total}</span></h3>
    {total === 0 ? <p className="room-facility-empty">No facilities recorded yet.</p>
      : onHighlight ? <CategoryRows categories={categories} highlightedIds={highlightedIds} onHighlight={onHighlight} />
        : <FacilityRows facilities={real} onSelect={onSelect} />}
    {demo.length > 0 && <details className="room-demo-facilities">
      <summary>More information</summary>
      <p>Demo examples · {demo.length} · not included in recorded totals</p>
      <FacilityRows facilities={demo} onSelect={onSelect} />
    </details>}
  </section>
}
