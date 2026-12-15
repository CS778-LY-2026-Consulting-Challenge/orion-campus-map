import { roomWayfinding } from '../../shared/roomPresentation'
import { useNow } from './useNow'
import { Icon } from '../../shared/brand'
import type { Building, Facility } from '../../shared/types'
import type { PlaceDetails } from './placeDetails'
import { reportSummary, updatedLabel } from './updateChoices'
import { markerState, markerStateIcons } from '../../map/floor3d/facilityState'
import { facilityReviewReason } from './facilityReview'

/** What the team has not checked yet: the facility itself, or changes to it (#305). */
function FacilityCheckNote({ facility: { unconfirmed, waitingChanges = 0 } }: { facility: Facility }) {
  if (!unconfirmed && waitingChanges === 0) return null
  return <div className="facility-check-note">
    {unconfirmed && <p><strong>Unconfirmed</strong> A student added this. The team has not checked it yet.</p>}
    {waitingChanges > 0 && <p><strong>{waitingChanges === 1 ? '1 change is' : `${waitingChanges} changes are`} waiting for a check</strong> This shows the current information until the team approves.</p>}
  </div>
}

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
      {wayfinding && <p className="place-room-type"><Icon name={wayfinding.icon} size={22} /><strong>{typeLabel}</strong></p>}
      {report && <div className={`facility-latest-report facility-latest-report--${reportIcon}`}>
        <Icon name={reportIcon} size={23} />
        <div><span className="facility-report-label">Latest report</span>
          <strong>{report.headline}</strong>
          {report.rest && <span>{report.rest}</span>}
          {state?.updatedAt && <small><time dateTime={state.updatedAt}>{updatedLabel(state.updatedAt, now)}</time>{review === 'overdue' && ' · Needs update'}</small>}
        </div>
      </div>}
      {details.kind === 'facility' && <FacilityCheckNote facility={details.item} />}
      {(item.details !== null || details.kind === 'room') && <p className="place-description">
        {item.details ?? 'No details recorded yet.'}
      </p>}
      {expanded && details.kind === 'room' && (
        <section className="place-facts" aria-label="About this room">
          <h3>About this room</h3>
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
