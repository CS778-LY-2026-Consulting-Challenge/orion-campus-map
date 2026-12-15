import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ApiError, canRetry, newRequestId } from '../../api/facilities'
import { Icon } from '../../shared/brand'
import { facilityEditSchema, MAX_QUANTITY, type BuildingData, type Facility, type FacilityEdit, type PickedLocation } from '../../shared/types'
import { useSheetViewport } from './useSheetViewport'
import { describeLocation, placesPin } from '../add/location'
import { otherFacilityNames } from '../add/form'
import { RemoveFacilitySheet } from './RemoveFacilitySheet'

/** The server would have nothing to send to the team. */
const isUnchanged = (facility: Facility, edit: FacilityEdit) =>
  edit.quantity === facility.quantity && edit.name === facility.name && edit.details === (facility.details ?? '')
  && edit.floorId === facility.floorId && edit.roomId === facility.roomId
  && edit.point[0] === facility.point[0] && edit.point[1] === facility.point[1]

type Submission = { values: FacilityEdit; version: number; requestId: string }
type Props = {
  building: BuildingData
  facility: Facility
  /** The building's facilities, for the names already given to Other facilities. */
  facilities: Facility[]
  location: PickedLocation | null
  picking: boolean
  onStartPicking: () => void
  onFinishPicking: () => void
  onCancelPicking: (previous: PickedLocation | null) => void
  onLockChange: (locked: boolean) => void
  onSave: (values: FacilityEdit, version: number, requestId: string) => Promise<void>
  onRemove?: (version: number, requestId: string) => Promise<void>
  onClose: () => void
  children?: ReactNode
}

/**
 * One draft and one change for the total, location, name and details; returning
 * from the map keeps the draft. The change waits for the team's check (#305).
 */
