// Saved places (#341): buildings, rooms and facilities a student keeps for a
// quick return. Kept only in this browser's local storage and never sent to
// the server; no account is needed. Keeping the list on an account (#332)
// builds on this.
import { useSyncExternalStore } from 'react'
import { z } from 'zod'
import { safeStorage } from '../places/reportKey'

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
 * The saved list, newest first. Each change reads storage again first, so two
 * tabs add to one list. Where storage is blocked, or stops answering reads or
 * writes, the list carries on in this page's memory from what it last had.
 */
export function createSavedPlaces(storage: Storage | null = safeStorage()) {
  let places: SavedPlace[] = []
  let stored = storage !== null
  const listeners = new Set<() => void>()

  const load = () => {
    if (!stored) return
    let text: string | null
    // Storage that stops answering keeps the list this page already has.
    try { text = storage!.getItem(STORAGE_KEY) } catch { stored = false; return }
    try {
      const parsed = z.array(savedPlaceSchema).safeParse(JSON.parse(text ?? '[]'))
      places = parsed.success ? parsed.data : []
    } catch { places = [] }
  }
  const save = (next: SavedPlace[]) => {
    places = next.slice(0, MAX_SAVED)
    if (stored) {
      try { storage!.setItem(STORAGE_KEY, JSON.stringify(places)) } catch { stored = false }
    }
    listeners.forEach((listener) => listener())
  }
  load()

  return {
    /** The saved places, newest first. The same array until the list changes. */
    list: () => places,
    isSaved: (kind: SavedKind, id: string) => places.some(same({ kind, id })),
    /** Saves the place, or takes it off the list when it is already saved. */
    toggle(place: SavedPlace) {
      load()
      save(places.some(same(place)) ? places.filter((other) => !same(place)(other)) : [place, ...places])
    },
    /** Reads storage again, after another tab changed it. */
    sync() { load(); listeners.forEach((listener) => listener()) },
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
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
export function useSavedPlaces(): SavedPlace[] {
  const list = savedPlaces()
  return useSyncExternalStore(list.subscribe, list.list, list.list)
}
