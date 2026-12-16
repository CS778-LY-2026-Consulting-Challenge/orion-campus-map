// The app's only path to saved facilities and updates (#104, #105). Responses
// are checked with the shared schemas here; code that calls these functions
// trusts the types.
import { z } from 'zod'
import { canonicalFacilityType } from '../shared/facilityType'
import {
  facilitySchema,
  facilityTypeSchema,
  facilityUpdateSchema,
  waitingChangeSchema,
  type Facility,
  type FacilityEdit,
  type FacilityUpdate,
  type NewFacility,
  type StateChange,
  type WaitingChange,
} from '../shared/types'

/** A request that did not reach the server ('offline') or that the server refused ('rejected'). */
export class ApiError extends Error {
  name = 'ApiError'
  readonly kind: 'offline' | 'rejected'
  /** The HTTP status when the server refused, such as 400 or 409. */
  readonly status: number | null
  /** The server's error code, such as 'own-report' or 'conflict'; null when its answer had none. */
  readonly code: string | null

  constructor(kind: 'offline' | 'rejected', message: string, status: number | null = null, code: string | null = null) {
    super(message)
    this.kind = kind
    this.status = status
    this.code = code
  }
}

/**
 * Whether a failed save should be sent again unchanged, with the same request
 * ID: no answer came, the server failed, or it asked to wait. It may have been
 * saved already; the request ID makes sure it is saved once. Any other refusal
 * (400, 404, 409, 412) saved nothing, and the student changes the request.
 */
export function canRetry(error: ApiError): boolean {
  return error.kind === 'offline' || error.status === 429 || (error.status ?? 0) >= 500
}

const errorBodySchema =z.object({ error: z.string(), message: z.string() })

/**
 * How long a save waits before it counts as Not saved. The free host sleeps
 * when idle and can take about a minute to wake, so the first save after a
 * quiet spell is slow but not failed.
 */
export const SAVE_TIMEOUT_MS = 90_000

/**
 * Quick updates, confirmations and thanks are never linked to an account
 * (ADR 0003), so they are sent without the session cookie, even when the
 * person is signed in. The API does not read a session on them either.
 */
const anonymous = { credentials: 'omit' } as const satisfies RequestInit

/**
 * Calls the API at /api on the web app's own site (#324): the Cloudflare Worker
 * forwards it to the API on Render, and in development Vite forwards it.
 */
export async function request(path: string, init: RequestInit = {}): Promise<unknown> {
  const response = await reaching(init.signal, () => fetch(path, init))
  if (!response.ok) {
    // A proxy or a sleeping host can answer with a page instead of our JSON.
    const body = errorBodySchema.safeParse(await response.json().catch(() => null))
    throw new ApiError('rejected', body.success ? body.data.message : `Request failed: ${response.status}`, response.status, body.success ? body.data.error : null)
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
 * save instead of saving twice. A change to a saved facility also sends the
 * version it was made from (If-Match); the server refuses it with status 412
 * if someone else changed the facility since.
 */
function sendJson(method: string, body: unknown, requestId: string, version?: number, reportKey?: string): RequestInit {
  return {
    method,
    headers: { 'Content-Type': 'application/json', ...saveHeaders(requestId, version), ...(reportKey ? { 'X-Report-Key': reportKey } : {}) },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(SAVE_TIMEOUT_MS),
  }
}

function saveHeaders(requestId: string, version?: number): Record<string, string> {
  return { 'Idempotency-Key': requestId, ...(version === undefined ? {} : { 'If-Match': `"${version}"` }) }
}

const teamHeaders = (passphrase: string) => ({ 'X-Team-Passphrase': passphrase })

/** A list item whose type this app knows. Any other item must still match `facilitySchema`. */
const knownTypeSchema = z.object({ type: facilityTypeSchema })

// Older APIs stored these default names as Other before dedicated types existed.
// Normalize once at the API boundary so lists, filters and map markers agree.
const responseFacilitySchema = facilitySchema.transform((facility): Facility => {
  return { ...facility, type: canonicalFacilityType(facility.type, facility.name) }
})

const facilityPath = (facilityId: string) => `/api/facilities/${encodeURIComponent(facilityId)}`

/**
 * The building's facilities and their current states. The app calls this again
 * about every 30 seconds (#147). It tells the API which types it understands,
 * and skips any other type, so a page and an API from different releases still
 * show the facilities both know (#246). It also says it understands groups
 * of more than one facility; a page from before groups is sent single ones.
 */
export async function listFacilities(buildingId: string, signal?: AbortSignal): Promise<Facility[]> {
  const types = facilityTypeSchema.options.join(',')
  const body = await request(`/api/buildings/${encodeURIComponent(buildingId)}/facilities?types=${types}&includeGroups=true&includePartial=true`, { signal })
  return z.array(responseFacilitySchema).parse(z.array(z.unknown()).parse(body).filter((item) => knownTypeSchema.safeParse(item).success))
}

const reportCountSchema = z.object({
  facilityId: z.string(),
  reportVersion: z.number().int().min(1),
  seen: z.number().int().min(0),
  confirmations: z.number().int().min(0),
  thanks: z.number().int().min(0),
})

export type ReportCount = z.infer<typeof reportCountSchema>

/**
 * "My updates" (#298): the totals of every counted report in a building,
 * current or replaced. The app picks out its own reports, so the request
 * never says which reports are whose. A report nobody counted is missing.
 */
export async function listReportCounts(buildingId: string, signal?: AbortSignal): Promise<ReportCount[]> {
  return z.array(reportCountSchema).parse(await request(`/api/buildings/${encodeURIComponent(buildingId)}/report-counts`, { signal }))
}

/**
 * Saves a new facility or group for everyone (#150), with what was found, in
 * one request. With a checked state, the app chooses the facility's ID and
 * sends this phone's key for its first report, so the phone cannot confirm
 * it (#296).
 */
export async function addFacility(facility: NewFacility, requestId: string, own?: { id: string; reportKey: string }): Promise<Facility> {
  const body = own ? { ...facility, id: own.id } : facility
  return responseFacilitySchema.parse(await request('/api/facilities', sendJson('POST', body, requestId, undefined, own?.reportKey)))
}

/**
 * Saves a student's report (#146), made from the given version of the
 * facility. The report key is this phone's key for the new report, so the
 * phone cannot confirm its own report (#296).
 */
export async function updateFacilityState(facilityId: string, version: number, change: StateChange, requestId: string, reportKey?: string): Promise<Facility> {
  const body = await request(`${facilityPath(facilityId)}/state`, { ...sendJson('PATCH', change, requestId, version, reportKey), ...anonymous })
  return responseFacilitySchema.parse(body)
}

/**
 * "Still right?" (#296): confirms the shown report with this phone's key for
 * it. Confirming twice counts once. Refused with 412 when a newer report
 * replaced it, and with 409 (`own-report`) for the phone that made it.
 */
export async function confirmReport(facilityId: string, reportVersion: number, browserKey: string): Promise<Facility> {
  const body = await request(`${facilityPath(facilityId)}/confirmations`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reportVersion, browserKey }),
    signal: AbortSignal.timeout(SAVE_TIMEOUT_MS),
    ...anonymous,
  })
  return responseFacilitySchema.parse(body)
}

