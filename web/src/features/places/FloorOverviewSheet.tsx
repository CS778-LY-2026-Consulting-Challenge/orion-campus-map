import type { ReactNode, RefObject } from 'react'
import type { Facility, Floor, MapSelection, Room } from '../../shared/types'
import { ExploreCategories } from './ExploreCategories'
import type { FacilityLoadStatus } from './sharedFacilities'
import type { FilterChoice } from '../filter/filter'
import { OverviewSheet, type OverviewDisclosure } from './OverviewSheet'
import type { OverviewFocusRequest } from './overviewFocus'

type Props = {
  floor: Floor
  rooms: Room[]
  facilities: Facility[]
  status: FacilityLoadStatus
  onRetry: () => void
  onOpen: (selection: NonNullable<MapSelection>, floorId: string, categoryKey: string) => void
  onAdd?: () => void
  guardianHidden?: boolean
  onToggleGuardian?: () => void
  resultScrollRef?: RefObject<number>
  choice?: FilterChoice
  onChoiceChange?: (choice: FilterChoice) => void
  onResultsChange?: (showing: boolean) => void
  categoryKey?: string | null
  onCategoryChange?: (key: string | null) => void
  onHighlight: (ids: string[]) => void
  onClose: () => void
  children: ReactNode
  disclosure?: OverviewDisclosure
  restoreFocusRef?: OverviewFocusRequest
}

export function FloorOverviewSheet({ floor, rooms, facilities, status, onRetry, onOpen, onAdd, categoryKey, onCategoryChange, choice, onChoiceChange, onResultsChange, resultScrollRef, guardianHidden, onToggleGuardian, onHighlight, onClose, children, disclosure, restoreFocusRef }: Props) {
  const floorRooms = rooms.filter((room) => room.floorId === floor.id)
  const floorFacilities = facilities.filter((facility) => facility.floorId === floor.id)

  return <OverviewSheet label="Facilities on this floor" eyebrow="On this floor" title={`Floor ${floor.name}`}
    closeLabel="Close facilities" className="floor-overview-sheet explore-overview" onClose={onClose} disclosure={disclosure} restoreFocusRef={restoreFocusRef} focusKey={`floor:${floor.id}`} collapsedLabel={`Floor ${floor.name}`} mapActions={children}>
    <ExploreCategories facilities={floorFacilities} rooms={floorRooms} floors={[floor]} scope="floor"
      guardianHidden={guardianHidden} onToggleGuardian={onToggleGuardian} onAddFacility={onAdd}
      choice={choice} onChoiceChange={onChoiceChange} onResultsChange={onResultsChange}
      resultScrollRef={resultScrollRef} initialCategoryKey={categoryKey} onCategoryChange={onCategoryChange}
      status={status} onRetry={onRetry} onOpen={onOpen} onHighlight={onHighlight} restoreFocusRef={restoreFocusRef} focusKey={`floor:${floor.id}`} />
    <div className="explore-footer explore-floor-actions explore-dock-actions">{onAdd && <button type="button" className="explore-primary-add" aria-label="Add facility" onClick={onAdd}><span aria-hidden="true">＋</span><span className="explore-add-full">Add facility</span><span className="explore-add-short">Add</span></button>}
    </div>
  </OverviewSheet>
}
