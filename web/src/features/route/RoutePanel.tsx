// The walking route panel (#161, #162), opened from the map's Directions
// button or a building's card. Each end of the walk is chosen freely: a tap on
// the map (a point, or a building), a building found by name or code, or the
// student's position from the locate button. The ends can be swapped. Then the
// walk's length, time and steps. A rough layout until the route screens are
// designed (#140).
import { useEffect, useId, useRef, useState } from 'react'
import type { CampusBuilding } from '../../map/adapter'
import { distance } from '../../map/paths'
import { describeStep, type NoRoute } from '../../map/walking'
import { Icon } from '../../shared/brand'
import type { ChosenEnd, RouteChoice, WalkingRoute } from './useWalkingRoute'
import '../explore/building-panel.css'
import './route.css'

type Props = {
  choice: RouteChoice
  route: WalkingRoute
  buildings: CampusBuilding[]
  /** The building's name by code, for the steps. */
  nameOf: (code: string) => string
  /** Which end the next choice fills. */
  onPicking: (end: 'from' | 'to') => void
  /** Fills the end being chosen. */
  onChoose: (end: ChosenEnd) => void
  /** Asks for the student's position for the end being chosen. */
  onMyLocation: () => void
  onSwap: () => void
  onClose: () => void
  /** Opens a building in 3D on the floor the walk arrives at; left out where it has no 3D view. */
  onGoInside?: (code: string, floor: string) => void
}

const NO_ROUTE: Record<NoRoute['reason'], string> = {
  'too-far': 'One end is too far from the campus paths. Choose a place on or near the campus.',
  'not-connected': 'No walking route joins the two along the campus paths and streets. Try another place.',
  'already-there': 'The start and the destination are the same place.',
}

/** A building as the search lists it: code, then name. */
const listed = (b: CampusBuilding) => `${b.code} · ${b.name}`

export function RoutePanel({ choice, route, buildings, nameOf, onPicking, onChoose, onMyLocation, onSwap, onClose, onGoInside }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  // The sheet is fixed over the map: focusing its heading must not scroll the page under it.
  useEffect(() => { headingRef.current?.focus({ preventScroll: true }) }, [])
  const listId = useId()
  const [search, setSearch] = useState('')
  const result = route.status === 'ready' ? route.result : null
  const ends = [['from', 'Start', choice.from], ['to', 'Destination', choice.to]] as const
  const picking = choice.picking === 'from' ? 'start' : 'destination'

  return (
    <section className="app-building-panel route-panel" aria-label="Walking directions"
      onKeyDown={(event) => { if (event.key === 'Escape') onClose() }}>
      <span className="app-building-handle" aria-hidden="true" />
      <div className="app-building-heading">
        <div>
          <span className="app-building-eyebrow">Walking route</span>
          <h2 ref={headingRef} tabIndex={-1}>Directions</h2>
        </div>
        <button type="button" className="app-building-close" aria-label="Close directions" onClick={onClose}>
          <Icon name="close" size={22} />
        </button>
      </div>

      <div className="route-ends">
        <div className="route-end-list">
          {ends.map(([key, word, end]) => (
            <button key={key} type="button" className="route-end" aria-pressed={choice.picking === key} onClick={() => onPicking(key)}>
              <span className={`route-end-dot is-${key}`} aria-hidden="true" />
              <span><small>{word}</small>{end ? end.label : `Choose a ${word.toLowerCase()}`}</span>
            </button>
          ))}
        </div>
        <button type="button" className="route-swap" aria-label="Swap start and destination" onClick={onSwap}><Icon name="rotate" size={18} /></button>
      </div>

      <div className="route-choose">
        <p className="route-hint"><span>Choose the {picking}: tap the map, or a building on it.<small>With a keyboard, press Enter on the map to choose its middle.</small></span></p>
        <div className="route-choose-row">
          <input type="search" list={listId} value={search} placeholder="Building name or code" aria-label={`Search for a building as the ${picking}`}
            onChange={(event) => {
              const value = event.target.value
              const building = buildings.find((b) => listed(b) === value || b.code.toLowerCase() === value.trim().toLowerCase())
              if (building) {
                onChoose({ point: building.point, building: building.code, label: building.name })
                setSearch('')
              } else setSearch(value)
            }} />
          <datalist id={listId}>{buildings.map((b) => <option key={b.code} value={listed(b)} />)}</datalist>
          <button type="button" onClick={onMyLocation}><Icon name="locate" size={18} />My location</button>
        </div>
      </div>

      <div className="route-body" role="status" aria-atomic="true">
        {route.status === 'loading' ? <p className="route-hint">Loading the campus paths…</p>
          : route.status === 'failed' || result === null ? null
          : result.found ? <p className="route-summary"><strong>{result.minutes} min</strong> walk · {distance(result.metres)}</p>
          : <p className="route-none">{NO_ROUTE[result.reason]}</p>}
      </div>
      {route.status === 'failed' && (
        <div className="route-failed" role="alert">
          <p>The campus paths could not be loaded. Check your connection.</p>
          <button type="button" onClick={route.retry}>Try again</button>
        </div>
      )}
      {result?.found && (
        <ol className="route-steps">
          {result.steps.map((step, i) => <li key={i}>{describeStep(step, nameOf)}</li>)}
        </ol>
      )}
      {result?.found && onGoInside && (() => {
        // The last step says which floor the entrance is on.
        const arrive = result.steps[result.steps.length - 1]
        return arrive.kind === 'arrive' && (
          <button type="button" className="route-inside" onClick={() => onGoInside(arrive.code, arrive.floor)}>
            <Icon name="floors" size={18} />Go inside {nameOf(arrive.code)}, level {arrive.floor}
          </button>
        )
      })()}
    </section>
  )
}