/**
 * Counts that the shown report was seen, or thanked (#297). The app sends each
 * at most once per phone for a report. Refused with 412 when a newer report
 * replaced it.
 */
export async function countReport(facilityId: string, reportVersion: number, count: 'seen' | 'thanks'): Promise<void> {
  await request(`${facilityPath(facilityId)}/reports/${reportVersion}/${count}`, { method: 'POST', signal: AbortSignal.timeout(SAVE_TIMEOUT_MS), ...anonymous })
}

/**
 * A correction or a removal waits for the team's check (#305). The app says it
 * knows that; the server refuses one from a page that would call it done.
 */
const waitingPath = (facilityId: string) => `${facilityPath(facilityId)}?waits=true`

/** Sends a correction of the total, location, name and details. Returns the facility as everyone still sees it. */
export async function editFacility(facilityId: string, version: number, edit: FacilityEdit, requestId: string): Promise<Facility> {
  return responseFacilitySchema.parse(await request(waitingPath(facilityId), sendJson('PATCH', edit, requestId, version)))
}

/** Asks to take a whole group off the map, such as one that is gone for good. Returns the facility as everyone still sees it. */
export async function removeFacility(facilityId: string, version: number, requestId: string): Promise<Facility> {
  const body = await request(waitingPath(facilityId), {
    method: 'DELETE',
    headers: saveHeaders(requestId, version),
    signal: AbortSignal.timeout(SAVE_TIMEOUT_MS),
  })
  return responseFacilitySchema.parse(body)
}

/** The building's changes waiting for a check, the longest waiting first, for the team (#306). */
export async function listWaitingChanges(buildingId: string, passphrase: string): Promise<WaitingChange[]> {
  const body = await request(`/api/waiting-changes?building=${encodeURIComponent(buildingId)}`, { headers: teamHeaders(passphrase) })
  return z.array(waitingChangeSchema.extend({ facility: responseFacilitySchema })).parse(body)
}

/**
 * Approves or rejects a waiting change for everyone (#306). Sends the version
 * of the facility the team saw; refused with status 412 if it changed since,
 * and with 409 when someone else already decided.
 */
export async function decideChange(change: WaitingChange, decision: 'approve' | 'reject', passphrase: string): Promise<void> {
  await request(`/api/waiting-changes/${encodeURIComponent(change.id)}/${decision}`, {
    method: 'POST',
    headers: { ...teamHeaders(passphrase), 'If-Match': `"${change.facility.version}"` },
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