export function EditFacilitySheet({ building, facility, facilities, location, picking, onStartPicking, onFinishPicking, onCancelPicking,
  onLockChange, onSave, onRemove, onClose, children }: Props) {
  const sheet = useSheetViewport()
  const [quantity, setQuantity] = useState(String(facility.quantity))
  const [name, setName] = useState(facility.name)
  const [details, setDetails] = useState(facility.details ?? '')
  const renaming = facility.type === 'other'
  const otherNames = renaming ? otherFacilityNames(facilities).filter((option) => option !== name.trim()) : []
  const [seenVersion, setSeenVersion] = useState<number | null>(facility.version)
  const [pending, setPending] = useState<Submission | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [confirmingRemoval, setConfirmingRemoval] = useState(false)
  const deleteButton = useRef<HTMLButtonElement>(null)
  const previousLocation = useRef<PickedLocation | null>(null)
  const cancelPicking = () => onCancelPicking(previousLocation.current)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus({ preventScroll: true }) }, [picking])
  const locked = saving || pending !== null
  const shown = pending?.values ?? location ?? facility
  const waiting = facility.waitingChanges ?? 0
  const changedQuantity = Number(quantity) !== facility.quantity

  const save = async () => {
    if (saving) return
    let submission = pending
    if (!submission) {
      const parsed = facilityEditSchema.safeParse({ quantity: Number(quantity), floorId: shown.floorId, roomId: shown.roomId, point: shown.point, name, details })
      if (!parsed.success) {
        const field = parsed.error.issues[0]?.path[0]
        setError(field === 'name' ? 'Give this facility a name of 1–60 characters.'
          : field === 'details' ? 'Keep the details to 200 characters.'
          : `Enter a whole number from 1 to ${MAX_QUANTITY}.`)
        return
      }
      if (isUnchanged(facility, parsed.data)) { setError('Nothing is changed yet.'); return }
      submission = { values: parsed.data, version: seenVersion ?? facility.version, requestId: newRequestId() }
      setPending(submission)
    }
    setSaving(true)
    onLockChange(true)
    setError(null)
    try {
      await onSave(submission.values, submission.version, submission.requestId)
    } catch (cause) {
      if (!(cause instanceof ApiError)) throw cause
      if (canRetry(cause)) {
        setError('Could not confirm that it was sent. Your changes are kept; retry sends them once.')
      } else {
        setPending(null)
        setSeenVersion(null)
        onLockChange(false)
        setError(cause.message)
      }
    } finally {
      setSaving(false)
    }
  }

  if (confirmingRemoval && onRemove) return <RemoveFacilitySheet facility={facility} onRemove={onRemove}
    backLabel="Back to editing" onCancel={() => {
      setConfirmingRemoval(false)
      requestAnimationFrame(() => deleteButton.current?.focus())
    }}>{children}</RemoveFacilitySheet>

  return (
    <section ref={sheet} className={`place-sheet facility-task-sheet${picking ? ' facility-edit-picking' : ''}`} aria-label="Edit information"
      onKeyDown={(event) => {
        // The 3D map listens on the window: only Enter away from a control reaches it, to place the pin.
        if (!(picking && placesPin(event))) event.stopPropagation()
        if (event.key === 'Escape') { event.preventDefault(); if (!saving) (picking ? cancelPicking : onClose)() }
      }}>
      <header className="facility-task-heading">
        <button type="button" className="facility-task-back" disabled={saving} onClick={picking ? cancelPicking : onClose}
          aria-label={picking ? 'Back to editing' : 'Back to details'}><Icon name="back" size={21} /></button>
        <div><h2 ref={heading} tabIndex={-1}>{picking ? 'Choose the correct location' : 'Edit information'}</h2><p>{facility.name}</p></div>
      </header>
      {picking ? <>
        <div className="place-sheet-scroll facility-edit-fields">
          <p className="state-update-note">Tap the map to place the pin.<span className="pick-keyboard-hint"> With a keyboard, press Enter to place it in the middle of the view.</span> Nothing is saved yet.</p>
          {location && <p className="facility-edit-location" role="status">{describeLocation(building, location)}</p>}
        </div>
        <footer className="facility-task-actions"><button type="button" disabled={!location} onClick={onFinishPicking}>Use this location</button></footer>
      </> : <form className="facility-task-form" noValidate onSubmit={(event) => { event.preventDefault(); void save() }}>
        <div className="place-sheet-scroll facility-edit-fields">
          {renaming && <label className="facility-edit-text"><span>Name</span>
            <input required maxLength={60} value={name} disabled={locked} list={otherNames.length > 0 ? 'edit-other-names' : undefined}
              onChange={(event) => { setName(event.target.value); setError(null) }} />
            {otherNames.length > 0 && <datalist id="edit-other-names">{otherNames.map((option) => <option key={option} value={option} />)}</datalist>}
          </label>}
          <label className="facility-edit-text"><span>Details <small>(optional)</small></span>
            <textarea maxLength={200} rows={2} value={details} disabled={locked} placeholder="For example, next to the lifts"
              onChange={(event) => { setDetails(event.target.value); setError(null) }} />
          </label>
          <label className="facility-edit-quantity"><span>Total recorded here</span><span><input type="number" inputMode="numeric" min={1} max={MAX_QUANTITY}
            step={1} required value={quantity} disabled={locked} onChange={(event) => { setQuantity(event.target.value); setError(null) }} /> in total</span></label>
          <p className="state-update-note">Correct the recorded total here. If some are missing today, report usage instead.</p>
          <div className="facility-edit-location"><span>Location</span><strong>{describeLocation(building, shown)}</strong>
            <button type="button" disabled={locked} onClick={() => { previousLocation.current = location; onStartPicking() }}><Icon name="present" size={17} />Change location</button></div>
          {changedQuantity && <p className="facility-edit-warning">If the team approves a new total, the current usage goes back to not checked. Earlier reports stay in the history.</p>}
          <p className="state-update-note">The team checks each change. Everyone keeps seeing the current information until then.{waiting > 0 && ` ${waiting === 1 ? 'Another change is' : `${waiting} other changes are`} already waiting; yours is checked as well.`}</p>
          {error && <p role="alert" className="facility-task-error">{error}</p>}
          <p className="state-update-status" role="status">{saving && 'Sending your change…'}</p>
          {onRemove && <div className="facility-edit-removal">
            <button ref={deleteButton} type="button" disabled={locked} onClick={() => setConfirmingRemoval(true)}>Ask to remove this record</button>
            <small>It leaves the map once the team agrees.</small>
          </div>}
        </div>
        <footer className="facility-task-actions"><button type="submit" disabled={saving}>{saving ? 'Sending…' : pending ? 'Retry sending' : 'Send for a check'}</button></footer>
      </form>}
      {children}
    </section>
  )
}
