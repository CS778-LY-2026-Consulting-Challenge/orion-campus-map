import { Icon } from '../../shared/brand'
import { MARKER_STATES, markerStateIcons, markerStateLabels, markerStateMeanings, type MarkerState } from './facilityState'

/** A state's badge: its own colour and its own glyph, as on the floor's markers. */
export function StateBadge({ state, className = '' }: { state: MarkerState; className?: string }) {
  return <span className={`b3d-badge is-${state} ${className}`} aria-hidden="true"><Icon name={markerStateIcons[state]} size={11} /></span>
}

/** A collapsed legend in the floor card; facility totals stay in the list. */
export function StateKey() {
  return (
    <details className="b3d-key">
      <summary>
        <span>Map key</span>
        <Icon name="down" size={16} className="b3d-key-chevron" />
      </summary>
      <ul aria-label="What the facility states mean">
        {MARKER_STATES.map((state) => (
          <li key={state}>
            <StateBadge state={state} />
            <strong>{markerStateLabels[state]}</strong>
            <span>{markerStateMeanings[state]}</span>
          </li>
        ))}
      </ul>
    </details>
  )
}
