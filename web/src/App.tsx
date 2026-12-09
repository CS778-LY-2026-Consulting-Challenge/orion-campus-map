import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AppShell } from './app/AppShell'
import { BuildingTransition } from './app/BuildingTransition'
import { rememberWelcomeClosed, welcomeClosed } from './app/welcome'
import { loadBuilding, loadCampusMap, type CampusMapData } from './map/adapter'
import { CampusMap, type CampusMapHandle } from './map/campus/CampusMap'
import { START_VIEW, type CampusView } from './map/campus/view'
import { Building3D } from './map/floor3d/Building3D'
import { resolvePlaceDetails } from './features/places/placeDetails'
import { useSharedFacilities } from './features/places/sharedFacilities'
import { BuildingOverviewSheet } from './features/places/BuildingOverviewSheet'
import { useFacilityHighlighting } from './features/places/useFacilityHighlighting'
import { exploreCategories } from './features/places/exploreDestinations'
import { FloorOverviewSheet } from './features/places/FloorOverviewSheet'
import { PlaceDetailsSheet } from './features/places/PlaceDetailsSheet'
import { guardianHidden, rememberGuardianHidden } from './features/progress/progress'
import { NO_FILTER, chosenCount, filterPlaces, type FilterChoice, type PlaceResult } from './features/filter/filter'
import { FilterSheet } from './features/filter/FilterSheet'
import { useAddFacilityFlow } from './features/add/useAddFacilityFlow'
import { AddLocationSheet, type AddEntry } from './features/add/AddLocationSheet'
import { ContributionCelebration } from './features/contributions/ContributionCelebration'
import { EditFacilitySheet } from './features/places/EditFacilitySheet'
import type { BuildingData, MapSelection, PickedLocation } from './shared/types'

// The pilot building, Kate Edger Information Commons (#79): the MVP's 3D
// building, and the one whose rooms search can find.
const PILOT_BUILDING_CODE = '315'
/** Buildings that open in 3D: the pilot, and three more showing the diorama's style presets. */
const BUILDINGS_IN_3D: ReadonlySet<string> = new Set([PILOT_BUILDING_CODE, '105', '109', '311'])
/**
 * Buildings whose floors the API takes new facilities on (ShownFloors in
 * api/Orion.Api/appsettings.json). Kept apart from the buildings that open in
 * 3D, so a building shown only in 3D never offers an addition that fails (#246).
 */
const BUILDINGS_TAKING_ADDITIONS: ReadonlySet<string> = new Set([PILOT_BUILDING_CODE])
type ExploreOrigin = { scope: 'building'; floorId: null } | { scope: 'floor'; floorId: string }

