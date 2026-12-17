import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFollowWatch } from './features/saved/useFollowWatch'
import { AppShell } from './app/AppShell'
import { BuildingTransition } from './app/BuildingTransition'
import { rememberWelcomeClosed, welcomeClosed } from './app/welcome'
import { rememberPlace, takePlace, takeSignInResult } from './features/account/signInReturn'
import { loadBuilding, loadCampusMap, type CampusBuilding, type CampusMapData } from './map/adapter'
import { CampusMap, type CampusMapHandle } from './map/campus/CampusMap'
import { START_VIEW, type CampusView } from './map/campus/view'
import { Building3D, type IndoorRouteDrawing } from './map/floor3d/Building3D'
import { BUILDINGS_IN_3D } from './map/floor3d/diorama/styles'
import { resolvePlaceDetails } from './features/places/placeDetails'
import { useSharedFacilities } from './features/places/sharedFacilities'
import { BuildingOverviewSheet } from './features/places/BuildingOverviewSheet'
import { useFacilityHighlighting } from './features/places/useFacilityHighlighting'
import { FloorOverviewSheet } from './features/places/FloorOverviewSheet'
import type { OverviewFocusRequest } from './features/places/overviewFocus'
import { PlaceDetailsSheet } from './features/places/PlaceDetailsSheet'
import { guardianHidden, rememberGuardianHidden } from './features/progress/progress'
import { NO_FILTER, type FilterChoice } from './features/filter/filter'
import { useAddFacilityFlow } from './features/add/useAddFacilityFlow'
import { AddLocationSheet, type AddEntry } from './features/add/AddLocationSheet'
import { ContributionCelebration } from './features/contributions/ContributionCelebration'
import { TeamAlert } from './features/team/TeamAlert'
import { useTeamCheck } from './features/team/useTeamCheck'
import { EditFacilitySheet } from './features/places/EditFacilitySheet'
import { RoutePanel } from './features/route/RoutePanel'
import { useWalkingRoute, type ChosenEnd, type RouteChoice } from './features/route/useWalkingRoute'
import { IndoorRouteSheet } from './features/route/IndoorRouteSheet'
import { useIndoorRoute, type IndoorChoice, type IndoorEndChoice } from './features/route/useIndoorRoute'
import type { RouteEnd } from './map/walking'
import { inShape, metres } from './map/entrances'
import type { Located } from './features/route/myLocation'
import type { BuildingData, LngLat, MapSelection, PickedLocation } from './shared/types'

// The pilot building, Kate Edger Information Commons (#79), the one whose rooms
// search can find.
const PILOT_BUILDING_CODE = '315'
/**
 * Buildings whose floors the API takes new facilities on (ShownFloors in
 * api/Orion.Api/appsettings.json). Kept apart from the buildings that open in
 * 3D, so a building shown only in 3D never offers an addition that fails (#246).
 */
const BUILDINGS_TAKING_ADDITIONS: ReadonlySet<string> = new Set([PILOT_BUILDING_CODE])
type ExploreOrigin = { scope: 'building'; floorId: null } | { scope: 'floor'; floorId: string }

// Back from signing in (#325): where the person was, and why it came back
// without signing in, if it did. Read once, when the page opens.
const signInReturn = { place: takePlace(), result: takeSignInResult() }

