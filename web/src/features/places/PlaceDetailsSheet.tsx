import { useEffect, useRef, useState, type ReactNode } from 'react'
import { roomWayfinding } from '../../shared/roomPresentation'
import { Icon } from '../../shared/brand'
import { facilityTypeLabels, roomKindLabels } from '../../shared/placeLabels'
import type { Building } from '../../shared/types'
import { PlaceCardContent } from './PlaceCardContent'
import type { PlaceDetails } from './placeDetails'
import type { SaveReport } from './updateChoices'
import { FacilityCollection, type FacilityCollectionData } from './FacilityCollection'
import { StateUpdate } from './StateUpdate'
import { FacilityCorrections } from './FacilityCorrections'
import './place-details.css'

type Props = {
  details: PlaceDetails
  building: Building
  onClose: () => void
  /** Saves a report on a facility for everyone, made from the version shown; left out where the facility cannot be saved. */
  onUpdateState?: SaveReport
  onAddHere?: () => void
  /** Moving or removing a facility (#261); left out where the facility cannot be saved. */
  onMove?: () => void
  onRemove?: (version: number, requestId: string) => Promise<void>
  facilityCollection?: FacilityCollectionData
  onSelectFacility?: (id: string) => void
  highlightedFacilityIds?: string[]
  onHighlightFacilities?: (ids: string[]) => void
  onBack?: () => void
  children?: ReactNode
}

export function PlaceDetailsSheet({ details, building, onClose, onUpdateState, onAddHere, onMove, onRemove, facilityCollection,
  onSelectFacility, onHighlightFacilities, highlightedFacilityIds = [], onBack, children }: Props) {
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
  const typeLabel = details.kind === 'facility' ? facilityTypeLabels[details.item.type] : (roomWayfinding(details.item)?.label ?? roomKindLabels[details.item.kind])

  const close = () => {
    previousFocus.current?.focus()
    onClose()
  }

  return (
    <section className={`place-sheet place-detail-sheet${expanded ? ' is-expanded' : ''}`} aria-label={`${item.name} details`}
      onKeyDown={(event) => {
        // The 3D map listens on the window. Keep its shortcuts out of the card.
        event.stopPropagation()
        if (event.key === 'Escape') {
          event.preventDefault()
          close()
        }
      }}>
      {onBack && <button className="place-return" type="button" onClick={onBack}><Icon name="back" size={16} />Back to facilities</button>}
      <header className="place-sheet-heading">
        <div><span className="place-sheet-eyebrow">{typeLabel}</span><h2 ref={headingRef} tabIndex={-1}>
          {item.name}{details.kind === 'facility' && details.item.quantity > 1 && <span className="place-quantity"> ×{details.item.quantity}</span>}
        </h2></div>
        <button type="button" className="place-sheet-close" aria-label="Close details" onClick={close}><Icon name="close" size={22} /></button>
      </header>
      <div className="place-sheet-scroll" role="region" aria-label="Place information" tabIndex={0}>
        <PlaceCardContent details={details} building={building} typeLabel={typeLabel} expanded={expanded} />
        {details.kind === 'room' && onSelectFacility && facilityCollection && <FacilityCollection
          facilities={facilityCollection.facilities.filter((facility) => facility.roomId === details.item.id)}
          rooms={[details.item]} status={facilityCollection.status} onRetry={facilityCollection.retry}
          onSelect={onSelectFacility} onHighlight={onHighlightFacilities} highlightedIds={highlightedFacilityIds} />}
        {details.kind === 'facility' && onUpdateState && <StateUpdate facility={details.item} onSave={onUpdateState} />}
        {details.kind === 'facility' && onMove && onRemove && <FacilityCorrections facility={details.item} onMove={onMove} onRemove={onRemove} />}
      </div>
      <footer className="place-sheet-actions">
        {onAddHere && <button type="button" className="place-add-here" onClick={onAddHere}><Icon name="add" size={17} />{details.kind === 'room' ? 'Add a facility here' : 'Add another facility nearby'}</button>}
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>
          {expanded ? 'Collapse' : 'More details'}
        </button>
      </footer>
      {children}
    </section>
  )
}
