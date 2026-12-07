import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppShell } from './app/AppShell'
import { BuildingTransition } from './app/BuildingTransition'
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
const PILOT_BUILDING_CODE = '315'

function App() {
  const [campus, setCampus] = useState<CampusMapData | null>(null)
  const [campusError, setCampusError] = useState(false)
  // Where the outdoor map was, so back from 3D returns to the same place (#126).
  const [view, setView] = useState<CampusView>(START_VIEW)
  const mapRef = useRef<CampusMapHandle>(null)
  const openingFocus = useRef<HTMLElement | null>(null)
  const [selectedBuildingCode, setSelectedBuildingCode] = useState<string | null>(null)
  const [showWelcome, setShowWelcome] = useState(true)
  // The building open in 3D, if any.
  const [open, setOpen] = useState<string | null>(null)
  const [building, setBuilding] = useState<BuildingData | null>(null)
  const [buildingError, setBuildingError] = useState(false)
  const [entryStage, setEntryStage] = useState<'preparing' | 'revealing' | 'visible'>('preparing')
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
  const openBuilding3D = useCallback((code: string) => {
    if (code !== PILOT_BUILDING_CODE || !mapRef.current) return
    const active = document.activeElement
    openingFocus.current = active instanceof HTMLElement ? active : null
    setView(mapRef.current.getView())
    selectBuilding(code)
    setOpen(code)
  }, [selectBuilding])
  const revealBuilding = useCallback(() => setEntryStage('revealing'), [])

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
    loadBuilding(open, controller.signal).then((data) => {
      if (!controller.signal.aborted) setBuilding(data)
    }, () => {
      if (!controller.signal.aborted) setBuildingError(true)
    })
    return () => controller.abort()
  }, [open])

  useEffect(() => {
    if (open !== null) return
    if (openingFocus.current?.isConnected) openingFocus.current.focus()
    openingFocus.current = null
  }, [open])

  const close3D = () => {
    setOpen(null)
    setBuilding(null)
    setBuildingError(false)
    setEntryStage('preparing')
    setPlace(null)
  }

  const selected: MapSelection = place && { kind: place.details.kind, id: place.details.item.id }

  return (
    <>
      {entryStage !== 'visible' && (
        <div className="campus-stage" inert={open !== null}>
          <AppShell buildings={campus?.buildings ?? []} loading={!campus && !campusError}
            selectedType={selectedType} onSelectType={setSelectedType}
            selectedBuilding={selectedBuilding} has3D={selectedBuildingCode === PILOT_BUILDING_CODE}
            showWelcome={showWelcome} onDismissWelcome={() => setShowWelcome(false)}
            onCloseBuilding={() => setSelectedBuildingCode(null)}
            onOpen3D={openBuilding3D}>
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
                buildingWith3D={PILOT_BUILDING_CODE}
                onSelectBuilding={selectBuilding}
                onOpenBuilding3D={openBuilding3D}
              />
            )}
          </AppShell>
        </div>
      )}
      {open !== null && building && (
        <div className="indoor-stage indoor-view" data-entry-stage={entryStage} inert={entryStage === 'preparing'}
          onAnimationEnd={(event) => {
            // Once the 3D map covers the old view, release the outdoor map's renderer.
            if (event.target === event.currentTarget && entryStage === 'revealing') setEntryStage('visible')
          }}>
          <Building3D
            building={building}
            facilities={facilities}
            selected={selected}
            highlightedFacilityIds={highlightedFacilityIds}
            onSelect={(selection) => setPlace(selection === null ? null : {
              details: resolvePlaceDetails(selection, building, facilities), showDetails: true,
            })}
            pickingLocation={false}
            onPickLocation={() => {}}
            onReady={revealBuilding}
            onClose={close3D}
            renderPlaceDetails={(mapActions) => place?.showDetails && (
              <PlaceDetailsSheet key={`${place.details.kind}:${place.details.item.id}`}
                details={place.details} building={building.building}
                onClose={() => setPlace({ ...place, showDetails: false })}>
                {mapActions}
              </PlaceDetailsSheet>
            )}
          />
        </div>
      )}
      {open !== null && entryStage !== 'visible' && (
        <BuildingTransition failed={buildingError} revealing={entryStage === 'revealing'} onBack={close3D} />
      )}
    </>
  )
}

export default App
