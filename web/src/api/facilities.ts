// The app's only path to saved facilities and updates (#104, #105). Responses
// are checked with the shared schemas here; code that calls these functions
// trusts the types.
import { z } from 'zod'
import {
  facilitySchema,
  facilityUpdateSchema,
  type Facility,
  type FacilityUpdate,
  type NewFacility,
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
  let response: Response
  try {
    response = await fetch(BASE_URL + path, init)
  } catch (error) {
    // A caller's abort is not a failure; a save that timed out is.
    if (init.signal?.aborted && !isTimeout(init.signal.reason)) throw error
    throw new ApiError('offline', 'Could not reach the server.')
  }
  if (!response.ok) {
    // A proxy or a sleeping host can answer with a page instead of our JSON.
    const body = errorBodySchema.safeParse(await response.json().catch(() => null))
    throw new ApiError('rejected', body.success ? body.data.message : `Request failed: ${response.status}`, response.status)
  }
  return response.status === 204 ? null : response.json()
}

const isTimeout = (reason: unknown) => reason instanceof DOMException && reason.name === 'TimeoutError'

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

/** The building's facilities and their current states. The app calls this again about every 30 seconds (#147). */
export async function listFacilities(buildingId: string, signal?: AbortSignal): Promise<Facility[]> {
  const body = await request(`/api/buildings/${encodeURIComponent(buildingId)}/facilities`, { signal })
  return z.array(facilitySchema).parse(body)
}

/** Saves a new facility for everyone (#150). It comes back as Unknown. */
export async function addFacility(facility: NewFacility, requestId: string): Promise<Facility> {
  return facilitySchema.parse(await request('/api/facilities', sendJson('POST', facility, requestId)))
}

/** Saves a student's state change (#146). Values not given stay as they are. */
export async function updateFacilityState(facilityId: string, change: StateChange, requestId: string): Promise<Facility> {
  const body = await request(`/api/facilities/${encodeURIComponent(facilityId)}/state`, sendJson('PATCH', change, requestId))
  return facilitySchema.parse(body)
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
