// A walk inside a building, on the floor in view. Each end is chosen freely:
// a room or spot tapped on the floor, a room found by code or name, or one of
// the floor's entrances, lifts and stairs, and the ends can be swapped. No
// position is known indoors, so nothing is located. Then the walk's length and
// steps. A rough layout until the route screens are designed (#140).
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { describeIndoorStep, type NoIndoorRoute } from '../../map/indoorRoute'
import { distance } from '../../map/paths'
import { Icon } from '../../shared/brand'
import type { Room } from '../../shared/types'
import type { IndoorChoice, IndoorEndChoice, IndoorRouteView } from './useIndoorRoute'
import '../places/place-details.css'
import './route.css'

type Props = {
  choice: IndoorChoice
  floorName: string
  route: IndoorRouteView
  /** The rooms on the floor, to find by code or name. */
  rooms: Room[]
  onPicking: (end: 'from' | 'to') => void
  onChoose: (end: IndoorEndChoice) => void
  onSwap: () => void
  onClose: () => void
  children?: ReactNode
}

const NO_ROUTE: Record<NoIndoorRoute['reason'], string> = {
  'no-paths': 'The map has no paths to that room or facility.',
  'too-far': 'That spot is too far from the paths on this floor. Tap nearer a corridor.',
  'not-connected': 'No path on this floor joins the two. One of them may be reached from another floor.',
  'already-there': 'The start and the destination are the same place.',
}

/** A room as the search lists it: code, then name. */
const listed = (room: Room) => (room.code && room.code !== room.name ? `${room.code} · ${room.name}` : room.name)

export function IndoorRouteSheet({ choice, floorName, route, rooms, onPicking, onChoose, onSwap, onClose, children }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => { headingRef.current?.focus({ preventScroll: true }) }, [])
  const listId = useId()
  const [search, setSearch] = useState('')
  const ready = route.status === 'ready' ? route : null
  const result = ready?.result ?? null
  const ends = [['from', 'Start', choice.from], ['to', 'Destination', choice.to]] as const
  const picking = choice.picking === 'from' ? 'start' : 'destination'
  const current = choice[choice.picking]
  const choose = (room: Room) => {
    onChoose({ kind: 'room', floorId: room.floorId, shape: room.shape, point: room.point, name: room.name, label: room.name })
    setSearch('')
  }

  return (
    <section className="place-sheet indoor-route-sheet" aria-label={`Directions on floor ${floorName}`}
      onKeyDown={(event) => {
        // The 3D map listens on the window. Keep its shortcuts out of the sheet.
        event.stopPropagation()
        if (event.key === 'Escape') {
          event.preventDefault()
          onClose()
        }
      }}>
      <header className="place-sheet-heading">
        <div><span className="place-sheet-eyebrow">Floor {floorName}</span><h2 ref={headingRef} tabIndex={-1}>Directions</h2></div>
        <button type="button" className="place-sheet-close" aria-label="Close directions" onClick={onClose}><Icon name="close" size={22} /></button>
      </header>
      <div className="place-sheet-scroll" role="region" aria-label="Route">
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
          <p className="route-hint"><span>Choose the {picking}: tap a room or a spot on the floor, or pick one below.</span></p>
          <div className="route-choose-row">
            <input type="search" list={listId} value={search} placeholder="Room code or name" aria-label={`Search for a room as the ${picking}`}
              // A room is chosen from the list, or by its whole code and Enter: a code typed so far
              // can be the start of a longer one (G01, then G010).
              onChange={(event) => {
                const value = event.target.value
                const room = rooms.find((r) => r.shape && listed(r) === value)
                if (room) choose(room)
                else setSearch(value)
              }}
              onKeyDown={(event) => {
                if (event.key !== 'Enter') return
                const typed = search.trim().toLowerCase()
                const room = rooms.find((r) => r.shape && (r.code?.toLowerCase() === typed || r.name.toLowerCase() === typed))
                if (room) {
                  event.preventDefault()
                  choose(room)
                }
              }} />
            <datalist id={listId}>{rooms.filter((r) => r.shape).map((r) => <option key={r.id} value={listed(r)} />)}</datalist>
          </div>
          {ready && ready.places.length > 0 && (
            <div className="indoor-route-starts" role="group" aria-label={`Places on this floor, as the ${picking}`}>
              {ready.places.map((place) => (
                <button key={'place' in place ? place.place : place.label} type="button"
                  aria-pressed={current !== null && 'place' in current && 'place' in place && current.place === place.place}
                  onClick={() => onChoose(place)}>
                  {place.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {route.status === 'loading' && <p className="route-hint" role="status">Loading the building’s paths…</p>}
        {route.status === 'failed' && (
          <div className="route-failed" role="alert">
            <p>The building’s paths could not be loaded. Check your connection.</p>
            <button type="button" onClick={route.retry}>Try again</button>
          </div>
        )}
        <div className="route-body" role="status" aria-atomic="true">
          {result === null ? null
            : result.found ? <p className="route-summary"><strong>{distance(result.metres)}</strong> on this floor</p>
            : <p className="route-none">{NO_ROUTE[result.reason]}</p>}
        </div>
        {result?.found && (
          <ol className="route-steps">
            {result.steps.map((step, i) => <li key={i}>{describeIndoorStep(step)}</li>)}
          </ol>
        )}
      </div>
      {children}
    </section>
  )
}
