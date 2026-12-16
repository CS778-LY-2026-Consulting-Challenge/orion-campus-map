import { roomWayfinding } from '../../shared/roomPresentation'
import { useNow } from './useNow'
import { Icon, type IconName } from '../../shared/brand'
import type { Building, Facility } from '../../shared/types'
import type { PlaceDetails } from './placeDetails'
import { reportSummary, updatedLabel } from './updateChoices'
import { markerState, markerStateIcons } from '../../map/floor3d/facilityState'
import { facilityReviewReason } from './facilityReview'
import { useFeedback } from './feedbackLog'
import { FollowToggle } from '../saved/FollowToggle'
import { confirmationProgress, plural, shownReport, uncertainHeadline } from './reportStanding'

/** What the team has not checked yet: the facility itself, or changes to it (#305). */
function FacilityCheckNote({ facility: { unconfirmed, waitingChanges = 0 } }: { facility: Facility }) {
  if (!unconfirmed && waitingChanges === 0) return null
  return <div className="facility-check-note">
    {unconfirmed && <p><strong>Unconfirmed</strong> A student added this. The team has not checked it yet.</p>}
    {waitingChanges > 0 && <p><strong>{waitingChanges === 1 ? '1 change is' : `${waitingChanges} changes are`} waiting for a check</strong> This shows the current information until the team approves.</p>}
  </div>
}

/**
 * The latest report, and how settled it is (#296, design #295). A not working
 * or not there report is Uncertain until enough other students confirm it;
 * the card says how many have. The report's totals follow it (#297).
 */
function LatestReport({ facility, now, overdue, icon }: { facility: Facility; now: number; overdue: boolean; icon: IconName }) {
  const { state } = facility
  const report = reportSummary(facility)
  const reportVersion = shownReport(facility)
  const own = useFeedback(facility.id, reportVersion).own === true
  const uncertain = state.uncertain === true
  const progress = confirmationProgress(state)
  const time = state.updatedAt && <time dateTime={state.updatedAt}>{updatedLabel(state.updatedAt, now)}</time>
  const confirmed = !uncertain && progress === null && (state.confirmations ?? 0) > 0
    ? `Confirmed by ${plural(state.confirmations ?? 0, 'other student')}` : null
  return <>
    <div className={`facility-latest-report facility-latest-report--${uncertain ? 'uncertain' : icon}`}>
      <Icon name={uncertain ? 'warning' : icon} size={23} />
      <div><span className="facility-report-label">{uncertain ? 'Uncertain' : 'Latest report'}</span>
        <strong>{uncertain ? uncertainHeadline(facility) : report.headline}</strong>
        {report.rest && <span>{report.rest}</span>}
        {uncertain
          ? <span className="facility-report-by">{own ? 'Your update' : '1 student reported this'}{time && <> · {time}</>}{overdue && ' · Needs update'}</span>
          : time && <small>{time}{overdue && ' · Needs update'}</small>}
        {reportVersion !== null && (uncertain || (state.confirmations ?? 0) > 0) && progress && <span>{progress}</span>}
        {confirmed && <span>{confirmed}</span>}
      </div>
    </div>
  </>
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
  const review = details.kind === 'facility' ? facilityReviewReason(details.item, now) : null
  const reportIcon = details.kind === 'facility' ? markerStateIcons[markerState(details.item.state, details.item.quantity)] : 'unknown'

  return (
    <>
      <p className="place-location"><Icon name="building" size={18} />
        <span className="place-location-text">
          <strong>{building.name}</strong>
          <span>Floor {floor.name} · {roomCode}</span>
        </span>
        {details.kind === 'facility' && <FollowToggle facility={details.item} buildingCode={building.code} />}
      </p>
      {wayfinding && <p className="place-room-type"><Icon name={wayfinding.icon} size={22} /><strong>{typeLabel}</strong></p>}
      {report && details.kind === 'facility' && <LatestReport facility={details.item} now={now} overdue={review === 'overdue'} icon={reportIcon} />}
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
