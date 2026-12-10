import type { ReactNode, RefObject } from 'react'
import type { BuildingData, Facility, MapSelection } from '../../shared/types'
import { BuildingInformation } from '../explore/BuildingInformation'
import { BuildingAbout } from '../explore/BuildingAbout'
import { ExploreCategories } from './ExploreCategories'
import type { FacilityLoadStatus } from './sharedFacilities'
import type { FilterChoice } from '../filter/filter'
import { OverviewSheet, type OverviewDisclosure } from './OverviewSheet'
import '../explore/building-panel.css'

type Props = {
  building: BuildingData
  facilities: Facility[]
  status: FacilityLoadStatus
  onRetry: () => void
  onHighlight: (ids: string[]) => void
  onOpen: (selection: NonNullable<MapSelection>, floorId: string, categoryKey: string) => void
  onExplore: () => void
  onAdd?: () => void
  guardianHidden?: boolean
  onToggleGuardian?: () => void
  resultScrollRef?: RefObject<number>
  choice?: FilterChoice
  onChoiceChange?: (choice: FilterChoice) => void
  onResultsChange?: (showing: boolean) => void
  categoryKey?: string | null
  onCategoryChange?: (key: string | null) => void
  onClose: () => void
  children: ReactNode
  disclosure?: OverviewDisclosure
}

export function BuildingOverviewSheet({ building, facilities, status, onRetry, onHighlight, onOpen, onExplore, onAdd, categoryKey, onCategoryChange, choice, onChoiceChange, onResultsChange, resultScrollRef, guardianHidden, onToggleGuardian, onClose, children, disclosure }: Props) {
  return <OverviewSheet label="Building overview" eyebrow={`Building · ${building.building.code}`}
    title={building.building.name} closeLabel="Close building overview" className="building-overview-sheet explore-overview"
    onClose={onClose} disclosure={disclosure} collapsedLabel={`Building ${building.building.code}`} headingAccessory={<BuildingInformation code={building.building.code} />} mapActions={children}>
    <ExploreCategories facilities={facilities} rooms={building.rooms} floors={building.floors} scope="building"
      guardianHidden={guardianHidden} onToggleGuardian={onToggleGuardian} onAddFacility={onAdd}
      choice={choice} onChoiceChange={onChoiceChange} onResultsChange={onResultsChange}
      resultScrollRef={resultScrollRef} initialCategoryKey={categoryKey} onCategoryChange={onCategoryChange}
      status={status} onRetry={onRetry} onOpen={onOpen} onHighlight={onHighlight} />
    <div className="explore-footer explore-dock-actions"><button type="button" className="explore-secondary" onClick={onExplore}>Explore floors →</button>
      {onAdd && <button type="button" className="explore-primary-add" aria-label="Add facility" onClick={onAdd}><span aria-hidden="true">＋</span><span className="explore-add-full">Add facility</span><span className="explore-add-short">Add</span></button>}
      <details className="explore-about"><summary>About</summary><BuildingAbout code={building.building.code} /></details>
    </div>
  </OverviewSheet>
}
