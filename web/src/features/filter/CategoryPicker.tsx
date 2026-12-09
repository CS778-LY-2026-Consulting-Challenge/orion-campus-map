import { useEffect, useMemo, useRef, useState } from 'react'
import type { Facility, Floor, Room } from '../../shared/types'
import { Icon } from '../../shared/brand'
import { chosenCount, filterPlaces, type FilterChoice } from './filter'
import { FILTER_OPTION_GROUPS } from './filterOptions'
import { exploreCategories, recordedCountLabel } from '../places/exploreDestinations'

type Props = {
  floors: Floor[]
  rooms: Room[]
  facilities: Facility[]
  choice: FilterChoice
  onApply: (choice: FilterChoice) => void
  onCancel: () => void
}

/** A secondary editor inside exploration results, rather than another map sheet. */
export function CategoryPicker({ floors, rooms, facilities, choice, onApply, onCancel }: Props) {
  const [draft, setDraft] = useState(choice)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [])
  const categories = useMemo(() => new Map(exploreCategories(facilities, rooms)
    .map(category => [`${category.group}:${category.key}`, category])), [rooms, facilities])
  const total = filterPlaces({ floors, rooms }, facilities, draft).length
  const options = [...FILTER_OPTION_GROUPS[1].options, ...FILTER_OPTION_GROUPS[0].options]
    .filter(option => categories.has(option.id) || option.chosen(draft))
  return <>
    <div className="explore-results-heading"><div><h3 ref={heading} tabIndex={-1}>Combined search</h3><small>{draft.onlyWorking ? 'Any selected type · Has working units' : 'Find any selected type'}</small></div>
      <button type="button" aria-label="Cancel category selection" onClick={onCancel}><Icon name="close" size={18} /></button>
    </div>
    <div className="explore-combination-options" role="group" aria-label="Search categories">
      <div className="explore-combination-grid">{options.map(option => <button type="button" key={option.id} data-option-id={option.id}
            aria-pressed={option.chosen(draft)} aria-label={`${option.label}, ${categories.has(option.id) ? recordedCountLabel(categories.get(option.id)!) : '0 recorded'}`}
            onClick={() => setDraft(option.toggle(draft))}>
            <span className="explore-combination-icon"><Icon name={option.icon} size={18} /><small>{categories.get(option.id)?.count ?? 0}</small></span><span>{option.label}</span>
          </button>)}</div>
    </div>
    <div className="explore-combination-actions"><button type="button" onClick={onCancel}>Cancel</button>
      <button type="button" disabled={chosenCount(draft) === 0} onClick={() => onApply({ ...draft, onlyWorking: draft.facilityTypes.length > 0 && draft.onlyWorking })}>Show {total} {total === 1 ? 'location' : 'locations'}</button>
    </div>
  </>
}
