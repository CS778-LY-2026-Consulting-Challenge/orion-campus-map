import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../shared/brand'
import { facilityTypeLabels, roomKindLabels } from '../../shared/placeLabels'
import type { Building } from '../../shared/types'
import { PlaceCardContent } from './PlaceCardContent'
import type { PlaceDetails } from './placeDetails'
import './place-details.css'

export function PlaceDetailsSheet({ details, building, onClose }: {
  details: PlaceDetails
  building: Building
  onClose: () => void
}) {
  const [expanded, setExpanded] = useState(false)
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
      <span className="place-sheet-handle" aria-hidden="true" />
      <header className="place-sheet-heading">
        <button type="button" className="place-sheet-back" onClick={close}><Icon name="back" size={18} /> Back</button>
        <div><span className="place-sheet-eyebrow">{typeLabel}</span><h2 ref={headingRef} tabIndex={-1}>{item.name}</h2></div>
        <button type="button" className="place-sheet-close" aria-label="Close details" onClick={close}><Icon name="close" size={22} /></button>
      </header>
      <div className="place-sheet-scroll" role="region" aria-label="Place information" tabIndex={0}>
        <PlaceCardContent details={details} building={building} typeLabel={typeLabel} expanded={expanded} />
      </div>
      <footer className="place-sheet-actions">
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>
          {expanded ? 'Collapse' : 'More details'}
        </button>
      </footer>
    </section>
  )
}
