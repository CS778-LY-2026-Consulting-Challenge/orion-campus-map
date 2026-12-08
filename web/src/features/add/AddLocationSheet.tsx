import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from '../../shared/brand'
import { facilityTypeLabels } from '../../shared/placeLabels'
import type { BuildingData, Facility, FacilityType, PickedLocation } from '../../shared/types'
import { studyLocationAllowed } from './form'
import { useFacilitySubmission } from './useFacilitySubmission'
import { isDemo } from '../places/demoFacilities'
import { describeLocation } from './location'
import '../places/place-details.css'
import './add.css'

type Props = {
  building: BuildingData
  location: PickedLocation | null
  entry: 'offer' | 'types'
  facilities: Facility[]
  onClose: () => void
  onSaved: (facility: Facility) => void
  onTypeChange: (type: FacilityType | null) => void
  onLockChange: (locked: boolean) => void
  children?: ReactNode
}

export function AddLocationSheet({ building, location, entry, facilities, onClose, onSaved, onTypeChange, onLockChange, children }: Props) {
  const [screen, setScreen] = useState<'offer' | 'types' | 'name' | 'review'>(entry)
  const [type, setType] = useState<FacilityType | null>(null)
  const [name, setName] = useState('')
  const { pending, saving, error, setError, submit } = useFacilitySubmission({ building, onSaved, onLockChange })
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [screen])

  const shownLocation = pending?.input ?? location
  const facilityName = type === 'other' ? name.trim() : type ? facilityTypeLabels[type] : ''
  const choosingLocation = screen === 'review' && !shownLocation
  const invalidStudy = type === 'study' && shownLocation !== null && !studyLocationAllowed(building, shownLocation)
  const duplicate = shownLocation && type !== null && facilities.some((item) =>
    item.type === type && !isDemo(item)
    && (type !== 'other' || item.name.trim().toLowerCase() === facilityName.toLowerCase())
    && item.floorId === shownLocation.floorId
    && Math.hypot((item.point[0] - shownLocation.point[0]) * Math.cos(shownLocation.point[1] * Math.PI / 180), item.point[1] - shownLocation.point[1]) * 111_320 < 4,
  )
  const title = screen === 'offer' ? 'Add something here?'
    : screen === 'types' ? 'What’s here?'
      : screen === 'name' ? 'What is this facility?'
        : choosingLocation ? `Where is the ${facilityName.toLowerCase()}?` : `Add ${facilityName.toLowerCase()}?`

  const chooseType = (value: FacilityType) => {
    setType(value)
    onTypeChange(value)
    setError(null)
    setScreen(value === 'other' ? 'name' : 'review')
  }
  const showTypes = () => { setScreen('types'); setError(null) }

  return (
    <section className={`place-sheet add-sheet add-sheet--${choosingLocation ? 'pick' : screen}`} aria-label="Add a facility"
      onKeyDown={(event) => {
        event.stopPropagation()
        if (event.key === 'Escape') { event.preventDefault(); if (!saving) onClose() }
      }}>
      <header className="add-heading">
        <div><span className="add-eyebrow">{screen === 'offer' ? 'Selected location' : screen === 'review' ? 'Add a facility' : 'Help your campus'}</span>
          <h2 ref={heading} tabIndex={-1}>{title}</h2></div>
        <button type="button" className="place-sheet-close" aria-label="Cancel adding" disabled={saving} onClick={onClose}><Icon name="close" size={20} /></button>
      </header>
      <div className="add-content">
        {shownLocation && screen !== 'types' && <p className="add-location" role="status"><Icon name="present" size={17} />{describeLocation(building, shownLocation)}</p>}
        {screen === 'offer' && <button className="add-primary" type="button" onClick={showTypes}><Icon name="add" size={18} />Add a facility here</button>}
        {screen === 'types' && <div className="add-types" role="group" aria-label="Choose a facility type">
          {(['water', 'microwave', 'toilet', 'study', 'other'] as const).map((value) => (
            <button type="button" key={value} onClick={() => chooseType(value)}><span className="add-type-icon"><Icon name={value} size={23} /></span><span>{facilityTypeLabels[value]}</span>{value === 'other' && <span className="add-type-next">＋</span>}</button>
          ))}
        </div>}
        {screen === 'name' && <form className="add-name-form" onSubmit={(event) => {
          event.preventDefault()
          if (!name.trim()) { setError('Enter the facility name.'); return }
          setError(null)
          setScreen('review')
        }}>
          <label htmlFor="facility-name">Facility name</label>
          <input id="facility-name" required maxLength={60} value={name} placeholder="For example, printer or vending machine" onChange={(event) => setName(event.target.value)} />
          <div className="add-actions"><button className="add-secondary" type="button" onClick={showTypes}>Back</button><button className="add-primary" type="submit">{location ? 'Continue' : 'Choose location'}</button></div>
        </form>}
        {screen === 'review' && <>
          {choosingLocation && <p className="add-help">Tap a spot on the floor. You can move the pin before confirming.</p>}
          {type === 'study' && <p className={invalidStudy ? 'add-error' : 'add-help'} role={invalidStudy ? 'alert' : undefined}>Choose a highlighted study room. Prayer rooms, community spaces and disability resource rooms cannot be listed as study spaces.</p>}
          {shownLocation && !invalidStudy && <p className="add-help">{type === 'other' ? 'Listed under Other. ' : ''}Starts as Unknown. Others can update it later.</p>}
          {duplicate && <p className="add-duplicate">A {facilityName.toLowerCase()} is already nearby. Only confirm if this is a different facility.</p>}
          {error && <p className="add-error" role="alert">{error}</p>}
          <div className="add-actions">
            {!pending && <button className="add-secondary" type="button" onClick={showTypes}>Change type</button>}
            {shownLocation && <button className="add-primary" type="button" disabled={saving || invalidStudy} onClick={() => {
              if (shownLocation && type) void submit({ ...shownLocation, type, name: facilityName, details: null })
            }}>{saving ? 'Adding…' : pending ? 'Retry adding' : 'Confirm addition'}<Icon name={saving ? 'uncertain' : 'working'} size={18} /></button>}
          </div>
          {pending && !saving && <p className="add-help">Retry uses the same submission, so it won’t add a duplicate.</p>}
        </>}
        {error && screen !== 'review' && <p className="add-error" role="alert">{error}</p>}
      </div>
      {children}
    </section>
  )
}
