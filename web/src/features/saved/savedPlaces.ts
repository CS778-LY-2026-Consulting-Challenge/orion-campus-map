// Saved places (#341): buildings, rooms and facilities a student keeps for a
// quick return. Kept only in this browser's local storage and never sent to
// the server; no account is needed. Keeping the list on an account (#332)
// builds on this.
import { z } from 'zod'
import { safeStorage } from '../../shared/storage'
import { createLocalList, useLocalList } from './localList'

const savedPlaceSchema = z.object({
  kind: z.enum(['building', 'room', 'facility']),
  /** The building's code, or the room's or facility's ID. */
  id: z.string().min(1),
  /** The building it is in; for a building, its own code. */
  buildingCode: z.string().min(1),
  /** The name when it was saved, shown until the place's current name is loaded. */
  name: z.string(),
})

export type SavedPlace = z.infer<typeof savedPlaceSchema>
export type SavedKind = SavedPlace['kind']

const STORAGE_KEY = 'orion.savedPlaces'
/** Places kept at most; the oldest go first. */
export const MAX_SAVED = 200

const same = (place: Pick<SavedPlace, 'kind' | 'id'>) => (other: SavedPlace) => other.kind === place.kind && other.id === place.id

/**
 * The saved list, newest first, on the shared local list: tabs add to one
 * list, and it carries on in memory when storage is blocked or stops answering.
 */
export function createSavedPlaces(storage: Storage | null = safeStorage()) {
  const list = createLocalList(STORAGE_KEY, savedPlaceSchema, MAX_SAVED, storage)
  return {
    ...list,
    isSaved: (kind: SavedKind, id: string) => list.list().some(same({ kind, id })),
    /** Saves the place, or takes it off the list when it is already saved. */
    toggle: (place: SavedPlace) => list.update((places) =>
      places.some(same(place)) ? places.filter((other) => !same(place)(other)) : [place, ...places]),
  }
}

export type SavedPlaces = ReturnType<typeof createSavedPlaces>

let shared: SavedPlaces | null = null

/** The browser's one saved list, kept in step with other tabs. */
export function savedPlaces(): SavedPlaces {
  if (!shared) {
    const list = createSavedPlaces()
    shared = list
    if (typeof window !== 'undefined') window.addEventListener('storage', (event) => { if (event.key === STORAGE_KEY) list.sync() })
  }
  return shared
}

/** The saved places, newest first, updated when any tab changes them. */
export const useSavedPlaces = (): SavedPlace[] => useLocalList(savedPlaces())
