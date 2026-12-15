import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from '../../shared/brand'
import { facilityTypeLabels } from '../../shared/placeLabels'
import { facilityTypeSchema, MAX_QUANTITY, type BuildingData, type Facility, type FacilityType, type InitialState, type PickedLocation } from '../../shared/types'
import { useFacilitySubmission } from './useFacilitySubmission'
import { describeLocation, placesPin, relatedRecords } from './location'
import { otherFacilityNames } from './form'
import '../places/place-details.css'
import './add.css'

/** Where adding starts: on the map, to place the pin, or on the card, with the pin already placed from a place's card. */
export type AddEntry = 'pick' | 'form'
type Usage = InitialState['condition']

type Props = {
  building: BuildingData
  location: PickedLocation | null
  entry: AddEntry
  facilities: Facility[]
  onClose: () => void
  onSaved: (facility: Facility) => void
  /** Opens an existing record, when the student finds what they meant to add is already there. */
  onViewFacility: (facilityId: string) => void
  onTypeChange: (type: FacilityType | null) => void
  onLockChange: (locked: boolean) => void
  /** Puts the pin back where it was, when the student goes back without changing the place. */
  onPick: (location: PickedLocation | null) => void
  children?: ReactNode
}

/**
 * Adding a facility or a group of alike ones (#150, design handoff v1.0):
 * place the pin, then one card with type, how many and what was found, then
 * one save. Changing the place keeps what was filled in.
 */
