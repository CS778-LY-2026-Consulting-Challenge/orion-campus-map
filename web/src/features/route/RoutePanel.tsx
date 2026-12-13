// The walking route panel (#161, #162): it asks for a start on the map, then
// shows the walk's length, time and steps. A rough layout until the route
// screens are designed (#140).
import { useEffect, useRef } from 'react'
import type { CampusBuilding } from '../../map/adapter'
import { distance } from '../../map/paths'
import { describeStep, type NoRoute } from '../../map/walking'
import { Icon } from '../../shared/brand'
import type { WalkingRoute } from './useWalkingRoute'
import '../explore/building-panel.css'
import './route.css'

type Props = {
  to: CampusBuilding
  route: WalkingRoute
  /** The building's name by code, for the steps. */
  nameOf: (code: string) => string
  onClose: () => void
  /** Opens the building in 3D on the floor the walk arrives at; left out for a building with no 3D view. */
  onGoInside?: (floor: string) => void
}

const NO_ROUTE: Record<NoRoute['reason'], (name: string) => string> = {
  'no-doors': (name) => `${name}'s entrances are not on the campus paths, so there is no walking route to it yet.`,
  'too-far': () => 'That start is too far from the campus paths. Choose a start on or near the campus.',
  'not-connected': () => 'No walking route joins that start to the building along the campus paths. Try another start.',
  'already-there': (name) => `That start is inside ${name}.`,
}

export function RoutePanel({ to, route, nameOf, onClose, onGoInside }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  // The sheet is fixed over the map: focusing its heading must not scroll the page under it.
  useEffect(() => { headingRef.current?.focus({ preventScroll: true }) }, [to.code])
  const result = route.status === 'ready' ? route.result : null
  const askAgain = result && !(result.found === false && result.reason === 'no-doors')

  return (
    <section className="app-building-panel route-panel" aria-label={`Walking route to ${to.name}`}
      onKeyDown={(event) => { if (event.key === 'Escape') onClose() }}>
      <span className="app-building-handle" aria-hidden="true" />
      <div className="app-building-heading">
        <div>
          <span className="app-building-eyebrow">Walking route</span>
          <h2 ref={headingRef} tabIndex={-1}>To {to.name}</h2>
        </div>
        <button type="button" className="app-building-close" aria-label="Close walking route" onClick={onClose}>
          <Icon name="close" size={22} />
        </button>
      </div>
      <div className="route-body" role="status" aria-atomic="true">
        {route.status === 'loading' ? <p className="route-hint">Loading the campus paths…</p>
          : route.status === 'failed' ? null
          : result === null ? (
            <p className="route-hint"><Icon name="locate" size={20} />
              <span>Tap the map where you are starting from, or the building you are in.<small>With a keyboard, press Enter on the map to start from its middle.</small></span>
            </p>
          ) : result.found ? (
            <p className="route-summary"><strong>{result.minutes} min</strong> walk · {distance(result.metres)}</p>
          ) : <p className="route-none">{NO_ROUTE[result.reason](to.name)}</p>}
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
          <button type="button" className="route-inside" onClick={() => onGoInside(arrive.floor)}>
            <Icon name="floors" size={18} />Go inside {to.name}, level {arrive.floor}
          </button>
        )
      })()}
      {askAgain && <p className="route-again">Tap the map again to change the start.</p>}
    </section>
  )
}
