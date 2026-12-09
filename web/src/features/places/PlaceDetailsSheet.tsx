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
import { RemoveFacilitySheet } from './RemoveFacilitySheet'
import './place-details.css'

type Props = {
  details: PlaceDetails
  building: Building
  onClose: () => void
  /** Saves a report on a facility for everyone, made from the version shown; left out where the facility cannot be saved. */
  onUpdateState?: SaveReport
  onAddHere?: () => void
  /** Moving or removing a facility (#261); left out where the facility cannot be saved. */
  onEdit?: () => void
  onRemove?: (version: number, requestId: string) => Promise<void>
  facilityCollection?: FacilityCollectionData
  onSelectFacility?: (id: string) => void
  highlightedFacilityIds?: string[]
  onHighlightFacilities?: (ids: string[]) => void
  backLabel?: string
  onBack?: () => void
  children?: ReactNode
}

export function PlaceDetailsSheet({ details, building, onClose, onUpdateState, onAddHere, onEdit, onRemove, facilityCollection,
  onSelectFacility, onHighlightFacilities, highlightedFacilityIds = [], onBack, backLabel = 'Back to facilities', children }: Props) {
  const [expanded, setExpanded] = useState(false)
  const [screen, setScreen] = useState<'details' | 'report' | 'remove'>('details')
  const [saved, setSaved] = useState(false)
  const reportButton = useRef<HTMLButtonElement>(null)
  const deleteButton = useRef<HTMLButtonElement>(null)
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

  const returnToDetails = () => {
    setScreen('details')
    requestAnimationFrame(() => (screen === 'remove' ? deleteButton : reportButton).current?.focus())
  }

  if (details.kind === 'facility' && screen === 'report' && onUpdateState) return (
    <StateUpdate facility={details.item} onSave={onUpdateState} onCancel={returnToDetails}
      onSaved={() => { setSaved(true); returnToDetails() }}>{children}</StateUpdate>
  )
  if (details.kind === 'facility' && screen === 'remove' && onRemove) return (
    <RemoveFacilitySheet facility={details.item} onRemove={onRemove} onCancel={returnToDetails}>{children}</RemoveFacilitySheet>
  )

  const close = () => {
    previousFocus.current?.focus()
    onClose()
  }

  return (
    <section className={`place-sheet place-detail-sheet${details.kind === 'facility' ? ' facility-detail-sheet' : ''}${expanded ? ' is-expanded' : ''}`} aria-label={`${item.name} details`}
      onKeyDown={(event) => {
        // The 3D map listens on the window. Keep its shortcuts out of the card.
        event.stopPropagation()
        if (event.key === 'Escape') {
          event.preventDefault()
          close()
        }
      }}>
      {onBack && <button className="place-return" type="button" onClick={onBack}><Icon name="back" size={16} />{backLabel}</button>}
      <header className="place-sheet-heading">
        <div><span className="place-sheet-eyebrow">{typeLabel}</span><h2 ref={headingRef} tabIndex={-1}>
          {item.name}{details.kind === 'facility' && details.item.quantity > 1 && <span className="place-quantity"> ×{details.item.quantity}</span>}
        </h2></div>
        <button type="button" className="place-sheet-close" aria-label="Close details" onClick={close}><Icon name="close" size={22} /></button>
      </header>
      <div className="place-sheet-scroll" role="region" aria-label="Place information" tabIndex={details.kind === 'room' ? 0 : undefined}>
        <PlaceCardContent details={details} building={building} typeLabel={typeLabel} expanded={expanded} />
        {details.kind === 'room' && onSelectFacility && facilityCollection && <FacilityCollection
          facilities={facilityCollection.facilities.filter((facility) => facility.roomId === details.item.id)}
          rooms={[details.item]} status={facilityCollection.status} onRetry={facilityCollection.retry}
          onSelect={onSelectFacility} onHighlight={onHighlightFacilities} highlightedIds={highlightedFacilityIds} />}
      </div>
      {details.kind === 'facility' ? <footer className="facility-actions">
        <p className="facility-saved" role="status">{saved && 'Thanks! Your update helps the next person.'}</p>
        {onUpdateState && <button ref={reportButton} type="button" className="facility-report-button"
          onClick={() => { setSaved(false); setScreen('report') }}><Icon name="contribute" size={21} />Update &amp; help others</button>}
        {(onEdit || onRemove) && <div className="facility-secondary-actions">
          {onEdit && <button type="button" onClick={onEdit}><Icon name="present" size={17} />Edit information</button>}
          {onRemove && <button ref={deleteButton} type="button" className="facility-delete-link" onClick={() => setScreen('remove')}>Delete record</button>}
        </div>}
      </footer> : <footer className="place-sheet-actions">
        {onAddHere && <button type="button" className="place-add-here" onClick={onAddHere}><Icon name="add" size={17} />Add a facility here</button>}
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>
          {expanded ? 'Collapse' : 'More details'}
        </button>
      </footer>}
      {children}
    </section>
  )
}
