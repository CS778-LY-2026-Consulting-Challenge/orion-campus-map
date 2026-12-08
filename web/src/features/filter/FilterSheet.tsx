// The filter in the 3D view (#160), after the #94 design: pick room kinds from
// the map data and facility types students report, then see the places that
// matched and what each has.
// It sits where the place card sits (the place-sheet layout from #210).
import { useEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Icon, type IconName } from '../../shared/brand'
import { facilityTypeLabels, roomKindLabels } from '../../shared/placeLabels'
import type { BuildingData, Facility } from '../../shared/types'
import { NO_FILTER, chosenCount, filterPlaces, type FilterChoice, type PlaceResult, type ShownState } from './filter'
import { ALL_FILTER_OPTIONS, FILTER_OPTION_GROUPS } from './filterOptions'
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
  // With nothing chosen there are no results to show, so the sheet asks for a choice.
  const picking = editing || chosenCount(choice) === 0
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => { headingRef.current?.focus() }, [picking])

  return (
    <section className="place-sheet filter-sheet" aria-label="Filter places"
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
  const perOption = useMemo(() => new Map(ALL_FILTER_OPTIONS.map((option) =>
    [option.key, filterPlaces(building, facilities, option.toggle({ ...NO_FILTER, onlyWorking: draft.onlyWorking })).length])),
  [building, facilities, draft.onlyWorking])
  const none = chosenCount(draft) === 0

  return (
    <>
      <Heading title="Show on the map" headingRef={headingRef} onClose={onClose} />
      <div className="place-sheet-scroll">
        <p className="filter-intro">Places with any of these show. Each says which it has.</p>
        {FILTER_OPTION_GROUPS.map((group) => (
          <fieldset key={group.key} className="filter-types">
            <legend>{group.title}</legend>
            {group.options.map((option) => (
              <label key={option.key} className="filter-type" data-type={option.key}>
                <input type="checkbox" checked={option.chosen(draft)} onChange={() => setDraft(option.toggle(draft))} />
                <span className="filter-type-icon" aria-hidden="true"><Icon name={option.key} size={22} /></span>
                <span className="filter-type-text">
                  <strong>{option.label}</strong>
                  <small>{perOption.get(option.key)} {perOption.get(option.key) === 1 ? 'place' : 'places'} in the building</small>
                </span>
              </label>
            ))}
          </fieldset>
        ))}
        <label className="filter-switch">
          <span className="filter-type-text">
            <strong>Only facilities marked Working</strong>
            <small>Hides Not working, Unknown and Not there. Rooms always show.</small>
          </span>
          <input type="checkbox" role="switch" checked={draft.onlyWorking}
            onChange={() => setDraft({ ...draft, onlyWorking: !draft.onlyWorking })} />
        </label>
      </div>
      <footer className="filter-actions">
        <button type="button" className="filter-secondary" onClick={() => {
          setDraft(NO_FILTER)
          onApply(NO_FILTER)
        }}>Clear</button>
        <button type="button" className="filter-primary" disabled={none} onClick={() => onApply(draft)}>
          {none ? 'Pick a room or facility' : `Show ${total} ${total === 1 ? 'place' : 'places'}`}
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
  const chosenOptions = ALL_FILTER_OPTIONS.filter((option) => option.chosen(choice))
  const chosen = chosenOptions.map((option) => option.label).join(' or ')
  const title = results.length === 0 ? 'No matches here'
    : `${results.length} ${results.length === 1 ? 'place' : 'places'} on ${floors} ${floors === 1 ? 'floor' : 'floors'}`

  return (
    <>
      <Heading title={title} headingRef={headingRef} onClose={onClose} />
      <div className="filter-chips" role="group" aria-label="Chosen rooms and facilities">
        {chosenOptions.map((option) => (
          <button key={option.key} type="button" className="filter-chip" aria-label={`Remove ${option.label}`}
            onClick={() => onChange(option.toggle(choice))}>
            <Icon name={option.key} size={16} />{option.label}<Icon name="close" size={14} />
          </button>
        ))}
        {choice.onlyWorking && <span className="filter-chip is-static">Working only</span>}
        <button type="button" className="filter-chip is-edit" onClick={onEdit}><Icon name="filter" size={16} />Edit</button>
      </div>
      <div className="place-sheet-scroll" role="region" aria-label="Places that matched" tabIndex={0}>
        {results.length === 0 ? (
          <p className="filter-empty">No places with {chosen} in {building.building.name}{choice.onlyWorking ? ' are marked Working' : ''}. Try other choices{choice.onlyWorking ? ', or show all states' : ''}.</p>
        ) : (
          <ul className="filter-results">
            {results.map((place) => (
              <li key={place.key}>
                <button type="button" className="filter-result" onClick={() => onOpenPlace(place)}>
                  <span className="filter-result-title">
                    <strong>{place.name}</strong>
                    {place.hasAll && chosenCount(choice) > 1 && <span className="filter-all">Has all</span>}
                  </span>
                  <small>Floor {floorName.get(place.floorId)}{place.code ? ` · ${place.code}` : ''}</small>
                  <span className="filter-tags">
                    {place.roomKind && (
                      <span className="filter-tag is-room">
                        <Icon name={place.roomKind} size={14} />{roomKindLabels[place.roomKind]}
                      </span>
                    )}
                    {place.facilities.map((m) => (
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
