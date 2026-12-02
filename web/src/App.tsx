import { useEffect, useState } from 'react'
import { loadBuilding } from './map/adapter'
import { Building3D } from './map/floor3d/Building3D'
import type { BuildingData } from './shared/types'

// The pilot building, Kate Edger Information Commons (#79).
const PILOT_BUILDING = '315'

function App() {
  const [building, setBuilding] = useState<BuildingData | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    loadBuilding(PILOT_BUILDING, controller.signal).then(setBuilding, () => {
      if (!controller.signal.aborted) setError(true)
    })
    return () => controller.abort()
  }, [])

  if (error) return <p role="alert" className="app-message">The building map could not be loaded. Check your connection and reload the page.</p>
  if (!building) return <p role="status" className="app-message">Loading the building…</p>
  return (
    <Building3D
      building={building}
      facilities={[]}
      highlightedFacilityIds={[]}
      // Room and facility cards (#124) and adding facilities (#168) come next.
      onSelect={() => {}}
      pickingLocation={false}
      onPickLocation={() => {}}
    />
  )
}

export default App
