import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from '../../shared/brand'
import { facilityTypeLabels, roomKindLabels } from '../../shared/placeLabels'
import type { Building, StateChange } from '../../shared/types'
import { PlaceCardContent } from './PlaceCardContent'
import type { PlaceDetails } from './placeDetails'
import { saveChoice, type UpdateStatus } from './updateChoices'
import { StateUpdate } from './StateUpdate'
import './place-details.css'

export function PlaceDetailsSheet({ details, building, onClose, onUpdateState, children }: {
  details: PlaceDetails
  building: Building
  onClose: () => void
  /** Saves a facility's new state for everyone; left out where the card cannot be updated, such as demo facilities. */
  onUpdateState?: (change: StateChange, requestId: string) => Promise<void>
  children?: ReactNode
}) {
  const [expanded, setExpanded] = useState(false)
  const [update, setUpdate] = useState<UpdateStatus>({ phase: 'idle' })
  const headingRef = useRef<HTMLHeadingElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (document.activeElement !== headingRef.current) {
      previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    }
    headingRef.current?.focus()
  }, [])

  const { item } = details
  const typeLabel = details.kind === 'facility' ? facilityTypeLabels[details.item.type] : roomKindLabels[details.item.kind]

  const close = () => {
    previousFocus.current?.focus()
    onClose()
  }

  return (
    <section className={`place-sheet${expanded ? ' is-expanded' : ''}`} aria-label={`${item.name} details`}
      onKeyDown={(event) => {
        // The 3D map listens on the window. Keep its shortcuts out of the card.
        event.stopPropagation()
        if (event.key === 'Escape') {
          event.preventDefault()
          close()
        }
      }}>
      <header className="place-sheet-heading">
        <div><span className="place-sheet-eyebrow">{typeLabel}</span><h2 ref={headingRef} tabIndex={-1}>{item.name}</h2></div>
        <button type="button" className="place-sheet-close" aria-label="Close details" onClick={close}><Icon name="close" size={22} /></button>
      </header>
      <div className="place-sheet-scroll" role="region" aria-label="Place information" tabIndex={0}>
        <PlaceCardContent details={details} building={building} typeLabel={typeLabel} expanded={expanded} />
        {details.kind === 'facility' && onUpdateState && (
          <StateUpdate status={update}
            onChoose={(choice) => void saveChoice(choice, onUpdateState, setUpdate)}
            onRetry={() => {
              if (update.phase === 'failed') void saveChoice(update.choice, onUpdateState, setUpdate, update.requestId)
            }} />
        )}
      </div>
      <footer className="place-sheet-actions">
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>
          {expanded ? 'Collapse' : 'More details'}
        </button>
      </footer>
      {children}
    </section>
  )
}
