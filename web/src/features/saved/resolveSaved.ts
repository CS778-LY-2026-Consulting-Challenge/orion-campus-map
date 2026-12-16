// Which saved places still exist (#341), and what to call them now.
import type { CampusBuilding } from '../../map/adapter'
import type { Facility, Room } from '../../shared/types'
import type { SavedPlace } from './savedPlaces'

/** What is known about one building's rooms and facilities. */
export type BuildingContents =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'ready'; rooms: Room[]; facilities: Facility[] }

export type ShownPlace = SavedPlace & {
  /** "Room", "Facility" or "Building", then the building's name. */
  where: string
  /** False when the place could not be checked, so its saved name is shown. */
  checked: boolean
}

const kindLabel = { building: 'Building', room: 'Room', facility: 'Facility' } as const

/**
 * The saved places to list, newest first, with current names. A place that no
 * longer exists is left out. One whose building has not loaded, or failed to
 * load, is kept with the name it was saved with, so a bad connection never
 * empties the list.
 */
export function resolveSaved(saved: SavedPlace[], buildings: CampusBuilding[] | null, contents: ReadonlyMap<string, BuildingContents>): ShownPlace[] {
  return saved.flatMap((place): ShownPlace[] => {
    const building = buildings?.find((item) => item.code === place.buildingCode)
    if (buildings && !building) return []
    const buildingName = building?.name ?? `Building ${place.buildingCode}`
    if (place.kind === 'building') return [{ ...place, name: building?.name ?? place.name, where: kindLabel.building, checked: buildings !== null }]

    const known = contents.get(place.buildingCode)
    const where = `${kindLabel[place.kind]} · ${buildingName}`
    if (known?.status !== 'ready') return [{ ...place, where, checked: false }]
    const found = place.kind === 'room'
      ? known.rooms.find((room) => room.id === place.id)
      : known.facilities.find((facility) => facility.id === place.id)
    return found ? [{ ...place, name: found.name, where, checked: true }] : []
  })
}
