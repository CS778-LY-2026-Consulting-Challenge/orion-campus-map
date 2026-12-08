import type { ReactNode } from 'react'
import type { Facility, Floor, Room } from '../../shared/types'
import { Icon } from '../../shared/brand'
import { canAddStudySpace } from '../../shared/placeEligibility'
import { floorOverview } from './floorOverview'
import { FacilityCollection } from './FacilityCollection'
import type { FacilityLoadStatus } from './sharedFacilities'
import { OverviewSheet } from './OverviewSheet'

type Props = {
  floor: Floor
  floorInfo: ReactNode
  rooms: Room[]
  facilities: Facility[]
  highlightedIds: string[]
  status: FacilityLoadStatus
  onRetry: () => void
  onAddHere: () => void
  onSelect: (id: string) => void
  onHighlight: (ids: string[]) => void
  onClose: () => void
  children: ReactNode
}

export function FloorOverviewSheet({ floor, floorInfo, rooms, facilities, highlightedIds, status, onRetry, onAddHere, onSelect, onHighlight, onClose, children }: Props) {
  const floorRooms = rooms.filter((room) => room.floorId === floor.id)
  const footer = <footer className="floor-summary-actions">
    <button type="button" onClick={onAddHere}>
      <span className="floor-add-icon"><Icon name="add" size={18} /></span>
      <span>Add a facility</span><Icon name="back" className="room-facility-chevron" size={16} />
    </button>
  </footer>

  return <OverviewSheet label="Facilities on this floor" eyebrow="On this floor" title={`Floor ${floor.name}`}
    closeLabel="Close facilities" className="floor-overview-sheet" onClose={onClose} footer={footer} mapActions={children}>
    <p className="floor-overview-description">{floorOverview(floorRooms)}</p>
    {status === 'ready' && <div className="floor-overview-progress">{floorInfo}</div>}
    <FacilityCollection facilities={facilities.filter((facility) => facility.floorId === floor.id)}
      studyRooms={floorRooms.filter(canAddStudySpace)} highlightedIds={highlightedIds}
      status={status} onRetry={onRetry} onSelect={onSelect} onHighlight={onHighlight} />
  </OverviewSheet>
}
