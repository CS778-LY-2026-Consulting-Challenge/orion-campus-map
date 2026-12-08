import { useEffect, useRef } from 'react'
import type { CampusBuilding } from '../../map/adapter'
import { useSharedFacilities } from '../places/sharedFacilities'
import type { BuildingData } from '../../shared/types'
import { FacilityCollection } from '../places/FacilityCollection'
import '../places/place-details.css'
import { BuildingAbout } from './BuildingAbout'
import { Icon } from '../../shared/brand'
import './building-panel.css'

type Props = {
  building: CampusBuilding
  buildingData: BuildingData | null
  has3D: boolean
  onClose: () => void
  onOpen3D: () => void
  /** Left out where the API takes no new facilities. */
  onAddFacility?: () => void
  onHighlightFacilities: (ids: string[], floorId: string | null) => void
}

export function BuildingPanel({ building, buildingData, has3D, onClose, onOpen3D, onAddFacility, onHighlightFacilities }: Props) {
  const shared = useSharedFacilities(building.code)
  const rooms = buildingData?.rooms ?? []
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => { headingRef.current?.focus() }, [building.code])

  return (
    <section className="app-building-panel" aria-label={`${building.name} details`}
      onKeyDown={(event) => { if (event.key === 'Escape') onClose() }}>
      <span className="app-building-handle" aria-hidden="true" />
      <div className="app-building-heading">
        <div>
          <span className="app-building-eyebrow">Building · {building.code}</span>
          <h2 ref={headingRef} tabIndex={-1}>{building.name}</h2>
        </div>
        <button type="button" className="app-building-close" aria-label="Close building details" onClick={onClose}>
          <Icon name="close" size={22} />
        </button>
      </div>
      <BuildingAbout code={building.code} />
      <div className="building-facility-summary">
        <span className="building-summary-scope">Across this building</span>
        <FacilityCollection mapRooms={rooms} rooms={rooms} facilities={shared.facilities}
          status={shared.status} onRetry={shared.retry} highlightedIds={[]} onSelect={() => {}}
          onHighlight={has3D ? (ids) => {
            const floorId = shared.facilities.find((facility) => ids.includes(facility.id))?.floorId
              ?? rooms.find((room) => ids.includes(room.id))?.floorId ?? null
            onHighlightFacilities(ids, floorId)
          } : undefined} />
      </div>
      {has3D && (<div className="building-context-actions">
        <button type="button" className="app-building-open" onClick={onOpen3D}>
          <Icon name="floors" size={20} />
          View in 3D
        </button>
        {onAddFacility && <button type="button" className="building-add-entry" onClick={onAddFacility}><Icon name="add" size={18} /><span>Add facility</span></button>}
      </div>)}
    </section>
  )
}
