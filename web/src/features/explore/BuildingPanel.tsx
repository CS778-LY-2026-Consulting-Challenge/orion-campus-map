import { useEffect, useRef } from 'react'
import { SaveToggle } from '../saved/SaveToggle'
import type { CampusBuilding } from '../../map/adapter'
import { useSharedFacilities } from '../places/sharedFacilities'
import type { BuildingData, MapSelection } from '../../shared/types'
import type { FilterChoice } from '../filter/filter'
import { ExploreCategories } from '../places/ExploreCategories'
import '../places/place-details.css'
import { BuildingInformation } from './BuildingInformation'
import { BuildingAbout } from './BuildingAbout'
import { Icon } from '../../shared/brand'
import './building-panel.css'
import '../route/route.css'

type Props = {
  building: CampusBuilding
  buildingData: BuildingData | null
  has3D: boolean
  choice: FilterChoice
  onChoiceChange: (choice: FilterChoice) => void
  onClose: () => void
  onOpen3D: () => void
  /** Opens a walking route to the building (#161). */
  onDirections: () => void
  /** Left out where the API takes no new facilities. */
  onAddFacility?: () => void
  onResultsChange?: (showing: boolean) => void
  guardianHidden?: boolean
  onToggleGuardian?: () => void
  onOpenPlace: (selection: NonNullable<MapSelection>, floorId: string, categoryKey: string) => void
}

export function BuildingPanel({ building, buildingData, has3D, choice, onChoiceChange, onClose, onOpen3D, onDirections, onAddFacility, onOpenPlace, guardianHidden, onToggleGuardian, onResultsChange }: Props) {
  const shared = useSharedFacilities(building.code)
  const rooms = buildingData?.rooms ?? []
  const dockRef = useRef<HTMLElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => { headingRef.current?.focus() }, [building.code])

  useEffect(() => {
    const dock = dockRef.current
    if (!dock) return
    const observer = new ResizeObserver(() => dock.style.setProperty('--explore-dock-height', `${dock.offsetHeight}px`))
    observer.observe(dock)
    return () => observer.disconnect()
  }, [])

  return (
    <section ref={dockRef} className="app-building-panel exploration-dock" aria-label={`${building.name} details`}
      onKeyDown={(event) => { if (event.key === 'Escape') onClose() }}>
      <span className="app-building-handle" aria-hidden="true" />
      <div className="app-building-heading">
        <div>
          <span className="app-building-eyebrow">Building · {building.code}</span>
          <h2 ref={headingRef} tabIndex={-1}>{building.name}</h2>
        </div>
        <div className="building-heading-actions"><SaveToggle place={{ kind: 'building', id: building.code, buildingCode: building.code, name: building.name }} />
        <BuildingInformation code={building.code} />
        <button type="button" className="app-building-close" aria-label="Close building details" onClick={onClose}>
          <Icon name="close" size={22} />
        </button></div>
      </div>
      <ExploreCategories choice={choice} onChoiceChange={onChoiceChange} facilities={shared.facilities} rooms={rooms} floors={buildingData?.floors ?? []} scope="building"
        onResultsChange={onResultsChange} guardianHidden={guardianHidden} onToggleGuardian={onToggleGuardian} onAddFacility={onAddFacility}
        status={shared.status} onRetry={shared.retry} onOpen={has3D ? onOpenPlace : undefined} />
      <div className="building-context-actions explore-dock-actions">
        {has3D && <button type="button" className="app-building-open" onClick={onOpen3D}>
          <Icon name="floors" size={20} />
          Explore building
        </button>}
        {has3D && onAddFacility && <button type="button" className="building-add-entry explore-primary-add" aria-label="Add facility" onClick={onAddFacility}><Icon name="add" size={18} /><span className="explore-add-full">Add facility</span><span className="explore-add-short">Add</span></button>}
        <button type="button" className="building-route-entry" onClick={onDirections}><Icon name="route" size={18} />Directions</button>
      </div>
      <details className="explore-about"><summary>About this building</summary><BuildingAbout code={building.code} /></details>
    </section>
  )
}
