import type { ReactNode } from 'react'
import type { BuildingData, Facility } from '../../shared/types'
import { BuildingAbout } from '../explore/BuildingAbout'
import { FacilityCollection } from './FacilityCollection'
import type { FacilityLoadStatus } from './sharedFacilities'
import { OverviewSheet } from './OverviewSheet'
import '../explore/building-panel.css'

type Props = {
  building: BuildingData
  facilities: Facility[]
  highlightedIds: string[]
  status: FacilityLoadStatus
  onRetry: () => void
  onHighlight: (ids: string[]) => void
  onClose: () => void
  children: ReactNode
}

export function BuildingOverviewSheet({ building, facilities, highlightedIds, status, onRetry, onHighlight, onClose, children }: Props) {
  return <OverviewSheet label="Building overview" eyebrow={`Building · ${building.building.code}`}
    title={building.building.name} closeLabel="Close building overview" className="building-overview-sheet"
    onClose={onClose} mapActions={children}>
    <BuildingAbout code={building.building.code} />
    <div className="building-facility-summary">
      <span className="building-summary-scope">Across this building</span>
      <FacilityCollection facilities={facilities}
        mapRooms={building.rooms} rooms={building.rooms} highlightedIds={highlightedIds}
        status={status} onRetry={onRetry} onSelect={() => {}} onHighlight={onHighlight} />
    </div>
  </OverviewSheet>
}
