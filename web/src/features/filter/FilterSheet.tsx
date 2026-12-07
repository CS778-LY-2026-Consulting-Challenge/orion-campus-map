// The facility type filter in the 3D view (#160), after the #94 design: pick
// several types, then see the places that matched and which types each has.
// It sits where the place card sits (the place-sheet layout from #210).
import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Icon, type IconName } from '../../shared/brand'
import { facilityTypeLabels } from '../../shared/placeLabels'
import type { BuildingData, Facility, FacilityType } from '../../shared/types'
import { FILTER_TYPES, filterPlaces, type FilterChoice, type PlaceResult, type ShownState } from './filter'
import '../places/place-details.css'
import './filter.css'

const stateWords: Record<ShownState, string> = {
  working: 'Working', 'not-working': 'Not working', unknown: 'Unknown', absent: 'Not there',
}
const stateIcons: Record<ShownState, IconName> = {
  working: 'working', 'not-working': 'notWorking', unknown: 'unknown', absent: 'absent',
}

type Props = {
  building: BuildingData
  facilities: Facility[]
  choice: FilterChoice
  results: PlaceResult[]
  onChange: (choice: FilterChoice) => void
  onOpenPlace: (place: PlaceResult) => void
  onClose: () => void
  /** The map actions, which sit beside the sheet on phones (#226). */
  children?: ReactNode
}

export function FilterSheet({ building, facilities, choice, results, onChange, onOpenPlace, onClose, children }: Props) {
  const [editing, setEditing] = useState(false)
  // With no type chosen there are no results to show, so the sheet asks for one.
  const picking = editing || choice.types.length === 0
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => { headingRef.current?.focus() }, [picking])

  return (
    <section className="place-sheet filter-sheet" aria-label="Filter facility types"
      onKeyDown={(event) => {
        // The 3D map listens on the window. Keep its shortcuts out of the sheet.
        event.stopPropagation()
        if (event.key === 'Escape') {
          event.preventDefault()
          onClose()
        }
      }}>
      {picking
        ? <Picker building={building} facilities={facilities} choice={choice} headingRef={headingRef}
            onApply={(next) => { onChange(next); setEditing(false) }} onClose={onClose} />
        : <Results building={building} choice={choice} results={results} headingRef={headingRef}
            onChange={onChange} onEdit={() => setEditing(true)} onOpenPlace={onOpenPlace} onClose={onClose} />}
      {children}
    </section>
  )
}

type HeadingRef = RefObject<HTMLHeadingElement | null>

function Heading({ title, headingRef, onClose }: { title: string; headingRef: HeadingRef; onClose: () => void }) {
  return (
    <header className="place-sheet-heading">
      <div><span className="place-sheet-eyebrow">Filter</span><h2 ref={headingRef} tabIndex={-1}>{title}</h2></div>
      <button type="button" className="place-sheet-close" aria-label="Close the filter" onClick={onClose}><Icon name="close" size={22} /></button>
    </header>
  )
}

