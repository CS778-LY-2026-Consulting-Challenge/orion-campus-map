import { roomWayfinding } from '../../shared/roomPresentation'
import { useNow } from './useNow'
import { Icon } from '../../shared/brand'
import type { Building, Facility } from '../../shared/types'
import type { PlaceDetails } from './placeDetails'
import { reportSummary, updatedLabel } from './updateChoices'
import { facilityReviewReason } from './facilityReview'
import { StatusLabel } from './StatusLabel'

export function PlaceCardContent({ details, building, typeLabel, expanded }: {
  details: PlaceDetails
  building: Building
  typeLabel: string
  expanded: boolean
}) {
  const now = useNow()
  const { item, floor } = details
  const wayfinding = details.kind === 'room' ? roomWayfinding(details.item) : null
  const room = details.kind === 'room' ? details.item : details.room
  const state = details.kind === 'facility' ? details.item.state : null
  const review = details.kind === 'facility' ? facilityReviewReason(details.item, now) : null
  const condition = state?.condition ?? 'unknown'
  const presence = state?.presence ?? 'unknown'
  const unreported = condition === 'unknown' && presence === 'unknown'
  const updatedAt = unreported ? null : state?.updatedAt
  const roomCode = room?.code ?? 'No room code'
  const factsHeading = details.kind === 'facility' ? 'Facility details' : 'About this room'

  return (
    <>
      <p className="place-location"><Icon name="building" size={18} />
        <span className="place-location-text">
          <strong>{building.name}</strong>
          <span>Floor {floor.name} · {roomCode}</span>
        </span>
      </p>
      {wayfinding && <p className="place-room-type"><Icon name={wayfinding.icon} size={22} /><strong>{typeLabel}</strong><span>From the University map</span></p>}
      {details.kind === 'facility' && <><p className="place-report-heading">Latest report</p>{!expanded && unreported && <p className="place-status-summary">Condition and presence unknown</p>}
      <div className="place-states">
        <StatusLabel label="Condition" value={condition} group={details.item.quantity > 1} />
        <StatusLabel label="Presence" value={presence} />
      </div>
      {details.kind === 'facility' && details.item.quantity > 1 && <GroupReport facility={details.item} />}
      {updatedAt && <p className="place-updated">Last updated <time dateTime={updatedAt}>{updatedLabel(updatedAt, now)}</time></p>}
      <p className={`place-report-freshness${review ? '' : ' is-current'}`} aria-label="Information freshness">
        <strong>{review ? 'Needs update' : 'Recently checked'}</strong>
        {review && <span>{review === 'overdue' ? 'Last report is over 24 hours old' : 'Status needs confirmation'}</span>}
      </p>
      </>}
      <p className={item.details === null ? 'place-description place-description--empty' : 'place-description'}>
        {item.details ?? 'No details recorded yet.'}
      </p>
      {expanded && (
        <section className="place-facts" aria-label={factsHeading}>
          <h3>{factsHeading}</h3>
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

/** What the latest report found in a group: how many of them, and that the rest are not confirmed when some were not working. */
function GroupReport({ facility }: { facility: Facility }) {
  const { headline, rest } = reportSummary(facility)
  return <p className="place-group-report"><strong>{headline}</strong>{rest && <span>{rest}</span>}</p>
}
