// Adding a facility, first step (#168): where it is. While this sheet is open
// the 3D view picks a location on the floor, and the sheet says which floor and
// room. Choosing the type and saving come with the add form (#150), which takes
// over from here. Nothing is saved yet.
import { useEffect, useRef, type ReactNode } from 'react'
import { Icon } from '../../shared/brand'
import type { BuildingData, PickedLocation } from '../../shared/types'
import { describeLocation } from './location'
import '../places/place-details.css'
import './add.css'

type Props = {
  building: BuildingData
  location: PickedLocation | null
  onClose: () => void
  /** The map actions, which sit beside the sheet on phones. */
  children?: ReactNode
}

export function AddLocationSheet({ building, location, onClose, children }: Props) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => { headingRef.current?.focus() }, [])

  return (
    <section className="place-sheet add-sheet" aria-label="Add a facility"
      onKeyDown={(event) => {
        // The 3D map listens on the window. Keep its shortcuts out of the sheet.
        event.stopPropagation()
        if (event.key === 'Escape') {
          event.preventDefault()
          onClose()
        }
      }}>
      <header className="place-sheet-heading">
        <div><span className="place-sheet-eyebrow">Add a facility</span><h2 ref={headingRef} tabIndex={-1}>Set the location</h2></div>
        <button type="button" className="place-sheet-close" aria-label="Close Add a facility" onClick={onClose}><Icon name="close" size={22} /></button>
      </header>
      <div className="place-sheet-scroll">
        <p className="add-sheet-location" role="status">
          <Icon name="present" size={18} />
          {location ? describeLocation(building, location) : 'Go into a floor, then tap where the facility is.'}
        </p>
        <p className="add-sheet-note">Choosing the type and saving are coming soon. Nothing is saved yet.</p>
      </div>
      {children}
    </section>
  )
}
