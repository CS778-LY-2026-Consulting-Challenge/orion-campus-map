import { useEffect, useRef, useState } from 'react'
import { AppShell } from './app/AppShell'
import { loadBuilding, loadCampusMap, type CampusMapData } from './map/adapter'
import { CampusMap, type CampusMapHandle } from './map/campus/CampusMap'
import { START_VIEW, type CampusView } from './map/campus/view'
import { Building3D } from './map/floor3d/Building3D'
import type { BuildingData, Facility, FacilityType } from './shared/types'

// The pilot building, Kate Edger Information Commons (#79): the only building
// with a 3D view in the MVP.
const WITH_3D = ['315']
const facilities: Facility[] = [] // #133 supplies validated seed facilities after #202.

function App() {
  const [campus, setCampus] = useState<CampusMapData | null>(null)
  const [campusError, setCampusError] = useState(false)
  // Where the outdoor map was, so back from 3D returns to the same place (#126).
  const [view, setView] = useState<CampusView>(START_VIEW)
  const mapRef = useRef<CampusMapHandle>(null)
  const [selectedBuildingCode, setSelectedBuildingCode] = useState<string | null>(null)
  const [showWelcome, setShowWelcome] = useState(true)
  // The building open in 3D, if any.
  const [open, setOpen] = useState<string | null>(null)
  const [building, setBuilding] = useState<BuildingData | null>(null)
  const [buildingError, setBuildingError] = useState(false)
  const [selectedType, setSelectedType] = useState<FacilityType | null>(null)
  const highlightedFacilityIds = selectedType === null ? []
    : facilities.filter((facility) => facility.type === selectedType).map((facility) => facility.id)
  const selectedBuilding = campus?.buildings.find((item) => item.code === selectedBuildingCode) ?? null

  useEffect(() => {
    const controller = new AbortController()
    loadCampusMap(controller.signal).then(setCampus, () => {
      if (!controller.signal.aborted) setCampusError(true)
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (open === null) return
    const controller = new AbortController()
    loadBuilding(open, controller.signal).then(setBuilding, () => {
      if (!controller.signal.aborted) setBuildingError(true)
    })
    return () => controller.abort()
  }, [open])

  const close3D = () => {
    setOpen(null)
    setBuilding(null)
    setBuildingError(false)
  }

  if (open !== null) {
    // While loading, and if loading fails, the way back stays on screen.
    if (buildingError || !building) {
      return (
        <div className="app-message">
          {buildingError
            ? <p role="alert">The building could not be loaded. Check your connection and try again.</p>
            : <p role="status">Loading the building…</p>}
          <button type="button" className="app-back" onClick={close3D}>Back to the campus map</button>
        </div>
      )
    }
    return (
      <Building3D
        building={building}
        facilities={facilities}
        highlightedFacilityIds={highlightedFacilityIds}
        // Room and facility cards (#124) and adding facilities (#168) come next.
        onSelect={() => {}}
        pickingLocation={false}
        onPickLocation={() => {}}
        onClose={close3D}
      />
    )
  }

  return (
    <AppShell buildings={campus?.buildings ?? []} loading={!campus && !campusError}
      selectedType={selectedType} onSelectType={setSelectedType}
      selectedBuilding={selectedBuilding} has3D={selectedBuildingCode !== null && WITH_3D.includes(selectedBuildingCode)}
      showWelcome={showWelcome} onDismissWelcome={() => setShowWelcome(false)}
      onCloseBuilding={() => setSelectedBuildingCode(null)}
      onOpen3D={() => {
        if (!selectedBuildingCode) return
        setView(mapRef.current?.getView() ?? { ...view, selectedCode: selectedBuildingCode })
        setOpen(selectedBuildingCode)
      }}>
      {campusError ? (
        <p role="alert" className="app-message">The campus map could not be loaded. Check your connection and reload the page.</p>
      ) : !campus ? (
        <p role="status" className="app-message">Loading the campus map…</p>
      ) : (
        <CampusMap
          ref={mapRef}
          buildings={campus.buildings}
          campuses={campus.campuses}
          view={view}
          selectedCode={selectedBuildingCode}
          onSelectBuilding={(code) => {
            setSelectedBuildingCode(code)
            if (code !== null) setShowWelcome(false)
          }}
        />
      )}
    </AppShell>
  )
}

export default App
