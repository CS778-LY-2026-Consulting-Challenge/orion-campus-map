import { roomWayfinding } from '../../shared/roomPresentation'
import { useNow } from './useNow'
import { Icon } from '../../shared/brand'
import type { Building } from '../../shared/types'
import type { PlaceDetails } from './placeDetails'
import { reportSummary, updatedLabel } from './updateChoices'
import { markerState, markerStateIcons } from '../../map/floor3d/facilityState'
import { facilityReviewReason } from './facilityReview'

export function PlaceCardContent({ details, building, typeLabel, expanded }: {
  details: PlaceDetails
  building: Building
  typeLabel: string
  expanded: boolean
}) {
  const now = useNow()
  const { item, floor } = details
  const room = details.kind === 'room' ? details.item : details.room
  const roomCode = room?.code ?? 'Open floor area'
  const wayfinding = details.kind === 'room' ? roomWayfinding(details.item) : null
  const report = details.kind === 'facility' ? reportSummary(details.item) : null
  const state = details.kind === 'facility' ? details.item.state : null
  const review = details.kind === 'facility' ? facilityReviewReason(details.item, now) : null
  const reportIcon = details.kind === 'facility' ? markerStateIcons[markerState(details.item.state, details.item.quantity)] : 'unknown'

  return (
    <>
      <p className="place-location"><Icon name="building" size={18} />
        <span className="place-location-text">
          <strong>{building.name}</strong>
          <span>Floor {floor.name} · {roomCode}</span>
        </span>
      </p>
      {wayfinding && <p className="place-room-type"><Icon name={wayfinding.icon} size={22} /><strong>{typeLabel}</strong><span>From the University map</span></p>}
      {report && <div className={`facility-latest-report facility-latest-report--${reportIcon}`}>
        <Icon name={reportIcon} size={23} />
        <div><span className="facility-report-label">Latest report</span>
          <strong>{report.headline}</strong>
          {report.rest && <span>{report.rest}</span>}
          {state?.updatedAt && <small><time dateTime={state.updatedAt}>{updatedLabel(state.updatedAt, now)}</time>{review === 'overdue' && ' · Needs update'}</small>}
        </div>
      </div>}
      {(item.details !== null || details.kind === 'room') && <p className="place-description">
        {item.details ?? 'No details recorded yet.'}
      </p>}
      {expanded && (
        <section className="place-facts" aria-label={details.kind === 'facility' ? 'Facility details' : 'About this room'}>
          <h3>{details.kind === 'facility' ? 'Facility details' : 'About this room'}</h3>
          <dl>
            <div><dt>Building</dt><dd>{building.name} ({building.code})</dd></div>
            <div><dt>Floor</dt><dd>{floor.name}</dd></div>
            <div><dt>Room code</dt><dd>{roomCode}</dd></div>
            <div><dt>Type</dt><dd>{typeLabel}</dd></div>
          </dl>
        </section>
      )}
    </>
  )
}
