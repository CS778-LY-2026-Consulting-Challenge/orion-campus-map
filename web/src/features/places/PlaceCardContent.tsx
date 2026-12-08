import { useEffect, useState } from 'react'
import { Icon } from '../../shared/brand'
import type { Building } from '../../shared/types'
import type { PlaceDetails } from './placeDetails'
import { updatedLabel } from './updateChoices'
import { StatusLabel } from './StatusLabel'

const dateTime = new Intl.DateTimeFormat('en-NZ', { dateStyle: 'medium', timeStyle: 'short' })

/** The current time, read again every 30 seconds, so "just now" turns into minutes while a card stays open. */
function useNow() {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000)
    return () => window.clearInterval(timer)
  }, [])
  return now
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
  const state = details.kind === 'facility' ? details.item.state : null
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
      {!expanded && unreported && <p className="place-status-summary">Condition and presence unknown</p>}
      <div className="place-states">
        <StatusLabel label="Condition" value={condition} />
        <StatusLabel label="Presence" value={presence} />
      </div>
      {updatedAt && <p className="place-updated">Last updated <time dateTime={updatedAt}>{updatedLabel(updatedAt, now, dateTime)}</time></p>}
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