function App() {
  const [campus, setCampus] = useState<CampusMapData | null>(null)
  const [campusError, setCampusError] = useState(false)
  // The pilot building's rooms, loaded after the campus for room-code search (#159).
  const [pilot, setPilot] = useState<BuildingData | null>(null)
  const [pilotFailed, setPilotFailed] = useState(false)
  // A room found by search, opened once its building has loaded.
  // A room or facility to open once its building has loaded: one found by search (#159) or saved (#341).
  const pendingPlace = useRef<NonNullable<MapSelection> | null>(null)
  // The team's check of waiting changes (#306). Opening or closing its screen counts as having seen what arrived.
  const team = useTeamCheck(pilot?.building.id ?? null)
  const { clearArrived } = team
  const [teamOpen, setTeamOpen] = useState(false)
  const showTeam = useCallback((show: boolean) => {
    setTeamOpen(show)
    clearArrived()
  }, [clearArrived])
  // Where the outdoor map was, so back from 3D returns to the same place (#126).
  const [view, setView] = useState<CampusView>(signInReturn.place?.view ?? START_VIEW)
  const mapRef = useRef<CampusMapHandle>(null)
  const openingFocus = useRef<HTMLElement | null>(null)
  const [selectedBuildingCode, setSelectedBuildingCode] = useState<string | null>(signInReturn.place?.selectedBuilding ?? null)
  const [showWelcome, setShowWelcome] = useState(() => !welcomeClosed() && !signInReturn.place)
  const [signInResult, setSignInResult] = useState(signInReturn.result)
  // Me opens once on the way back. The campus map's shell is rebuilt after a
  // building in 3D, and must open on the map then, not on Me again.
  const [meOnReturn, setMeOnReturn] = useState(signInReturn.place !== null || signInReturn.result !== null)
  const returnShown = useCallback(() => {
    setSignInResult(null)
    setMeOnReturn(false)
  }, [])
  // The building open in 3D, if any.
  const [open, setOpen] = useState<string | null>(null)
  const [building, setBuilding] = useState<BuildingData | null>(null)
  const [buildingError, setBuildingError] = useState(false)
  const [entryStage, setEntryStage] = useState<'preparing' | 'revealing' | 'visible'>('preparing')
  // The selected place. Its card reads the current facilities, so a save or a
  // refresh (#146, #147) shows while the card is open.
  const [place, setPlace] = useState<{ selection: NonNullable<MapSelection>; showDetails: boolean } | null>(null)
  const shared = useSharedFacilities(building?.building.id ?? null)
  // Followed facilities are checked while the app is open, and on opening (#299).
  useFollowWatch()
  // The saved facilities of the open building. Floor progress (#179) and the
  // filter read this list, so they follow each added facility and each state change.
  const facilities = shared.facilities
  const details = place && building && resolvePlaceDetails(place.selection, building, facilities)
  const showingDetails = details !== null && place?.showDetails === true
  // A walk inside the building, on one floor or between floors, while its route sheet is open.
  const [indoorChoice, setIndoorChoice] = useState<IndoorChoice | null>(null)
  const indoorRoute = useIndoorRoute(building, facilities, indoorChoice)
  // Fills the end being chosen; the next choice goes to the other end while it is empty.
  const chooseIndoorEnd = (end: IndoorEndChoice) => setIndoorChoice((choice) => {
    if (!choice) return choice
    const filled = { ...choice, [choice.picking]: end }
    const other = choice.picking === 'from' ? 'to' : 'from'
    return { ...filled, picking: filled[other] === null ? other : choice.picking }
  })
  const indoorLine = indoorRoute?.status === 'ready' && indoorRoute.result?.found ? indoorRoute.result : null
  // The floor of the walk in view: where it starts walking, until a step asks for another floor.
  const indoorKey = indoorLine && indoorLine.legs.map((leg) => `${leg.floorId}:${leg.line[0].join()}`).join('/')
  const [shownFloor, setShownFloor] = useState<{ key: string; floorId: string; request: number } | null>(null)
  const drawnRoute = useMemo((): IndoorRouteDrawing | null => {
    if (!indoorLine || !indoorKey) return null
    const walked = indoorLine.legs.find((leg) => leg.line.length > 1) ?? indoorLine.legs[0]
    const show = shownFloor?.key === indoorKey ? shownFloor : { floorId: walked.floorId, request: 0 }
    return { legs: indoorLine.legs, before: indoorLine.before, after: indoorLine.after, show }
  }, [indoorLine, indoorKey, shownFloor])
  // A short answer after a change is sent for a check.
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
  const [filter, setFilter] = useState<FilterChoice>(signInReturn.place?.filter ?? NO_FILTER)
  const [exploreResultsActive, setExploreResultsActive] = useState(false)
  const [hideGuardian, setHideGuardian] = useState(() => guardianHidden())
  const toggleGuardian = () => { rememberGuardianHidden(!hideGuardian); setHideGuardian(!hideGuardian) }
  // Both entry paths share the same location and confirmation card.
  const { adding, entry: addEntry, location: picked, locked: addLocked,
    start: startAddFlow, close: closeAdding, setType: setAddType, pick: setPicked, setLocked: setAddLocked } = useAddFacilityFlow()
  const [requestedFloorId, setRequestedFloorId] = useState<string | null>(null)
  const [returnRoom, setReturnRoom] = useState<NonNullable<MapSelection> | null>(null)
  const { categoryHighlights, setCategoryHighlights, highlightedFacilityIds, highlightedRoomIds, matchCounts } =
    useFacilityHighlighting(building, facilities, exploreResultsActive && !showingDetails && !adding && !isEditing)
  const selectedBuilding = campus?.buildings.find((item) => item.code === selectedBuildingCode) ?? null
  // A walking route (#161), while its panel is open: its two ends, chosen freely.
  const [routeChoice, setRouteChoice] = useState<RouteChoice | null>(null)
  // The campus's paths are found by a building on it: an end's, or else the one nearest an end, or the pilot's.
  const routeCode = routeChoice && (routeChoice.to?.building ?? routeChoice.from?.building
    ?? nearestBuilding(campus?.buildings ?? [], routeChoice.to?.point ?? routeChoice.from?.point) ?? PILOT_BUILDING_CODE)
  const walkingRoute = useWalkingRoute(routeCode, routeChoice)
  const nameOf = useCallback((code: string) => campus?.buildings.find((item) => item.code === code)?.name ?? `building ${code}`, [campus])
  // Fills the end being chosen; the next choice goes to the other end while it is empty.
  const chooseEnd = useCallback((end: ChosenEnd) => setRouteChoice((choice) => {
    if (!choice) return choice
    const filled = { ...choice, [choice.picking]: end }
    const other = choice.picking === 'from' ? 'to' : 'from'
    return { ...filled, picking: filled[other] === null ? other : choice.picking }
  }), [])
  const pickRouteEnd = useCallback((end: RouteEnd) => chooseEnd({ ...end, label: end.building ? nameOf(end.building) : 'Point on the map' }), [chooseEnd, nameOf])
  // The student's position, once they tap the map's locate button (#161).
  const [myLocation, setMyLocation] = useState<{ point: LngLat; accuracy: number; asked: number } | null>(null)
  const showLocation = useCallback(({ point, accuracy }: Located) => {
    setMyLocation((last) => ({ point, accuracy, asked: (last?.asked ?? 0) + 1 }))
    // With directions open, the position fills the end being chosen; in a building, it is that building's entrances, as a tap there is.
    if (campus) chooseEnd({ point, building: campus.buildings.find((item) => inShape(point, item.shape))?.code ?? null, label: 'My location' })
  }, [campus, chooseEnd])
  const selectBuilding = useCallback((code: string | null) => {
    setSelectedBuildingCode(code)
    setRouteChoice(null)
    if (code !== null) setShowWelcome(false)
  }, [])
  const openBuilding3D = useCallback((code: string) => {
    if (!BUILDINGS_IN_3D.has(code) || !mapRef.current) return
    const active = document.activeElement
    openingFocus.current = active instanceof HTMLElement ? active : null
    setView(mapRef.current.getView())
    selectBuilding(code)
    setOpen(code)
  }, [selectBuilding])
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
      // A room found by search (#159), or a saved place (#341), opens on its floor, selected, with its card.
      const selection = pendingPlace.current
      pendingPlace.current = null
      if (selection !== null) setPlace({ selection, showDetails: true })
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
    setPlace(null)
  }
  const close3D = () => {
    setBuildingOverviewRequest(0)
    setExploreReturn(null)
    setExploreCategoryKey(null)
    exploreScroll.current = 0
    pendingPlace.current = null
    setReturnRoom(null)
    setCategoryHighlights([])
    setRequestedFloorId(null)
    setOpen(null)
    setCelebration(null)
    setBuilding(null)
    setBuildingError(false)
    setEntryStage('preparing')
    setPlace(null)
    setIndoorChoice(null)
    closeAdding()
    setEditing(null)
  }

  const exploreScroll = useRef(0)
  // Set when a card or form closes back to the overview. The control that had
  // focus closed with it, so the overview takes focus when it appears.
  const overviewFocus: OverviewFocusRequest = useRef(null)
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
    overviewFocus.current = exploreReturn?.scope === 'floor' ? `floor:${exploreReturn.floorId}` : 'building'
    setPlace(null)
    setReturnRoom(null)
    setCategoryHighlights([])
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

  const selected: MapSelection = details && place && place.selection

  return (
    <>
      {entryStage !== 'visible' && (
        <div className="campus-stage" inert={open !== null}>
          <AppShell guardianHidden={hideGuardian} onToggleGuardian={toggleGuardian} buildings={campus?.buildings ?? []} loading={!campus && !campusError} campusBuildings={campus?.buildings ?? null}
            filter={filter} onChangeFilter={setFilter}
            selectedBuilding={selectedBuilding} has3D={selectedBuildingCode !== null && BUILDINGS_IN_3D.has(selectedBuildingCode)}
            canAdd={selectedBuildingCode !== null && BUILDINGS_TAKING_ADDITIONS.has(selectedBuildingCode)}
            showWelcome={showWelcome} onDismissWelcome={() => {
              rememberWelcomeClosed()
              setShowWelcome(false)
            }}
            onBrowseFacilities={() => { closeAdding(); browseBuilding3D(PILOT_BUILDING_CODE) }}
            onCloseBuilding={() => selectBuilding(null)}
            onDirections={(code) => {
              const to = campus?.buildings.find((item) => item.code === code)
              if (to) setRouteChoice({ from: null, to: { point: to.point, building: to.code, label: to.name }, picking: 'from' })
            }}
            routePanel={routeChoice && walkingRoute && campus && (
              <RoutePanel choice={routeChoice} route={walkingRoute} buildings={campus.buildings} nameOf={nameOf}
                onPicking={(end) => setRouteChoice((choice) => choice && { ...choice, picking: end })}
                onChoose={chooseEnd}
                onMyLocation={() => mapRef.current?.findMe()}
                onSwap={() => setRouteChoice((choice) => choice && { ...choice, from: choice.to, to: choice.from })}
                onClose={() => setRouteChoice(null)}
                buildingsWith3D={BUILDINGS_IN_3D}
                onGoInside={(code, floor) => {
                  // Inside, a room's card offers a walk on that floor from this entrance.
                  clearExploreContext()
                  openBuilding3D(code)
                  setRequestedFloorId(`${code}-${floor}`)
                }} />
            )}
            onOpenBuildingPlace={(code, selection, _floorId, categoryKey) => {
              setExploreCategoryKey(categoryKey)
              setExploreReturn({ scope: 'building', floorId: null })
              openBuilding3D(code)
              openExplorePlace(selection)
            }}
            onAddFacility={(code) => { openBuilding3D(code); startAdding(null, 'pick', { scope: 'building', floorId: null }) }}
            onOpen3D={browseBuilding3D}
            onSearchBuilding={(code) => { selectBuilding(code); mapRef.current?.focusBuilding(code) }}
            pilot={pilot} pilotFailed={pilotFailed}
            team={team} teamOpen={teamOpen} onTeamOpen={showTeam}
            meOpen={meOnReturn}
            signInResult={signInResult} onSignInResultShown={returnShown}
            onLeaveForSignIn={() => rememberPlace({ view: mapRef.current?.getView() ?? view, selectedBuilding: selectedBuildingCode, filter })}
            onOpenRoom={(roomId) => {
              clearExploreContext()
              pendingPlace.current = { kind: 'room', id: roomId }
              openBuilding3D(PILOT_BUILDING_CODE)
            }}
            onOpenSaved={(saved) => {
              if (saved.kind === 'building') {
                if (open !== null) close3D()
                selectBuilding(saved.id)
                mapRef.current?.focusBuilding(saved.id)
                return
              }
              clearExploreContext()
              const selection = { kind: saved.kind, id: saved.id }
              if (open === saved.buildingCode) { openExplorePlace(selection); return }
              pendingPlace.current = selection
              openBuilding3D(saved.buildingCode)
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
                route={routeChoice && {
                  from: routeChoice.from?.point ?? null,
                  to: routeChoice.to?.point ?? null,
                  found: walkingRoute?.status === 'ready' && walkingRoute.result?.found ? walkingRoute.result : null,
                }}
                onPickEnd={pickRouteEnd}
                onDirections={() => setRouteChoice((choice) => choice ?? { from: null, to: null, picking: 'from' })}
                myLocation={myLocation}
                onLocated={showLocation}
                onMoved={({ point, accuracy }) => setMyLocation((last) => last && { ...last, point, accuracy })}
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
            facilityTaskOpen={isEditing || showingDetails || indoorChoice !== null}
            overviewObscured={adding || isEditing || showingDetails || indoorChoice !== null}
            onDirections={(floorId) => { setPlace(null); setIndoorChoice({ floorId, from: null, to: null, picking: 'from', avoidStairs: false }) }}
            onShowOverview={() => {
              clearExploreContext()
              setCategoryHighlights([])
              closeAdding()
              setEditing(null)
              setPlace(null)
              setReturnRoom(null)
            }}
            highlightedFacilityIds={highlightedFacilityIds}
            onFloorInView={(floorId) => {
              // The places offered as ends are those of the floor in view.
              if (floorId) setIndoorChoice((choice) => choice && choice.floorId !== floorId ? { ...choice, floorId } : choice)
            }}
            onSelect={(selection) => {
              // A walk stays open while its floors are browsed.
              if (selection !== null) setIndoorChoice(null)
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
            pickingLocation={adding || (isEditing && editing?.picking === true) || indoorChoice !== null}
            pickHint={indoorChoice ? `Tap a room or spot: the ${indoorChoice.picking === 'from' ? 'start' : 'destination'}` : undefined}
            route={drawnRoute}
            pickedLocation={editing && isEditing ? editing.picking ? editing.location : null : picked}
            pickLabel={isEditing ? 'New position' : undefined}
            interactionLocked={addLocked || (isEditing && editing?.locked === true)}
            onPickLocation={(location) => {
              if (indoorChoice) {
                // A tap in a room is that room; elsewhere, the spot.
                const room = location?.roomId ? building?.rooms.find((r) => r.id === location.roomId) : undefined
                if (location) chooseIndoorEnd(room
                  ? { kind: 'room', floorId: room.floorId, shape: room.shape, point: room.point, name: room.name, label: room.name }
                  : { kind: 'spot', floorId: location.floorId, shape: null, point: location.point, name: 'the spot you chose', label: 'Spot on the floor' })
                return
              }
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
            filterActive={exploreResultsActive && !showingDetails && !adding && !isEditing}
            renderBuildingSummary={(dismiss, mapActions, enterBuilding, disclosure) => <BuildingOverviewSheet disclosure={disclosure} guardianHidden={hideGuardian} onToggleGuardian={toggleGuardian}
              building={building} facilities={facilities}
              status={shared.status} onRetry={shared.retry} onHighlight={setCategoryHighlights} onOpen={(selection, _floorId, categoryKey) => { setExploreCategoryKey(categoryKey); setExploreReturn({ scope: 'building', floorId: null }); openExplorePlace(selection) }}
              choice={filter} onChoiceChange={setFilter} onResultsChange={setExploreResultsActive}
              resultScrollRef={exploreScroll} restoreFocusRef={overviewFocus} categoryKey={exploreCategoryKey} onCategoryChange={key => { exploreScroll.current = 0; setExploreCategoryKey(key) }}
              onAdd={canAddHere ? () => { enterBuilding(); startAdding(null, 'pick', { scope: 'building', floorId: null }) } : undefined} onExplore={enterBuilding} onClose={dismiss}>{mapActions}</BuildingOverviewSheet>}
            renderFloorSummary={(floor, enterFloor, dismiss, mapActions, disclosure) => <FloorOverviewSheet disclosure={disclosure} guardianHidden={hideGuardian} onToggleGuardian={toggleGuardian} key={floor.id}
              floor={floor} rooms={building.rooms} facilities={facilities}
              status={shared.status} onRetry={shared.retry}
              onOpen={(selection, _floorId, categoryKey) => { enterFloor(); setExploreCategoryKey(categoryKey); setExploreReturn({ scope: 'floor', floorId: floor.id }); openExplorePlace(selection) }}
              choice={filter} onChoiceChange={setFilter} onResultsChange={setExploreResultsActive}
              resultScrollRef={exploreScroll} restoreFocusRef={overviewFocus} categoryKey={exploreCategoryKey} onCategoryChange={key => { exploreScroll.current = 0; setExploreCategoryKey(key) }}
              onAdd={canAddHere ? () => { enterFloor(); startAdding(null, 'pick', { scope: 'floor', floorId: floor.id }) } : undefined}
              onHighlight={setCategoryHighlights} onClose={dismiss}
              >{mapActions}</FloorOverviewSheet>}
            renderPlaceDetails={(mapActions) => editing && editingFacility ? (
              <EditFacilitySheet key={editingFacility.id} building={building} facility={editingFacility} facilities={facilities} location={editing.location} picking={editing.picking}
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
                  setNotice('Sent, thanks! The current information stays until the team approves your change.')
                  setPlace({ selection: { kind: 'facility', id: editingFacility.id }, showDetails: true })
                }}
                onRemove={async (version, requestId) => {
                  await shared.remove(editingFacility.id, version, requestId)
                  setEditing(null)
                  setNotice('Sent, thanks! It stays on the map until the team approves your request.')
                  setPlace({ selection: { kind: 'facility', id: editingFacility.id }, showDetails: true })
                }}>
                {mapActions}
              </EditFacilitySheet>
            ) : adding ? (
              <AddLocationSheet building={building} location={picked} entry={addEntry} facilities={facilities}
                onTypeChange={setAddType} onLockChange={setAddLocked} onPick={setPicked} onClose={() => { overviewFocus.current = 'any'; closeAdding(); if (exploreReturn) returnToExplore() }}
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
            ) : indoorChoice && indoorRoute && building ? (
              <IndoorRouteSheet choice={indoorChoice} route={indoorRoute}
                floors={building.floors}
                rooms={building.rooms}
                onPicking={(end) => setIndoorChoice((choice) => choice && { ...choice, picking: end })}
                onChoose={chooseIndoorEnd}
                onSwap={() => setIndoorChoice((choice) => choice && { ...choice, from: choice.to, to: choice.from })}
                onAvoidStairs={(avoidStairs) => setIndoorChoice((choice) => choice && { ...choice, avoidStairs })}
                onShowFloor={(floorId) => indoorKey && setShownFloor((shown) => ({ key: indoorKey, floorId, request: (shown?.request ?? 0) + 1 }))}
                onClose={() => setIndoorChoice(null)}>
                {mapActions}
              </IndoorRouteSheet>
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
                onClose={exploreReturn ? returnToExplore : () => { overviewFocus.current = 'any'; setPlace({ ...place, showDetails: false }) }}
                onAddHere={details.kind === 'room' && canAddHere ? () => {
                  const room = details.item
                  startAdding({ floorId: room.floorId, roomId: room.id, point: room.point }, 'form')
                } : undefined}
                reportFeedback={details.kind === 'facility' ? {
                  confirm: (reportVersion) => shared.confirm(details.item.id, reportVersion),
                  count: (reportVersion, kind) => shared.count(details.item.id, reportVersion, kind),
                  reload: shared.retry,
                } : undefined}
                onUpdateState={details.kind === 'facility'
                  ? async (change, version, requestId) => {
                    await shared.updateState(details.item.id, version, change, requestId)
                    celebrate('updated')
                  }
                  : undefined}
                onDirections={() => {
                  const end = details.kind === 'room'
                    ? { kind: 'room' as const, floorId: details.item.floorId, shape: details.item.shape, point: details.item.point, name: details.item.name, label: details.item.name }
                    : { kind: 'facility' as const, floorId: details.item.floorId, shape: null, point: details.item.point, name: details.item.name, label: details.item.name }
                  setIndoorChoice({ floorId: end.floorId, from: null, to: end, picking: 'from', avoidStairs: false })
                }}
                onEdit={details.kind === 'facility' && canAddHere ? () => {
                  setPlace({ ...place, showDetails: false })
                  setEditing({ facilityId: details.item.id, location: null, locked: false, picking: false })
                } : undefined}>
                {mapActions}
              </PlaceDetailsSheet>
            ) : null}
          />
        </div>
      )}
      {celebration && open !== null && <ContributionCelebration key={celebration.id} kind={celebration.kind} onDone={finishCelebration} />}
      {notice && open !== null && <p className="add-success" role="status">{notice}</p>}
      <TeamAlert arrived={teamOpen ? 0 : team.arrived} onDismiss={clearArrived}
        onReview={() => {
          if (open !== null) close3D()
          showTeam(true)
        }} />
      {open !== null && entryStage !== 'visible' && (
        <BuildingTransition failed={buildingError} revealing={entryStage === 'revealing'} onBack={close3D} />
      )}
    </>
  )
}

/** The code of the building whose point is nearest `point`, if any. */
function nearestBuilding(buildings: CampusBuilding[], point: LngLat | undefined): string | null {
  if (!point || !buildings.length) return null
  return buildings.reduce((best, b) => (metres(b.point, point) < metres(best.point, point) ? b : best)).code
}

export default App
