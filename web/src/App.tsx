import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppShell } from './app/AppShell'
import { loadBuilding, loadCampusMap, type CampusMapData } from './map/adapter'
import { CampusMap, type CampusMapHandle } from './map/campus/CampusMap'
import { START_VIEW, type CampusView } from './map/campus/view'
import { Building3D } from './map/floor3d/Building3D'
import { demoFacilitiesFor } from './features/places/demoFacilities'
import { resolvePlaceDetails, type PlaceDetails } from './features/places/placeDetails'
import { PlaceDetailsSheet } from './features/places/PlaceDetailsSheet'
import type { BuildingData, FacilityType, MapSelection } from './shared/types'

// The pilot building, Kate Edger Information Commons (#79): the only building
// with a 3D view in the MVP.
const WITH_3D = ['315']

function App() {
  const [campus, setCampus] = useState<CampusMapData | null>(null)
  const [campusError, setCampusError] = useState(false)
  // Where the outdoor map was, so back from 3D returns to the same place (#126).
  const [view, setView] = useState<CampusView>(START_VIEW)
  const mapRef = useRef<CampusMapHandle>(null!)
  const [selectedBuildingCode, setSelectedBuildingCode] = useState<string | null>(null)
  const [showWelcome, setShowWelcome] = useState(true)
  // The building open in 3D, if any.
  const [open, setOpen] = useState<string | null>(null)
  const [building, setBuilding] = useState<BuildingData | null>(null)
  const [buildingError, setBuildingError] = useState(false)
  const [place, setPlace] = useState<{ details: PlaceDetails; showDetails: boolean } | null>(null)
  const [selectedType, setSelectedType] = useState<FacilityType | null>(null)
  const facilities = useMemo(() => building ? demoFacilitiesFor(building) : [], [building])
  const highlightedFacilityIds = useMemo(() => selectedType === null ? []
    : facilities.filter((facility) => facility.type === selectedType).map((facility) => facility.id), [facilities, selectedType])
  const selectedBuilding = campus?.buildings.find((item) => item.code === selectedBuildingCode) ?? null
  const selectBuilding = useCallback((code: string | null) => {
    setSelectedBuildingCode(code)
    if (code !== null) setShowWelcome(false)
  }, [])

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
    setPlace(null)
  }

  if (open !== null) {
    // While loading, and if loading fails, the way back stays on screen.
    if (buildingError || !building) {
      return (
        <div className="app-message">
          {buildingError
            ? <p role="alert">The building could not be loaded. Check your connection and try again.</p>
            : <p role="status">Loading the building…</p>}
          <button type="button" className="app-back" autoFocus onClick={close3D}>Back to the campus map</button>
        </div>
      )
    }
    const selectPlace = (selection: MapSelection) => {
      setPlace(selection === null ? null : {
        details: resolvePlaceDetails(selection, building, facilities), showDetails: true,
      })
    }
    const selected = place && { kind: place.details.kind, id: place.details.item.id }
    return (
      <div className="indoor-view">
        <Building3D
          building={building}
          facilities={facilities}
          selected={selected}
          highlightedFacilityIds={highlightedFacilityIds}
          onSelect={selectPlace}
          pickingLocation={false}
          onPickLocation={() => {}}
          onClose={close3D}
        />
        {place?.showDetails && (
          <PlaceDetailsSheet key={`${place.details.kind}:${place.details.item.id}`}
            details={place.details} building={building.building}
            onClose={() => setPlace({ ...place, showDetails: false })} />
        )}
      </div>
    )
  }

  return (
    <AppShell buildings={campus?.buildings ?? []} loading={!campus && !campusError}
      selectedType={selectedType} onSelectType={setSelectedType}
      selectedBuilding={selectedBuilding} has3D={selectedBuildingCode !== null && WITH_3D.includes(selectedBuildingCode)}
      showWelcome={showWelcome} onDismissWelcome={() => setShowWelcome(false)}
      onCloseBuilding={() => setSelectedBuildingCode(null)}
      onOpen3D={(code) => {
        setView(mapRef.current.getView())
        setOpen(code)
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
          onSelectBuilding={selectBuilding}
        />
      )}
    </AppShell>
  )
}

export default App
