// A walk inside a building, on one floor, to or from a room or facility. The
// other end is an entrance, the nearest lift or stairs, or any room or spot
// tapped on the floor, and the two ends can be swapped. Then the walk's
// length and steps. A rough layout until the route screens are designed (#140).
import { useEffect, useRef, type ReactNode } from 'react'
import { describeIndoorStep, type IndoorEnd, type NoIndoorRoute } from '../../map/indoorRoute'
import { distance } from '../../map/paths'
import { Icon } from '../../shared/brand'
import type { IndoorRouteView } from './useIndoorRoute'
import '../places/place-details.css'
import './route.css'

type Props = {
  /** The room or facility selected. */
  name: string
  floorName: string
  route: IndoorRouteView
  /** The walk starts at the selected place instead of ending there. */
  reverse: boolean
  picking: boolean
  onOther: (other: IndoorEnd) => void
  onPick: () => void
  onSwap: () => void
  onClose: () => void
  children?: ReactNode
}

const NO_ROUTE: Record<NoIndoorRoute['reason'], string> = {
  'no-paths': 'The map has no paths into that room.',
  'too-far': 'That spot is too far from the paths on this floor. Tap nearer a corridor.',
  'not-connected': 'No path on this floor joins the two. One of them may be reached from another floor.',
}

export function IndoorRouteSheet({ name, floorName, route, reverse, picking, onOther, onPick, onSwap, onClose, children }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => { headingRef.current?.focus({ preventScroll: true }) }, [])
  const ready = route.status === 'ready' ? route : null
  const result = ready?.result ?? null
  const other = ready?.other ?? null
  const tapped = other && 'floorId' in other ? other : null

  return (
    <section className="place-sheet indoor-route-sheet" aria-label={`Route ${reverse ? 'from' : 'to'} ${name}`}
      onKeyDown={(event) => {
        // The 3D map listens on the window. Keep its shortcuts out of the sheet.
        event.stopPropagation()
        if (event.key === 'Escape') {
          event.preventDefault()
          onClose()
        }
      }}>
      <header className="place-sheet-heading">
        <div><span className="place-sheet-eyebrow">Route on floor {floorName}</span><h2 ref={headingRef} tabIndex={-1}>{reverse ? 'From' : 'To'} {name}</h2></div>
        <button type="button" className="place-sheet-close" aria-label="Close route" onClick={onClose}><Icon name="close" size={22} /></button>
      </header>
      <div className="place-sheet-scroll" role="region" aria-label="Route">
        {route.status === 'loading' && <p className="route-hint" role="status">Loading the building’s paths…</p>}
        {route.status === 'failed' && (
          <div className="route-failed" role="alert">
            <p>The building’s paths could not be loaded. Check your connection.</p>
            <button type="button" onClick={route.retry}>Try again</button>
          </div>
        )}
        {ready && (<>
          <button type="button" className="indoor-route-swap" onClick={onSwap}>
            <Icon name="rotate" size={16} />{reverse ? `Walk to ${name} instead` : `Walk from ${name} instead`}
          </button>
          <p className="indoor-route-label" id="indoor-route-other">{reverse ? 'Go to' : 'Start from'}</p>
          <div className="indoor-route-starts" role="group" aria-labelledby="indoor-route-other">
            {/* Only the places a walk on this floor joins to the selected one. */}
            {ready.choices.filter((choice) => choice.found).map((choice) => (
              <button key={choice.place} type="button"
                aria-pressed={!picking && other !== null && 'place' in other && other.place === choice.place}
                onClick={() => onOther({ place: choice.place })}>
                {choice.label}
              </button>
            ))}
            <button type="button" aria-pressed={picking} onClick={onPick}>
              <Icon name="locate" size={16} />{tapped ? (tapped.room ? tapped.name : 'Your spot') : 'Tap a room or spot'}
            </button>
          </div>
          <div className="route-body" role="status" aria-atomic="true">
            {picking && other === null ? <p className="route-hint">Tap a room, or a spot, on the floor.</p>
              : result === null ? <p className="route-none">No entrance, lift or stairs on this floor joins {name}. Tap a room or spot on the floor instead.</p>
              : result.found ? <p className="route-summary"><strong>{distance(result.metres)}</strong> on this floor</p>
              : <p className="route-none">{NO_ROUTE[result.reason]}</p>}
          </div>
          {result?.found && (
            <ol className="route-steps">
              {result.steps.map((step, i) => <li key={i}>{describeIndoorStep(step)}</li>)}
            </ol>
          )}
          {picking && other !== null && <p className="route-again">Tap the floor again to choose another room or spot.</p>}
        </>)}
      </div>
      {children}
    </section>
  )
}
