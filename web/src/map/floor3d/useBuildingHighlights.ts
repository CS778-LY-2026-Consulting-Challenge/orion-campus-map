import type maplibregl from 'maplibre-gl'
import { useEffect, useMemo, useRef } from 'react'
import type { Facility, Floor, MapSelection } from '../../shared/types'
import type { Frame } from './frame'
import type { Scene } from './scene'
import { facilityHighlights } from './facilityHighlights'
import { colour } from './buildingStyle'

type Options = {
  map: maplibregl.Map | null
  frame: Frame
  scene: Scene
  floors: Floor[]
  facilities: Facility[]
  selected: MapSelection
  highlightedFacilityIds?: string[]
  highlightedRoomIds?: string[]
}

export function useBuildingHighlights({ map, frame, scene, floors, facilities, selected, highlightedFacilityIds, highlightedRoomIds }: Options) {
  const count = floors.length
  // ------------------------------------------------------------ selection
  const shownRoom = useRef<{ map: maplibregl.Map | null; id: string | null }>({ map: null, id: null })
  useEffect(() => {
    if (!map) return
    const room = selected?.kind === 'room' ? selected.id : null
    const previous = shownRoom.current.map === map ? shownRoom.current.id : null
    if (shownRoom.current.map === map && room === previous) return
    for (const [id, on] of [[previous, false], [room, true]] as const) {
      if (id === null) continue
      map.setFeatureState({ source: 'scene', id }, { selected: on })
    }
    shownRoom.current = { map, id: room }
  }, [map, selected])

  // Rooms that match the facility filter (#160).
  const facilityAreas = useMemo(() => facilityHighlights(scene, frame, floors.map((floor) => floor.id), facilities, highlightedFacilityIds ?? []), [scene, frame, floors, facilities, highlightedFacilityIds])
  const matchedRooms = useMemo(() => new Set([...highlightedRoomIds ?? [], ...facilityAreas.roomIds]), [highlightedRoomIds, facilityAreas])
  useEffect(() => {
    if (!map) return
    // Draw matched areas above all room tiles: overlapping source polygons can
    // otherwise cover a room whose feature state has already turned yellow.
    const selectedId = selected?.kind === 'room' ? selected.id : null
    const roomSurfaces = scene.rooms.filter((room) => matchedRooms.has(room.id) && room.id !== selectedId).flatMap((room) =>
      room.polygons.map((rings) => ({ type: 'Feature' as const, properties: { f: room.f }, geometry: { type: 'Polygon' as const, coordinates: rings.map((ring) => ring.map(frame.toMap)) } })))
    const source = map.getSource('facility-footprints') as maplibregl.GeoJSONSource
    source.setData({ type: 'FeatureCollection', features: [...facilityAreas.patches.features, ...roomSurfaces] })
  }, [map, facilityAreas, matchedRooms, selected, scene, frame])
  const shownMatches = useRef<{ map: maplibregl.Map | null; ids: Set<string> }>({ map: null, ids: new Set() })
  useEffect(() => {
    if (!map) return
    const previous = shownMatches.current.map === map ? shownMatches.current.ids : new Set<string>()
    for (const id of previous) if (!matchedRooms.has(id)) map.setFeatureState({ source: 'scene', id }, { match: false })
    for (const id of matchedRooms) if (!previous.has(id)) map.setFeatureState({ source: 'scene', id }, { match: true })
    shownMatches.current = { map, ids: new Set(matchedRooms) }
  }, [map, matchedRooms])
  const filtering = matchedRooms.size > 0 || facilityAreas.patches.features.length > 0
  useEffect(() => {
    if (!map) return
    for (let f = 0; f < count; f++) map.setPaintProperty(`solid-${f}`, 'fill-extrusion-color', colour(filtering))
  }, [map, count, filtering])

  const highlighted = useMemo(() => new Set(highlightedFacilityIds), [highlightedFacilityIds])
  const floorIndex = useMemo(() => new Map(floors.map((floor, index) => [floor.id, index])), [floors])
  const highlightedFloors = useMemo(
    () => new Set(facilities.filter((facility) => highlighted.has(facility.id)).map((facility) => floorIndex.get(facility.floorId))),
    [facilities, highlighted, floorIndex],
  )
  return { matchedRooms, highlighted, highlightedFloors }
}