function Picker({ building, facilities, choice, headingRef, onApply, onClose }: {
  building: BuildingData; facilities: Facility[]; choice: FilterChoice; headingRef: HeadingRef
  onApply: (choice: FilterChoice) => void; onClose: () => void
}) {
  const [draft, setDraft] = useState(choice)
  const total = useMemo(() => filterPlaces(building, facilities, draft).length, [building, facilities, draft])
  const perType = useMemo(() => Object.fromEntries(FILTER_TYPES.map((t) =>
    [t, filterPlaces(building, facilities, { types: [t], onlyWorking: draft.onlyWorking }).length])) as Record<FacilityType, number>,
  [building, facilities, draft.onlyWorking])
  const toggle = (type: FacilityType) => setDraft({
    ...draft, types: draft.types.includes(type) ? draft.types.filter((t) => t !== type) : FILTER_TYPES.filter((t) => t === type || draft.types.includes(t)),
  })

  return (
    <>
      <Heading title="Show on the map" headingRef={headingRef} onClose={onClose} />
      <div className="place-sheet-scroll">
        <fieldset className="filter-types">
          <legend>Places with any of these show. Each says which it has.</legend>
          {FILTER_TYPES.map((type) => (
            <label key={type} className="filter-type" data-type={type}>
              <input type="checkbox" checked={draft.types.includes(type)} onChange={() => toggle(type)} />
              <span className="filter-type-icon" aria-hidden="true"><Icon name={type} size={22} /></span>
              <span className="filter-type-text">
                <strong>{facilityTypeLabels[type]}</strong>
                <small>{perType[type]} {perType[type] === 1 ? 'place' : 'places'} in the building</small>
              </span>
            </label>
          ))}
        </fieldset>
        <label className="filter-switch">
          <span className="filter-type-text">
            <strong>Only ones marked Working</strong>
            <small>Hides Not working, Unknown and Not there</small>
          </span>
          <input type="checkbox" role="switch" checked={draft.onlyWorking}
            onChange={() => setDraft({ ...draft, onlyWorking: !draft.onlyWorking })} />
        </label>
      </div>
      <footer className="filter-actions">
        <button type="button" className="filter-secondary" onClick={() => {
          const none = { types: [], onlyWorking: false }
          setDraft(none)
          onApply(none)
        }}>Clear</button>
        <button type="button" className="filter-primary" disabled={draft.types.length === 0} onClick={() => onApply(draft)}>
          {draft.types.length === 0 ? 'Pick a type' : `Show ${total} ${total === 1 ? 'place' : 'places'}`}
        </button>
      </footer>
    </>
  )
}

function Results({ building, choice, results, headingRef, onChange, onEdit, onOpenPlace, onClose }: {
  building: BuildingData; choice: FilterChoice; results: PlaceResult[]; headingRef: HeadingRef
  onChange: (choice: FilterChoice) => void; onEdit: () => void; onOpenPlace: (place: PlaceResult) => void; onClose: () => void
}) {
  const floorName = new Map(building.floors.map((f) => [f.id, f.name]))
  const floors = new Set(results.map((r) => r.floorId)).size
  const chosen = choice.types.map((t) => facilityTypeLabels[t]).join(' or ')
  const title = results.length === 0 ? 'No matches here'
    : `${results.length} ${results.length === 1 ? 'place' : 'places'} on ${floors} ${floors === 1 ? 'floor' : 'floors'}`

  return (
    <>
      <Heading title={title} headingRef={headingRef} onClose={onClose} />
      <div className="filter-chips" role="group" aria-label="Chosen types">
        {choice.types.map((type) => (
          <button key={type} type="button" className="filter-chip" aria-label={`Remove ${facilityTypeLabels[type]}`}
            onClick={() => onChange({ ...choice, types: choice.types.filter((t) => t !== type) })}>
            <Icon name={type} size={16} />{facilityTypeLabels[type]}<Icon name="close" size={14} />
          </button>
        ))}
        {choice.onlyWorking && <span className="filter-chip is-static">Working only</span>}
        <button type="button" className="filter-chip is-edit" onClick={onEdit}><Icon name="filter" size={16} />Edit</button>
      </div>
      <div className="place-sheet-scroll" role="region" aria-label="Places that matched" tabIndex={0}>
        {results.length === 0 ? (
          <p className="filter-empty">No places with {chosen} in {building.building.name}{choice.onlyWorking ? ' are marked Working' : ''}. Try other types{choice.onlyWorking ? ', or show all states' : ''}.</p>
        ) : (
          <ul className="filter-results">
            {results.map((place) => (
              <li key={place.key}>
                <button type="button" className="filter-result" onClick={() => onOpenPlace(place)}>
                  <span className="filter-result-title">
                    <strong>{place.name}</strong>
                    {place.hasAll && choice.types.length > 1 && <span className="filter-all">Has all</span>}
                  </span>
                  <small>Floor {floorName.get(place.floorId)}{place.code ? ` · ${place.code}` : ''}</small>
                  <span className="filter-tags">
                    {place.matches.map((m) => (
                      <span key={m.type} className={`filter-tag${m.state ? ` is-${m.state}` : ''}`}>
                        <Icon name={m.type} size={14} />{facilityTypeLabels[m.type]}
                        {m.state && <><Icon name={stateIcons[m.state]} size={13} /><span className="filter-tag-state">{stateWords[m.state]}</span></>}
                        {m.demo && <span className="filter-tag-demo">(demo)</span>}
                      </span>
                    ))}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  )
}
