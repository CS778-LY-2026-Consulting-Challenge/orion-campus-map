import type { ReactNode } from 'react'
import type { Facility, Floor, Room } from '../../shared/types'
import { canAddStudySpace } from '../../shared/placeEligibility'
import { summarizeFacilities } from './facilitySummary'
import { floorOverview } from './floorOverview'
import { FacilityCollection } from './FacilityCollection'
import type { FacilityLoadStatus } from './sharedFacilities'
import { OverviewSheet } from './OverviewSheet'
import { StateKey } from '../../map/floor3d/StateKey'

type Props = {
  floor: Floor
  floorInfo: ReactNode
  rooms: Room[]
  facilities: Facility[]
  highlightedIds: string[]
  status: FacilityLoadStatus
  onRetry: () => void
  onSelect: (id: string) => void
  onHighlight: (ids: string[]) => void
  onClose: () => void
  children: ReactNode
}

export function FloorOverviewSheet({ floor, floorInfo, rooms, facilities, highlightedIds, status, onRetry, onSelect, onHighlight, onClose, children }: Props) {
  const floorRooms = rooms.filter((room) => room.floorId === floor.id)
  const floorFacilities = facilities.filter((facility) => facility.floorId === floor.id)
  const studyRooms = floorRooms.filter(canAddStudySpace)
  const showCollection = status !== 'ready' || summarizeFacilities(floorFacilities, studyRooms).total > 0

  return <OverviewSheet label="Facilities on this floor" eyebrow="On this floor" title={`Floor ${floor.name}`}
    closeLabel="Close facilities" className="floor-overview-sheet" onClose={onClose} mapActions={children}>
    <p className="floor-overview-description">{floorOverview(floorRooms)}</p>
    {status === 'ready' && <div className="floor-overview-progress">{floorInfo}</div>}
    {showCollection && <FacilityCollection facilities={floorFacilities}
      studyRooms={studyRooms} rooms={floorRooms} highlightedIds={highlightedIds}
      status={status} onRetry={onRetry} onSelect={onSelect} onHighlight={onHighlight} />}
    <StateKey />
  </OverviewSheet>
}
