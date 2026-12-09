// What the 3D view marks on the floors: the selected room, rooms that match the
// facility filter (#160), and a small patch where a highlighted facility stands
// in a room with no known shape. The diorama draws them.
import { useEffect, useMemo, useRef } from 'react'
import type { Facility, Floor, LngLat, MapSelection } from '../../shared/types'
import type { Diorama, Patch } from './diorama/Diorama'
import type { Frame } from './frame'
import type { Scene } from './scene'
import { facilityHighlights } from './facilityHighlights'

type Options = {
  diorama: Diorama | null
  frame: Frame
  scene: Scene
  floors: Floor[]
  facilities: Facility[]
  selected: MapSelection
  filterActive: boolean
  highlightedFacilityIds?: string[]
  highlightedRoomIds?: string[]
}

export function useBuildingHighlights({ diorama, frame, scene, floors, facilities, selected, highlightedFacilityIds, highlightedRoomIds, filterActive }: Options) {
  // ------------------------------------------------------------ selection
  const shownRoom = useRef<{ diorama: Diorama | null; id: string | null }>({ diorama: null, id: null })
  useEffect(() => {
    if (!diorama) return
    const room = selected?.kind === 'room' ? selected.id : null
    if (shownRoom.current.diorama === diorama && shownRoom.current.id === room) return
    diorama.setSelected(room)
    shownRoom.current = { diorama, id: room }
  }, [diorama, selected])

  // Rooms that match the facility filter (#160), and where highlighted facilities stand.
  const facilityAreas = useMemo(() => facilityHighlights(scene, frame, floors.map((floor) => floor.id), facilities, highlightedFacilityIds ?? []), [scene, frame, floors, facilities, highlightedFacilityIds])
  const matchedRooms = useMemo(() => new Set([...highlightedRoomIds ?? [], ...facilityAreas.roomIds]), [highlightedRoomIds, facilityAreas])
  const filtering = filterActive || matchedRooms.size > 0 || facilityAreas.patches.features.length > 0
  useEffect(() => {
    diorama?.setMatched(matchedRooms, filtering)
  }, [diorama, matchedRooms, filtering])
  useEffect(() => {
    if (!diorama) return
    // Matched rooms are also laid over the room tiles: overlapping source polygons could
    // otherwise cover a room that has already turned yellow.
    const selectedId = selected?.kind === 'room' ? selected.id : null
    const rooms: Patch[] = scene.rooms.filter((room) => matchedRooms.has(room.id) && room.id !== selectedId)
      .flatMap((room) => room.polygons.map((polygon) => ({ f: room.f, polygon })))
    const spots: Patch[] = facilityAreas.patches.features.map((feature) => ({
      f: feature.properties.f,
      // The patches are in map positions (drawn with toMap), so they come back with fromMap.
      polygon: feature.geometry.coordinates.map((ring) => ring.map((p) => frame.fromMap(p as LngLat))),
    }))
    diorama.setPatches([...spots, ...rooms])
  }, [diorama, facilityAreas, matchedRooms, selected, scene, frame])

  const highlighted = useMemo(() => new Set(highlightedFacilityIds), [highlightedFacilityIds])
  const floorIndex = useMemo(() => new Map(floors.map((floor, index) => [floor.id, index])), [floors])
  const highlightedFloors = useMemo(
    () => new Set(facilities.filter((facility) => highlighted.has(facility.id)).map((facility) => floorIndex.get(facility.floorId))),
    [facilities, highlighted, floorIndex],
  )
  return { matchedRooms, highlighted, highlightedFloors }
}