function App() {
  const [campus, setCampus] = useState<CampusMapData | null>(null)
  const [campusError, setCampusError] = useState(false)
  // The pilot building's rooms, loaded after the campus for room-code search (#159).
  const [pilot, setPilot] = useState<BuildingData | null>(null)
  const [pilotFailed, setPilotFailed] = useState(false)
  // A room found by search, opened once its building has loaded.
  const pendingRoom = useRef<string | null>(null)
  // Where the outdoor map was, so back from 3D returns to the same place (#126).
  const [view, setView] = useState<CampusView>(START_VIEW)
  const mapRef = useRef<CampusMapHandle>(null)
  const openingFocus = useRef<HTMLElement | null>(null)
  const [selectedBuildingCode, setSelectedBuildingCode] = useState<string | null>(null)
  const [showWelcome, setShowWelcome] = useState(() => !welcomeClosed())
  // The building open in 3D, if any.
  const [open, setOpen] = useState<string | null>(null)
  const [building, setBuilding] = useState<BuildingData | null>(null)
  const [buildingError, setBuildingError] = useState(false)
  const [entryStage, setEntryStage] = useState<'preparing' | 'revealing' | 'visible'>('preparing')
  // The selected place. Its card reads the current facilities, so a save or a
  // refresh (#146, #147) shows while the card is open.
  const [place, setPlace] = useState<{ selection: NonNullable<MapSelection>; showDetails: boolean } | null>(null)
  const shared = useSharedFacilities(building?.building.id ?? null)
  // The saved facilities of the open building. Floor progress (#179) and the
  // filter read this list, so they follow each added facility and each state change.
  const facilities = shared.facilities
  const details = place && building && resolvePlaceDetails(place.selection, building, facilities)
  const showingDetails = details !== null && place?.showDetails === true
  // A short thanks after a facility is added, moved or removed.
  const [notice, setNotice] = useState<string | null>(null)
  const [celebration, setCelebration] = useState<{ id: number; kind: 'added' | 'updated' } | null>(null)
  const celebrationId = useRef(0)
  const finishCelebration = useCallback(() => setCelebration(null), [])
  const celebrate = (kind: 'added' | 'updated') => {
    celebrationId.current += 1
    setCelebration({ id: celebrationId.current, kind })
    setNotice(null)
  }
  useEffect(() => {
    if (notice === null) return
    const timer = window.setTimeout(() => setNotice(null), 4500)
    return () => window.clearTimeout(timer)
  }, [notice])
  // An edit keeps its quantity draft while the map can pick a corrected location.
  const [editing, setEditing] = useState<{ facilityId: string; location: PickedLocation | null; locked: boolean; picking: boolean } | null>(null)
  // Gone if someone else removed it meanwhile; editing then stops.
  const editingFacility = editing && facilities.find((facility) => facility.id === editing.facilityId)
  const isEditing = Boolean(editingFacility)
  // The filter (#160): rooms and facility types, chosen on the campus map or in 3D.
  const [filter, setFilter] = useState<FilterChoice>(NO_FILTER)
  const filterCount = chosenCount(filter)
  const [filterOpen, setFilterOpen] = useState(false)
  const [hideGuardian, setHideGuardian] = useState(() => guardianHidden())
  const toggleGuardian = () => { rememberGuardianHidden(!hideGuardian); setHideGuardian(!hideGuardian) }
  // Both entry paths share the same location and confirmation card.
  const { adding, entry: addEntry, location: picked, locked: addLocked,
    start: startAddFlow, close: closeAdding, setType: setAddType, pick: setPicked, setLocked: setAddLocked } = useAddFacilityFlow()
  const [requestedFloorId, setRequestedFloorId] = useState<string | null>(null)
  const [returnRoom, setReturnRoom] = useState<NonNullable<MapSelection> | null>(null)
  const results = useMemo(() => building ? filterPlaces(building, facilities, filter) : [], [building, facilities, filter])
  const { categoryHighlights, setCategoryHighlights, highlightedFacilityIds, highlightedRoomIds, matchCounts } =
    useFacilityHighlighting(building, facilities, results, filterCount > 0)
  const selectedBuilding = campus?.buildings.find((item) => item.code === selectedBuildingCode) ?? null
  const selectBuilding = useCallback((code: string | null) => {
    setSelectedBuildingCode(code)
    if (code !== null) setShowWelcome(false)
  }, [])
  const openBuilding3D = useCallback((code: string) => {
    if (!BUILDINGS_IN_3D.has(code) || !mapRef.current) return
    const active = document.activeElement
    openingFocus.current = active instanceof HTMLElement ? active : null
    setView(mapRef.current.getView())
    selectBuilding(code)
    // Choices made on the campus map show their results once inside (#160).
    setFilterOpen(filterCount > 0)
    setOpen(code)
  }, [selectBuilding, filterCount])
  const revealBuilding = useCallback(() => setEntryStage('revealing'), [])
  const showBuildingError = useCallback(() => setBuildingError(true), [])

  useEffect(() => {
    const controller = new AbortController()
    loadCampusMap(controller.signal).then(setCampus, () => {
      if (!controller.signal.aborted) setCampusError(true)
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!campus) return
    const controller = new AbortController()
    loadBuilding(PILOT_BUILDING_CODE, controller.signal).then(setPilot, () => {
      if (!controller.signal.aborted) setPilotFailed(true)
    })
    return () => controller.abort()
  }, [campus])

  useEffect(() => {
    if (open === null) return
    const controller = new AbortController()
    loadBuilding(open, controller.signal).then((data) => {
      if (controller.signal.aborted) return
      setBuilding(data)
      // The pilot's rooms also serve room search, even if the first load for search failed.
      if (open === PILOT_BUILDING_CODE) {
        setPilot(data)
        setPilotFailed(false)
      }
      // A room found by search (#159) opens on its floor, selected, with its card.
      const roomId = pendingRoom.current
      pendingRoom.current = null
      if (roomId !== null) setPlace({ selection: { kind: 'room', id: roomId }, showDetails: true })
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

  const canAddHere = open !== null && BUILDINGS_TAKING_ADDITIONS.has(open)
  const startAdding = (location: PickedLocation | null, entry: AddEntry, origin: ExploreOrigin | null = null) => {
    if (origin) setExploreReturn(origin)
    else clearExploreContext()
    setReturnRoom(null)
    setNotice(null)
    setEditing(null)
    setCategoryHighlights([])
    startAddFlow(location, entry)
    setFilterOpen(false)
    setPlace(null)
  }
  const close3D = () => {
    setBuildingOverviewRequest(0)
    setExploreReturn(null)
    setExploreCategoryKey(null)
    exploreScroll.current = 0
    pendingRoom.current = null
    setReturnRoom(null)
    setCategoryHighlights([])
    setRequestedFloorId(null)
    setOpen(null)
    setCelebration(null)
    setBuilding(null)
    setBuildingError(false)
    setEntryStage('preparing')
    setPlace(null)
    setFilterOpen(false)
    closeAdding()
    setEditing(null)
  }

  const exploreScroll = useRef(0)
  const [exploreCategoryKey, setExploreCategoryKey] = useState<string | null>(null)
  const [exploreReturn, setExploreReturn] = useState<ExploreOrigin | null>(null)
  const [buildingOverviewRequest, setBuildingOverviewRequest] = useState(0)
  const clearExploreContext = () => {
    setExploreReturn(null)
    setExploreCategoryKey(null)
    exploreScroll.current = 0
  }
  const browseBuilding3D = (code: string) => {
    clearExploreContext()
    openBuilding3D(code)
  }
  const returnToExplore = () => {
    setPlace(null)
    setReturnRoom(null)
    if (building && exploreReturn) {
      const items = exploreReturn.scope === 'floor' ? facilities.filter(item => item.floorId === exploreReturn.floorId) : facilities
      const rooms = exploreReturn.scope === 'floor' ? building.rooms.filter(room => room.floorId === exploreReturn.floorId) : building.rooms
      const category = exploreCategories(items, rooms).find(category => `${category.group}:${category.key}` === exploreCategoryKey)
      setCategoryHighlights(category?.ids ?? [])
    }
    if (exploreReturn?.scope === 'building') setBuildingOverviewRequest(value => value + 1)
    else if (exploreReturn?.floorId) setRequestedFloorId(exploreReturn.floorId)
    setExploreReturn(null)
  }
  const openExplorePlace = (selection: NonNullable<MapSelection>) => {
    setCategoryHighlights([])
    setRequestedFloorId(null)
    setReturnRoom(null)
    setPlace({ selection, showDetails: true })
  }

  const openResult = (result: PlaceResult) => {
    clearExploreContext()
    setReturnRoom(null)
    setCategoryHighlights([])
    const selection = result.roomId !== null ? { kind: 'room' as const, id: result.roomId } : { kind: 'facility' as const, id: result.facilityId ?? '' }
    setPlace({ selection, showDetails: true })
  }

  const selected: MapSelection = details && place && place.selection

  return (
    <>
      {entryStage !== 'visible' && (
        <div className="campus-stage" inert={open !== null}>
          <AppShell guardianHidden={hideGuardian} onToggleGuardian={toggleGuardian} buildings={campus?.buildings ?? []} loading={!campus && !campusError}
            filter={filter} onChangeFilter={setFilter}
            selectedBuilding={selectedBuilding} has3D={selectedBuildingCode !== null && BUILDINGS_IN_3D.has(selectedBuildingCode)}
            canAdd={selectedBuildingCode !== null && BUILDINGS_TAKING_ADDITIONS.has(selectedBuildingCode)}
            showWelcome={showWelcome} onDismissWelcome={() => {
              rememberWelcomeClosed()
              setShowWelcome(false)
            }}
            onBrowseFacilities={() => { closeAdding(); browseBuilding3D(PILOT_BUILDING_CODE) }}
            onCloseBuilding={() => setSelectedBuildingCode(null)}
            onOpenBuildingPlace={(code, selection, _floorId, categoryKey) => {
              setExploreCategoryKey(categoryKey)
              setExploreReturn({ scope: 'building', floorId: null })
              openBuilding3D(code)
              setFilterOpen(false)
              openExplorePlace(selection)
            }}
            onAddFacility={(code) => { openBuilding3D(code); startAdding(null, 'pick', { scope: 'building', floorId: null }) }}
            onOpen3D={browseBuilding3D}
            onSearchBuilding={(code) => { selectBuilding(code); mapRef.current?.focusBuilding(code) }}
            pilot={pilot} pilotFailed={pilotFailed}
            onOpenRoom={(roomId) => {
              clearExploreContext()
              pendingRoom.current = roomId
              openBuilding3D(PILOT_BUILDING_CODE)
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
                buildingsWith3D={BUILDINGS_IN_3D}
                onSelectBuilding={selectBuilding}
                onOpenBuilding3D={browseBuilding3D}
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
            requestedFloorId={requestedFloorId}
            buildingOverviewRequest={buildingOverviewRequest}
            facilityTaskOpen={isEditing || showingDetails}
            overviewObscured={adding || isEditing || showingDetails || filterOpen}
            onShowOverview={() => {
              clearExploreContext()
              setCategoryHighlights([])
              closeAdding()
              setEditing(null)
              setPlace(null)
              setReturnRoom(null)
              setFilterOpen(false)
            }}
            highlightedFacilityIds={highlightedFacilityIds}
            onSelect={(selection) => {
              // Floor navigation clears the old editor, except while choosing
              // a new location: that floor change belongs to the same draft.
              setEditing((current) => current?.picking && selection === null ? current : null)
              setReturnRoom(categoryHighlights.length && place?.selection.kind === 'room' ? place.selection : null)
              if (selection !== null) {
                clearExploreContext()
                setCategoryHighlights([])
              } else if (!adding && !editing?.picking) setExploreReturn(null)
              setPlace(selection === null ? null : { selection, showDetails: true })
            }}
            pickingLocation={adding || (isEditing && editing?.picking === true)}
            pickedLocation={editing && isEditing ? editing.picking ? editing.location : null : picked}
            pickLabel={isEditing ? 'New position' : undefined}
            interactionLocked={addLocked || (isEditing && editing?.locked === true)}
            onPickLocation={(location) => {
              if (isEditing) {
                setEditing((current) => current && current.picking && !current.locked ? { ...current, location } : current)
                return
              }
              if (addLocked) return
              if (location && !adding) {
                if (canAddHere) startAdding(location, 'pick')
              } else setPicked(location)
            }}
            addOpen={adding || isEditing}
            onAddFacility={canAddHere ? () => startAdding(null, 'pick') : undefined}
            onReady={revealBuilding}
            onError={showBuildingError}
            onClose={close3D}
            matchCounts={matchCounts}
            highlightedRoomIds={highlightedRoomIds}
            filterCount={filterCount}
            filterOpen={filterOpen && !showingDetails && !adding}
            onFilter={() => {
              clearExploreContext()
              setCategoryHighlights([])
              setReturnRoom(null)
              // The button opens and closes the filter; it also brings it back over a place card.
              if (filterOpen && !showingDetails) {
                setFilterOpen(false)
                return
              }
              setFilterOpen(true)
              closeAdding()
              setEditing(null)
              setPlace((p) => p && { ...p, showDetails: false })
            }}
            renderBuildingSummary={(dismiss, mapActions, enterBuilding) => <BuildingOverviewSheet guardianHidden={hideGuardian} onToggleGuardian={toggleGuardian}
              building={building} facilities={facilities}
              status={shared.status} onRetry={shared.retry} onHighlight={setCategoryHighlights} onOpen={(selection, _floorId, categoryKey) => { setExploreCategoryKey(categoryKey); setExploreReturn({ scope: 'building', floorId: null }); openExplorePlace(selection) }}
              resultScrollRef={exploreScroll} categoryKey={exploreCategoryKey} onCategoryChange={key => { exploreScroll.current = 0; setExploreCategoryKey(key) }}
              onAdd={canAddHere ? () => { enterBuilding(); startAdding(null, 'pick', { scope: 'building', floorId: null }) } : undefined} onExplore={enterBuilding} onClose={dismiss}>{mapActions}</BuildingOverviewSheet>}
            renderFloorSummary={(floor, enterFloor, dismiss, mapActions) => <FloorOverviewSheet guardianHidden={hideGuardian} onToggleGuardian={toggleGuardian} key={floor.id}
              floor={floor} rooms={building.rooms} facilities={facilities}
              status={shared.status} onRetry={shared.retry}
              onOpen={(selection, _floorId, categoryKey) => { enterFloor(); setExploreCategoryKey(categoryKey); setExploreReturn({ scope: 'floor', floorId: floor.id }); openExplorePlace(selection) }}
              resultScrollRef={exploreScroll} categoryKey={exploreCategoryKey} onCategoryChange={key => { exploreScroll.current = 0; setExploreCategoryKey(key) }}
              onAdd={canAddHere ? () => { enterFloor(); startAdding(null, 'pick', { scope: 'floor', floorId: floor.id }) } : undefined}
              onHighlight={setCategoryHighlights} onClose={dismiss}
              >{mapActions}</FloorOverviewSheet>}
            renderPlaceDetails={(mapActions) => editing && editingFacility ? (
              <EditFacilitySheet key={editingFacility.id} building={building} facility={editingFacility} location={editing.location} picking={editing.picking}
                onStartPicking={() => setEditing((current) => current && { ...current, picking: true })}
                onFinishPicking={() => setEditing((current) => current && { ...current, picking: false })}
                onCancelPicking={(location) => setEditing((current) => current && { ...current, picking: false, location })}
                onLockChange={(locked) => setEditing((current) => current && { ...current, locked })}
                onClose={() => {
                  // Cancelling goes back to the facility's card, as it was.
                  setEditing(null)
                  setPlace({ selection: { kind: 'facility', id: editingFacility.id }, showDetails: true })
                }}
                onSave={async (values, version, requestId) => {
                  await shared.edit(editingFacility.id, version, values, requestId)
                  setEditing(null)
                  setNotice(values.quantity !== editingFacility.quantity ? 'Total corrected. Please report usage again.' : 'Information updated. Thanks!')
                  setPlace({ selection: { kind: 'facility', id: editingFacility.id }, showDetails: true })
                }}
                onRemove={async (version, requestId) => {
                  await shared.remove(editingFacility.id, version, requestId)
                  clearExploreContext()
                  setCategoryHighlights([])
                  setReturnRoom(null)
                  setPlace(null)
                  setEditing(null)
                  setNotice('Removed. The map and lists no longer show it. The team can undo a mistaken removal.')
                }}>
                {mapActions}
              </EditFacilitySheet>
            ) : adding ? (
              <AddLocationSheet building={building} location={picked} entry={addEntry} facilities={facilities}
                onTypeChange={setAddType} onLockChange={setAddLocked} onPick={setPicked} onClose={() => { closeAdding(); if (exploreReturn) returnToExplore() }}
                onViewFacility={(id) => {
                  clearExploreContext()
                  closeAdding()
                  setPlace({ selection: { kind: 'facility', id }, showDetails: true })
                }}
                onSaved={(facility) => {
                  clearExploreContext()
                  shared.acceptAddition(facility)
                  closeAdding()
                  celebrate('added')
                  setPlace({ selection: { kind: 'facility', id: facility.id }, showDetails: true })
                }}>
                {mapActions}
              </AddLocationSheet>
            ) : details && place?.showDetails ? (
              <PlaceDetailsSheet key={`${details.kind}:${details.item.id}`}
                details={details} building={building.building}
                facilityCollection={{ facilities, status: shared.status, retry: shared.retry }}
                onHighlightFacilities={setCategoryHighlights} highlightedFacilityIds={categoryHighlights}
                onSelectFacility={(id) => { setCategoryHighlights([]); setReturnRoom(place.selection); setPlace({ selection: { kind: 'facility', id }, showDetails: true }) }}
                backLabel={exploreReturn ? 'Back to results' : undefined}
                onBack={exploreReturn ? returnToExplore : returnRoom ? () => {
                  setPlace({ selection: returnRoom, showDetails: true })
                  setReturnRoom(null)
                } : undefined}
                onClose={exploreReturn ? returnToExplore : () => setPlace({ ...place, showDetails: false })}
                onAddHere={details.kind === 'room' && canAddHere ? () => {
                  const room = details.item
                  startAdding({ floorId: room.floorId, roomId: room.id, point: room.point }, 'form')
                } : undefined}
                onUpdateState={details.kind === 'facility'
                  ? async (change, version, requestId) => {
                    await shared.updateState(details.item.id, version, change, requestId)
                    celebrate('updated')
                  }
                  : undefined}
                onEdit={details.kind === 'facility' && canAddHere ? () => {
                  setFilterOpen(false)
                  setPlace({ ...place, showDetails: false })
                  setEditing({ facilityId: details.item.id, location: null, locked: false, picking: false })
                } : undefined}>
                {mapActions}
              </PlaceDetailsSheet>
            ) : filterOpen && (
              <FilterSheet building={building} facilities={facilities} choice={filter} results={results}
                onChange={setFilter} onOpenPlace={openResult} onClose={() => setFilterOpen(false)}>
                {mapActions}
              </FilterSheet>
            )}
          />
        </div>
      )}
      {celebration && open !== null && <ContributionCelebration key={celebration.id} kind={celebration.kind} onDone={finishCelebration} />}
      {notice && open !== null && <p className="add-success" role="status">{notice}</p>}
      {open !== null && entryStage !== 'visible' && (
        <BuildingTransition failed={buildingError} revealing={entryStage === 'revealing'} onBack={close3D} />
      )}
    </>
  )
}

export default App
