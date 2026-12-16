import { useEffect, useRef, useState, type ReactNode } from 'react'
import { roomTypeLabel } from '../../shared/roomPresentation'
import { Icon } from '../../shared/brand'
import { facilityTypeLabels } from '../../shared/placeLabels'
import type { Building } from '../../shared/types'
import { PlaceCardContent } from './PlaceCardContent'
import type { PlaceDetails } from './placeDetails'
import type { SaveReport } from './updateChoices'
import { FacilityCollection, type FacilityCollectionData } from './FacilityCollection'
import { StateUpdate } from './StateUpdate'
import { ConfirmReport, SayThanks } from './ReportFeedback'
import { SaveToggle } from '../saved/SaveToggle'
import { useReportFeedback, type ReportFeedbackActions } from './useReportFeedback'
import { reportCounts } from './reportStanding'
import './place-details.css'
import '../route/route.css'

type Props = {
  details: PlaceDetails
  building: Building
  onClose: () => void
  /** Saves a report on a facility for everyone, made from the version shown; left out where the facility cannot be saved. */
  onUpdateState?: SaveReport
  /** Confirming, thanking and counting the facility's shown report (#296, #297); left out where it cannot be saved. */
  reportFeedback?: ReportFeedbackActions
  onAddHere?: () => void
  /** Correcting a facility record; left out where the facility cannot be saved. */
  onEdit?: () => void
  /** A walk to the place on its floor. */
  onDirections?: () => void
  facilityCollection?: FacilityCollectionData
  onSelectFacility?: (id: string) => void
  highlightedFacilityIds?: string[]
  onHighlightFacilities?: (ids: string[]) => void
  backLabel?: string
  onBack?: () => void
  children?: ReactNode
}

export function PlaceDetailsSheet({ details, building, onClose, onUpdateState, reportFeedback, onAddHere, onEdit, onDirections, facilityCollection,
  onSelectFacility, onHighlightFacilities, highlightedFacilityIds = [], onBack, backLabel = 'Back to facilities', children }: Props) {
  const [expanded, setExpanded] = useState(false)
  const [screen, setScreen] = useState<'details' | 'report'>('details')
  const [saved, setSaved] = useState(false)
  const reportButton = useRef<HTMLButtonElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (document.activeElement !== headingRef.current) {
      previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    }
    headingRef.current?.focus()
  }, [])

  const { item } = details
  const feedback = useReportFeedback(details.kind === 'facility' ? details.item : null, reportFeedback)
  const typeLabel = details.kind === 'facility' ? facilityTypeLabels[details.item.type] : roomTypeLabel(details.item)
  const repeatsTitle = typeLabel.trim().toLowerCase() === item.name.trim().toLowerCase()

  const returnToDetails = () => {
    setScreen('details')
    requestAnimationFrame(() => reportButton.current?.focus())
  }

  if (details.kind === 'facility' && screen === 'report' && onUpdateState) return (
    <StateUpdate facility={details.item} onSave={onUpdateState} onCancel={returnToDetails}
      onSaved={() => { setSaved(true); returnToDetails() }}>{children}</StateUpdate>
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
        {onBack && <button className="place-heading-back" type="button" aria-label={backLabel} title={backLabel} onClick={onBack}><Icon name="back" size={20} /></button>}
        <div><span className={`place-sheet-eyebrow${repeatsTitle ? ' repeats-title' : ''}`}>{typeLabel}</span><h2 ref={headingRef} tabIndex={-1}>
          {item.name}{details.kind === 'facility' && details.item.quantity > 1 && <span className="place-quantity"> ×{details.item.quantity}</span>}
        </h2></div>
        <div className="place-sheet-heading-actions">
          <SaveToggle place={{ kind: details.kind, id: item.id, buildingCode: building.code, name: item.name }} />
          <button type="button" className="place-sheet-close" aria-label="Close details" onClick={close}><Icon name="close" size={22} /></button>
        </div>
      </header>
      <div className="place-sheet-scroll" role="region" aria-label="Place information" tabIndex={details.kind === 'room' ? 0 : undefined}>
        <PlaceCardContent details={details} building={building} typeLabel={typeLabel} expanded={expanded} />
        {expanded && details.kind === 'facility' && <section className="facility-report-details" aria-label="Report details">
          {feedback.reportVersion !== null && <>
            <p className="facility-report-counts">{reportCounts(details.item.state)}</p>
            <p className="facility-report-note">For this update only. Thanks does not confirm it.</p>
          </>}
          {onEdit && <button type="button" className="facility-fix-details" onClick={onEdit}><Icon name="present" size={17} />Fix wrong details</button>}
        </section>}
        {details.kind === 'room' && onSelectFacility && facilityCollection && <FacilityCollection
          facilities={facilityCollection.facilities.filter((facility) => facility.roomId === details.item.id)}
          rooms={[details.item]} status={facilityCollection.status} onRetry={facilityCollection.retry}
          onSelect={onSelectFacility} onHighlight={onHighlightFacilities} highlightedIds={highlightedFacilityIds} />}
      </div>
      {details.kind === 'facility' ? <footer className="facility-actions">
        <p className="facility-saved" role="status">{saved && 'Thanks! Your update helps the next person.'}</p>
        <ConfirmReport facility={details.item} feedback={feedback} />
        {onUpdateState && <button ref={reportButton} type="button" className="facility-report-button"
          onClick={() => { setSaved(false); setScreen('report') }}><Icon name="contribute" size={21} />Is it working? Tell others</button>}
        <div className="facility-secondary-actions">
          <SayThanks feedback={feedback} />
          {onDirections && <button type="button" onClick={onDirections}><Icon name="route" size={17} />Directions</button>}
          {(feedback.reportVersion !== null || onEdit) && <button type="button" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>
            {expanded ? 'Less' : 'Details'}
          </button>}
        </div>
      </footer> : <footer className="place-sheet-actions">
        {onDirections && <button type="button" className="place-add-here place-route-entry" onClick={onDirections}><Icon name="route" size={17} />Directions</button>}
        {onAddHere && <button type="button" className="place-add-here" onClick={onAddHere}><Icon name="add" size={17} />Add a facility here</button>}
        <button type="button" aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>
          {expanded ? 'Collapse' : 'More details'}
        </button>
      </footer>}
      {children}
    </section>
  )
}
