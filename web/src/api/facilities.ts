// The app's only path to saved facilities and updates (#104, #105). Responses
// are checked with the shared schemas here; code that calls these functions
// trusts the types.
import { z } from 'zod'
import {
  facilitySchema,
  facilityTypeSchema,
  facilityUpdateSchema,
  type Facility,
  type FacilityUpdate,
  type NewFacility,
  type PickedLocation,
  type StateChange,
} from '../shared/types'

/** Empty in local development, where Vite forwards /api to the C# API. */
const BASE_URL: string = import.meta.env.VITE_API_BASE_URL ?? ''

/** A request that did not reach the server ('offline') or that the server refused ('rejected'). */
export class ApiError extends Error {
  name = 'ApiError'
  readonly kind: 'offline' | 'rejected'
  /** The HTTP status when the server refused, such as 400 or 409. */
  readonly status: number | null

  constructor(kind: 'offline' | 'rejected', message: string, status: number | null = null) {
    super(message)
    this.kind = kind
    this.status = status
  }
}

const errorBodySchema = z.object({ error: z.string(), message: z.string() })

/**
 * How long a save waits before it counts as Not saved. The free host sleeps
 * when idle and can take about a minute to wake, so the first save after a
 * quiet spell is slow but not failed.
 */
export const SAVE_TIMEOUT_MS = 90_000

async function request(path: string, init: RequestInit = {}): Promise<unknown> {
  const response = await reaching(init.signal, () => fetch(BASE_URL + path, init))
  if (!response.ok) {
    // A proxy or a sleeping host can answer with a page instead of our JSON.
    const body = errorBodySchema.safeParse(await response.json().catch(() => null))
    throw new ApiError('rejected', body.success ? body.data.message : `Request failed: ${response.status}`, response.status)
  }
  // The answer can still time out or break off after its headers arrive.
  return response.status === 204 ? null : reaching(init.signal, () => response.json())
}

/**
 * Runs one step of talking to the server. A lost connection or a timeout
 * becomes ApiError('offline'), which the card offers to retry; a caller's own
 * abort is not a failure and is passed on, as is an answer that is not JSON.
 */
async function reaching<T>(signal: AbortSignal | null | undefined, step: () => Promise<T>): Promise<T> {
  try {
    return await step()
  } catch (error) {
    if ((signal?.aborted && !isTimeout(signal.reason)) || error instanceof SyntaxError) throw error
    throw new ApiError('offline', 'Could not reach the server.')
  }
}

const isTimeout = (reason: unknown) => reason instanceof DOMException && reason.name === 'TimeoutError'

/**
 * A new request ID, a random UUID. Built from `crypto.getRandomValues()`
 * because `crypto.randomUUID()` exists only on HTTPS and localhost, and a
 * phone testing the laptop's dev server by its network address has neither.
 */
export function newRequestId(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  bytes[6] = (bytes[6] & 0x0f) | 0x40 // version 4: random
  bytes[8] = (bytes[8] & 0x3f) | 0x80 // the standard variant
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

/**
 * A save, sent as JSON with its request ID. Send the same ID again on Retry:
 * if the first try was saved but its answer was lost, the server returns that
 * save instead of saving twice.
 */
function sendJson(method: string, body: unknown, requestId: string): RequestInit {
  return {
    method,
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': requestId },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(SAVE_TIMEOUT_MS),
  }
}

const teamHeaders = (passphrase: string) => ({ 'X-Team-Passphrase': passphrase })

/** A list item whose type this app knows. Any other item must still match `facilitySchema`. */
const knownTypeSchema = z.object({ type: facilityTypeSchema })

// Older APIs stored these default names as Other before dedicated types existed.
// Normalize once at the API boundary so lists, filters and map markers agree.
const responseFacilitySchema = facilitySchema.transform((facility): Facility => {
  if (facility.type !== 'other') return facility
  const name = facility.name.trim().toLowerCase()
  const type = name === 'printer' ? 'printer'
    : name === 'vending machine' ? 'vending' : 'other'
  return { ...facility, type }
})


/**
 * The building's facilities and their current states. The app calls this again
 * about every 30 seconds (#147). It tells the API which types it understands,
 * and skips any other type, so a page and an API from different releases still
 * show the facilities both know (#246).
 */
export async function listFacilities(buildingId: string, signal?: AbortSignal): Promise<Facility[]> {
  const types = facilityTypeSchema.options.join(',')
  const body = await request(`/api/buildings/${encodeURIComponent(buildingId)}/facilities?types=${types}`, { signal })
  return z.array(responseFacilitySchema).parse(z.array(z.unknown()).parse(body).filter((item) => knownTypeSchema.safeParse(item).success))
}

/** Saves a new facility for everyone (#150). It comes back as Unknown. */
export async function addFacility(facility: NewFacility, requestId: string): Promise<Facility> {
  return responseFacilitySchema.parse(await request('/api/facilities', sendJson('POST', facility, requestId)))
}

/** Saves a student's state change (#146). Values not given stay as they are. */
export async function updateFacilityState(facilityId: string, change: StateChange, requestId: string): Promise<Facility> {
  const body = await request(`/api/facilities/${encodeURIComponent(facilityId)}/state`, sendJson('PATCH', change, requestId))
  return responseFacilitySchema.parse(body)
}

/** Puts a facility somewhere else in its building (#261). Its state stays as it is. */
export async function moveFacility(facilityId: string, location: PickedLocation, requestId: string): Promise<Facility> {
  const body = await request(`/api/facilities/${encodeURIComponent(facilityId)}/position`, sendJson('PATCH', location, requestId))
  return responseFacilitySchema.parse(body)
}

/** Takes a facility off the map for everyone, such as one added by mistake. The team can undo it (#148). */
export async function removeFacility(facilityId: string, requestId: string): Promise<void> {
  await request(`/api/facilities/${encodeURIComponent(facilityId)}`, {
    method: 'DELETE',
    headers: { 'Idempotency-Key': requestId },
    signal: AbortSignal.timeout(SAVE_TIMEOUT_MS),
  })
}

/** The building's recent updates, newest first, for the team (#148). */
export async function listRecentUpdates(buildingId: string, passphrase: string): Promise<FacilityUpdate[]> {
  const body = await request(`/api/updates?building=${encodeURIComponent(buildingId)}`, { headers: teamHeaders(passphrase) })
  return z.array(facilityUpdateSchema).parse(body)
}

/**
 * Undoes one update for everyone (#148, #151), then the app reloads the list.
 * Undoing an added facility removes it. Refused with status 409 when the
 * facility has a newer update.
 */
export async function undoUpdate(updateId: string, passphrase: string): Promise<void> {
  await request(`/api/updates/${encodeURIComponent(updateId)}/undo`, { method: 'POST', headers: teamHeaders(passphrase) })
}
