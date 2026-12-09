import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ApiError, newRequestId } from '../../api/facilities'
import { Icon } from '../../shared/brand'
import type { BuildingData, Facility, PickedLocation } from '../../shared/types'
import { describeLocation } from '../add/location'
import '../add/add.css'

type Props = {
  building: BuildingData
  facility: Facility
  /** The new spot picked on the map, or null until one is picked. */
  location: PickedLocation | null
  /** Saves the new position for everyone. The app closes the sheet once it is saved. */
  onSave: (location: PickedLocation, requestId: string) => Promise<void>
  /** Holds the pin while a save is on its way or uncertain. */
  onLockChange: (locked: boolean) => void
  onClose: () => void
  children?: ReactNode
}

/** Moving a facility recorded in the wrong place (#261): tap its new spot on the floor, then save. */
export function MoveFacilitySheet({ building, facility, location, onSave, onLockChange, onClose, children }: Props) {
  // A save that failed or whose answer was lost, kept so Retry sends the same
  // position with the same request ID and the server saves it once.
  const [pending, setPending] = useState<{ location: PickedLocation; requestId: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [])

  const shown = pending?.location ?? location
  const name = facility.name.toLowerCase()

  const save = async (submission: { location: PickedLocation; requestId: string }) => {
    setPending(submission)
    setSaving(true)
    onLockChange(true)
    setError(null)
    try {
      await onSave(submission.location, submission.requestId)
    } catch (cause) {
      if (!(cause instanceof ApiError)) throw cause
      if (cause.status !== null && cause.status >= 400 && cause.status < 500 && cause.status !== 429) {
        // Refused, so nothing was saved: the student can pick another spot.
        setPending(null)
        onLockChange(false)
        setError(cause.message)
      } else {
        setError('Not saved. The new position is kept. Please retry.')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className={`place-sheet add-sheet add-sheet--${shown ? 'review' : 'pick'}`} aria-label={`Move ${facility.name}`}
      onKeyDown={(event) => {
        event.stopPropagation()
        if (event.key === 'Escape') { event.preventDefault(); if (!saving) onClose() }
      }}>
      <header className="add-heading">
        <div><span className="add-eyebrow">Move a facility</span>
          <h2 ref={heading} tabIndex={-1}>{shown ? `Move ${name} here?` : `Where is the ${name}?`}</h2></div>
        <button type="button" className="place-sheet-close" aria-label="Cancel moving" disabled={saving} onClick={onClose}><Icon name="close" size={20} /></button>
      </header>
      <div className="add-content">
        <p className="add-help">Now: {describeLocation(building, facility)}</p>
        {shown
          ? <p className="add-location" role="status"><Icon name="present" size={17} />{describeLocation(building, shown)}</p>
          : <p className="add-help">Tap its new spot on the floor. You can move the pin before saving.</p>}
        {error && <p className="add-error" role="alert">{error}</p>}
        <div className="add-actions">
          {!pending && <button className="add-secondary" type="button" onClick={onClose}>Cancel</button>}
          {shown && <button className="add-primary" type="button" disabled={saving}
            onClick={() => void save(pending ?? { location: shown, requestId: newRequestId() })}>
            {saving ? 'Saving…' : pending ? 'Retry saving' : 'Save new position'}<Icon name={saving ? 'uncertain' : 'working'} size={18} />
          </button>}
        </div>
        {pending && !saving && <p className="add-help">Retry sends the same move, so it is saved once.</p>}
      </div>
      {children}
    </section>
  )
}
