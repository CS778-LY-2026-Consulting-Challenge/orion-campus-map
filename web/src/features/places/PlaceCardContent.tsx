import { Icon } from '../../shared/brand'
import type { Building } from '../../shared/types'
import type { PlaceDetails } from './placeDetails'
import { StatusLabel } from './StatusLabel'

const dateTime = new Intl.DateTimeFormat('en-NZ', { dateStyle: 'medium', timeStyle: 'short' })

export function PlaceCardContent({ details, building, typeLabel, expanded }: {
  details: PlaceDetails
  building: Building
  typeLabel: string
  expanded: boolean
}) {
  const { item, floor } = details
  const room = details.kind === 'room' ? details.item : details.room
  const state = details.kind === 'facility' ? details.item.state : null
  const condition = state?.condition ?? 'unknown'
  const presence = state?.presence ?? 'unknown'
  const updatedAt = condition === 'unknown' && presence === 'unknown' ? null : state?.updatedAt
  const roomCode = room?.code ?? 'No room code'
  const factsHeading = details.kind === 'facility' ? 'Facility details' : 'About this room'

  return (
    <>
      <p className="place-location"><Icon name="building" size={18} />
        <span>{building.name} · Floor {floor.name} · {roomCode}</span>
      </p>
      <div className="place-states">
        <StatusLabel label="Condition" value={condition} />
        <StatusLabel label="Presence" value={presence} />
      </div>
      {updatedAt && <p className="place-updated">Last updated <time dateTime={updatedAt}>{dateTime.format(new Date(updatedAt))}</time></p>}
      <p className="place-description">{item.details ?? 'No details recorded yet.'}</p>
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
