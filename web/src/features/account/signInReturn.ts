// Coming back from a sign-in (#325). Signing in leaves the page for Google, so
// the app first keeps where the person was in this tab's session storage, and
// opens there again when the API sends the browser back. Only Me opens a
// sign-in, from the campus map: what is kept is the map's view, the selected
// building, the filter and Me itself. An open walking route is not kept, as it
// can hold the person's location. It is read back once, and checked like any other
// stored data.
import { z } from 'zod'
import { MAP_ROOM_CATEGORIES } from '../../shared/placeEligibility'
import { facilityTypeSchema } from '../../shared/types'

const PLACE_KEY = 'orion:sign-in-return'

const placeSchema = z.object({
  view: z.object({ center: z.tuple([z.number(), z.number()]), zoom: z.number(), bearing: z.number(), pitch: z.number() }),
  selectedBuilding: z.string().nullable(),
  filter: z.object({ roomCategories: z.array(z.enum(MAP_ROOM_CATEGORIES)), facilityTypes: z.array(facilityTypeSchema), onlyWorking: z.boolean() }),
})
export type ReturnPlace = z.infer<typeof placeSchema>

/** Why the API sent the browser back without a session: the person cancelled, or sign-in failed. */
export type SignInResult = 'cancelled' | 'failed'
const resultSchema = z.enum(['cancelled', 'failed'])

type TabStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** This tab's storage, or null when the browser does not allow it. Reading it can throw. */
function tabStorage(): TabStorage | null {
  try {
    return window.sessionStorage
  } catch {
    return null
  }
}

export function rememberPlace(place: ReturnPlace, storage = tabStorage()) {
  try {
    storage?.setItem(PLACE_KEY, JSON.stringify(place))
  } catch {
    // Storage is full or blocked: the app opens on the map as on any visit.
  }
}

/** Where the person was before signing in, once; null on any other visit. */
export function takePlace(storage = tabStorage()): ReturnPlace | null {
  try {
    const saved = storage?.getItem(PLACE_KEY) ?? null
    storage?.removeItem(PLACE_KEY)
    if (saved === null) return null
    const place = placeSchema.safeParse(JSON.parse(saved))
    return place.success ? place.data : null
  } catch {
    return null
  }
}

/**
 * Reads `signin=…`, which the API adds when a sign-in was cancelled or
 * failed, and takes it out of the address, so a reload does not say it again.
 */
export function takeSignInResult(location: Pick<Location, 'href'> = window.location, history: Pick<History, 'replaceState' | 'state'> = window.history): SignInResult | null {
  const url = new URL(location.href)
  if (!url.searchParams.has('signin')) return null
  const result = resultSchema.safeParse(url.searchParams.get('signin'))
  url.searchParams.delete('signin')
  history.replaceState(history.state, '', url.pathname + url.search + url.hash)
  return result.success ? result.data : null
}

/** The path the API returns to: this page, on this site. */
export function returnPath(location: Pick<Location, 'pathname' | 'search'> = window.location): string {
  return location.pathname + location.search
}
