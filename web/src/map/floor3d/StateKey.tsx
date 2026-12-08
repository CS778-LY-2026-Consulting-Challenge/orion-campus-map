// The state key (#157, design in #94): a strip under the floor title that
// counts the facilities on this floor in each state, in words. It opens to
// explain every state, with the same badge as the markers on the floor.
import { Icon } from '../../shared/brand'
import { MARKER_STATES, markerStateIcons, markerStateLabels, markerStateMeanings, type MarkerState } from './facilityState'

/** A state's badge: its own colour and its own glyph, as on the floor's markers. */
export function StateBadge({ state, className = '' }: { state: MarkerState; className?: string }) {
  return <span className={`b3d-badge is-${state} ${className}`} aria-hidden="true"><Icon name={markerStateIcons[state]} size={11} /></span>
}

type Props = {
  counts: { state: MarkerState; count: number }[]
  /** Whether the explanations are shown. The view closes them when a place card opens (#195). */
  open: boolean
  onToggle: (open: boolean) => void
}

export function StateKey({ counts, open, onToggle }: Props) {
  return (
    <details className="b3d-key" open={open} onToggle={(event) => onToggle(event.currentTarget.open)}>
      <summary>
        <span className="b3d-key-counts">
          {counts.length === 0 ? <span className="b3d-key-count is-none">No facilities on this floor</span> : counts.map(({ state, count }) => (
            <span key={state} className="b3d-key-count">
              <StateBadge state={state} />{count} {markerStateLabels[state].toLowerCase()}
            </span>
          ))}
        </span>
        <span className="b3d-key-open">Key</span>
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
