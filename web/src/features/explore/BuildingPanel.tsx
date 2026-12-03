import { useEffect, useRef } from 'react'
import type { CampusBuilding } from '../../map/adapter'
import { Icon } from '../../shared/brand'
import './building-panel.css'

type Props = {
  building: CampusBuilding
  has3D: boolean
  onClose: () => void
  onOpen3D: () => void
}

export function BuildingPanel({ building, has3D, onClose, onOpen3D }: Props) {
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
      {has3D && (
        <button type="button" className="app-building-open" onClick={onOpen3D}>
          <Icon name="floors" size={20} />
          View floors in 3D
        </button>
      )}
    </section>
  )
}
