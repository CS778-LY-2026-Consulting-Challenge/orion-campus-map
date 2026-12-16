import { useEffect, useMemo, useState } from 'react'
import { listFacilities } from '../../api/facilities'
import { loadBuilding, type CampusBuilding } from '../../map/adapter'
import { Icon, type IconName } from '../../shared/brand'
import { resolveSaved, type BuildingContents } from './resolveSaved'
import { useSavedPlaces, type SavedPlace } from './savedPlaces'
import { SaveToggle } from './SaveToggle'
import './saved.css'

const icons: Record<SavedPlace['kind'], IconName> = { building: 'building', room: 'floors', facility: 'present' }

/** Loads the rooms and facilities of the buildings that saved rooms and facilities are in, to check they still exist. */
function useBuildingContents(codes: string[]): ReadonlyMap<string, BuildingContents> {
  const [contents, setContents] = useState<ReadonlyMap<string, BuildingContents>>(new Map())
  const key = codes.join(',')
  useEffect(() => {
    const controller = new AbortController()
    for (const code of key ? key.split(',') : []) {
      Promise.all([loadBuilding(code, controller.signal), listFacilities(code, controller.signal)]).then(
        ([building, facilities]) => setContents((map) => new Map(map).set(code, { status: 'ready', rooms: building.rooms, facilities })),
        () => { if (!controller.signal.aborted) setContents((map) => new Map(map).set(code, { status: 'failed' })) },
      )
    }
    return () => controller.abort()
  }, [key])
  return contents
}

/**
 * Me → Saved places (#341): the places saved on this browser, newest first.
 * A tap opens the place on the map; one that no longer exists is left out.
 */
export function SavedPlacesList({ buildings, onOpen }: { buildings: CampusBuilding[] | null; onOpen: (place: SavedPlace) => void }) {
  const saved = useSavedPlaces()
  const codes = useMemo(() => [...new Set(saved.filter((place) => place.kind !== 'building').map((place) => place.buildingCode))].sort(), [saved])
  const shown = resolveSaved(saved, buildings, useBuildingContents(codes))

  return (
    <section className="saved-places" aria-labelledby="saved-places-heading">
      <h2 id="saved-places-heading">Saved places</h2>
      <p className="saved-places-note">Kept on this browser only · no account needed</p>
      {shown.some((place) => !place.checked) && <p className="saved-places-note" role="status">Some places couldn't be checked right now, so they show the name they were saved with.</p>}
      {shown.length === 0
        ? <p className="saved-places-empty">Nothing saved yet. Tap <strong>Save</strong> on a building, room or facility to keep it here.</p>
        : <ul>
          {shown.map((place) => (
            <li key={`${place.kind}:${place.id}`}>
              <button type="button" className="saved-place-open" onClick={() => onOpen(place)}>
                <Icon name={icons[place.kind]} size={22} />
                <span><strong>{place.name}</strong><small>{place.where}</small></span>
              </button>
              <SaveToggle place={place} className="saved-place-toggle" />
            </li>
          ))}
        </ul>}
    </section>
  )
}