export function AddLocationSheet({ building, location, entry, facilities, onClose, onSaved, onViewFacility, onTypeChange, onLockChange, onPick, children }: Props) {
  const [screen, setScreen] = useState<AddEntry>(entry)
  // Where the pin was when the student went back to the map to change it, so
  // Back leaves it there and returns to the card with what they filled in.
  const [changingFrom, setChangingFrom] = useState<{ location: PickedLocation | null } | null>(null)
  const [type, setType] = useState<FacilityType | null>(null)
  const [name, setName] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [usage, setUsage] = useState<Usage>('unknown')
  const [faulty, setFaulty] = useState('1')
  const [working, setWorking] = useState('1')
  const [restFaulty, setRestFaulty] = useState(false)
  // The record the student said is a different group. Asked again for any other record, such as after the pin moves.
  const [separateFrom, setSeparateFrom] = useState<string | null>(null)
  const { pending, saving, error, setError, submit } = useFacilitySubmission({ building, onSaved, onLockChange })
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [screen])

  const shownLocation = pending?.input ?? location
  const count = Number(quantity)
  const group = !(Number.isInteger(count) && count <= 1)
  const facilityName = type === 'other' ? name.trim() : type ? facilityTypeLabels[type] : ''
  const related = shownLocation && type ? relatedRecords(facilities, shownLocation, type, facilityName) : []
  const otherNames = otherFacilityNames(facilities)
  const locked = saving || pending !== null
  const separate = related.length > 0 && separateFrom === related[0].id

  const chooseType = (value: FacilityType) => {
    setType(value)
    onTypeChange(value)
    setError(null)
  }

  const initialState = (): InitialState =>
    usage === 'unknown' ? { condition: 'unknown', faultyCount: null }
      : usage === 'working' ? { condition: 'working', faultyCount: 0 }
        : usage === 'partial' ? { condition: 'partial', workingCount: Number(working), faultyCount: restFaulty ? count - Number(working) : 0 }
        : { condition: 'not-working', faultyCount: group ? Number(faulty) : 1 }

  const save = () => {
    if (!shownLocation) return
    if (!type) { setError('Choose what you are adding.'); return }
    void submit({ ...shownLocation, type, name: facilityName, details: null, quantity: count, initialState: initialState() })
  }

  return (
    <section className={`place-sheet add-sheet add-sheet--${screen === 'pick' ? 'pick' : 'review'}`} aria-label="Add a facility"
      onKeyDown={(event) => {
        // The 3D map listens on the window: only Enter away from a control reaches it, to place the pin.
        if (!(screen === 'pick' && placesPin(event))) event.stopPropagation()
        if (event.key === 'Escape') { event.preventDefault(); if (!saving) onClose() }
      }}>
      <header className="add-heading">
        <div><span className="add-eyebrow">Add a facility</span>
          <h2 ref={heading} tabIndex={-1}>{screen === 'pick' ? 'Where are you adding?' : 'What is here?'}</h2></div>
        <button type="button" className="place-sheet-close" aria-label="Cancel adding" disabled={saving} onClick={onClose}><Icon name="close" size={20} /></button>
      </header>
      <div className="add-content">
        {shownLocation && <p className="add-location" role="status"><Icon name="present" size={17} />{describeLocation(building, shownLocation)}</p>}
        {screen === 'pick' ? <>
          <p className="add-help add-pick-help">Tap the map to place the pin.<span className="pick-keyboard-hint"> With a keyboard, press Enter to place it in the middle of the view.</span> You can move it before going on.</p>
          <div className="add-actions">
            {changingFrom
              ? <button className="add-secondary" type="button" onClick={() => {
                onPick(changingFrom.location)
                setChangingFrom(null)
                setScreen('form')
              }}>Back</button>
              : <button className="add-secondary" type="button" onClick={onClose}>Cancel</button>}
            <button className="add-primary" type="button" disabled={!location} onClick={() => { setChangingFrom(null); setScreen('form') }}>
              <Icon name="add" size={18} />Add here
            </button>
          </div>
        </> : <form className="add-form" noValidate onSubmit={(event) => { event.preventDefault(); save() }}>
          {!locked && <button className="add-secondary add-change-location" type="button" onClick={() => { setChangingFrom({ location }); setScreen('pick') }}>
            {shownLocation ? 'Change location' : 'Choose location'}
          </button>}
          <fieldset className="add-field" disabled={locked}>
            <legend>Facility</legend>
            <div className="add-types" role="group" aria-label="Choose a facility type">
              {facilityTypeSchema.options.map((value) => (
                <button type="button" key={value} aria-pressed={type === value} onClick={() => chooseType(value)}>
                  <span className="add-type-icon"><Icon name={value} size={23} /></span><span>{facilityTypeLabels[value]}</span>
                </button>
              ))}
            </div>
            {type === 'other' && <label className="add-text">
              <span>Facility name</span>
              <input required maxLength={60} value={name} placeholder="For example, binding machine or charging station"
                list={otherNames.length > 0 ? 'add-other-names' : undefined} onChange={(event) => setName(event.target.value)} />
              {otherNames.length > 0 && <datalist id="add-other-names">{otherNames.map((option) => <option key={option} value={option} />)}</datalist>}
            </label>}
          </fieldset>
          <fieldset className="add-field" disabled={locked}>
            <legend>How many are here?</legend>
            <label className="add-count">
              <input type="number" inputMode="numeric" min={1} max={MAX_QUANTITY} step={1} required aria-label="Total number"
                value={quantity} onChange={(event) => {
                  const value = event.target.value
                  setQuantity(value)
                  if (usage === 'partial' && Number(value) <= 1) setUsage('unknown')
                  setError(null)
                }} />
              <span>in total, counted as one group</span>
            </label>
          </fieldset>
          <fieldset className="add-field" disabled={locked}>
            <legend>Did you check if {group ? 'they work' : 'it works'}?</legend>
            <div className="add-usage" role="group" aria-label="Usage found">
              {([['unknown', 'Not checked'], ['working', group ? 'All working' : 'Working'], ...(group ? [['partial', 'Partly available']] as const : []), ['not-working', group ? 'Some not working' : 'Not working']] as const)
                .map(([value, label]) => (
                  <button type="button" key={value} aria-pressed={usage === value} onClick={() => setUsage(value)}>{label}</button>
                ))}
            </div>
            {usage === 'unknown' && <p className="add-help">Saved as here, with usage not checked. Anyone can update it later.</p>}
            {usage === 'partial' && group && <>
              <label className="add-count"><input type="number" inputMode="numeric" min={1} max={count - 1} step={1} required aria-label="Number working"
                value={working} onChange={(event) => setWorking(event.target.value)} /><span>confirmed working</span></label>
              <label className="state-update-rest"><input type="checkbox" checked={restFaulty} onChange={(event) => setRestFaulty(event.target.checked)} />The rest were checked and are not working</label>
              {!restFaulty && <p className="add-help">The rest stay unconfirmed.</p>}
            </>}
            {usage === 'not-working' && group && <>
              <label className="add-count">
                <input type="number" inputMode="numeric" min={1} max={Number.isInteger(count) ? count : MAX_QUANTITY} step={1} required
                  aria-label="Number not working" value={faulty} onChange={(event) => setFaulty(event.target.value)} />
                <span>found not working</span>
              </label>
              <p className="add-help">The rest stay unconfirmed.</p>
            </>}
          </fieldset>
          {related.length > 0 && !pending && <div className="add-duplicate" role="note">
            <p>This place already has a {facilityName.toLowerCase()} record. It is not added to or replaced.</p>
            <button className="add-secondary" type="button" onClick={() => onViewFacility(related[0].id)}>View it</button>
            <label className="add-separate">
              <input type="checkbox" checked={separate} onChange={(event) => setSeparateFrom(event.target.checked ? related[0].id : null)} />
              <span>These are a different group. Add them as a new record.</span>
            </label>
          </div>}
          <p className="add-help">Everyone sees it at once, marked Unconfirmed until the team checks it.</p>
          {error && <p className="add-error" role="alert">{error}</p>}
          <div className="add-actions">
            <button className="add-primary" type="submit" disabled={saving || !shownLocation || (related.length > 0 && !separate && !pending)}>
              {saving ? 'Saving…' : pending ? 'Retry saving' : 'Save'}<Icon name={saving ? 'uncertain' : 'working'} size={18} />
            </button>
          </div>
          {pending && !saving && <p className="add-help">Retry sends the same submission, so it is not added twice.</p>}
        </form>}
      </div>
      {children}
    </section>
  )
}
