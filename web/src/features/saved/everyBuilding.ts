// One loader for "every building that opens in 3D" (#298, #299). Asking for
// all of them means no request says which places are followed or whose
// updates are whose; sharing one recent answer keeps the request count down.
import { ApiError } from '../../api/facilities'
import { BUILDINGS_IN_3D } from '../../map/floor3d/diorama/styles'

export type PerBuilding<T> = { code: string; items: T[] | null }[]

/** An answer this recent is used again instead of asking every building once more. */
export const REUSE_FOR_MS = 60_000

const recent = new Map<string, { at: number; answer: Promise<PerBuilding<unknown>> }>()

/**
 * Loads one list from every 3D building. A building that fails has `items:
 * null`; an unexpected error surfaces. Calls within a minute share one answer,
 * unless `fresh` asks again (Refresh).
 */
export function loadEveryBuilding<T>(kind: string, load: (code: string) => Promise<T[]>, fresh = false, now = Date.now()): Promise<PerBuilding<T>> {
  const kept = recent.get(kind)
  if (kept && !fresh && now - kept.at < REUSE_FOR_MS) return kept.answer as Promise<PerBuilding<T>>
  const answer = Promise.all([...BUILDINGS_IN_3D].map((code) => load(code).then(
    (items) => ({ code, items }),
    (error: unknown) => { if (error instanceof ApiError) return { code, items: null }; throw error },
  )))
  recent.set(kind, { at: now, answer })
  answer.catch(() => recent.delete(kind))
  return answer
}

/** Forgets shared answers, one kind or all: after this browser's own report, so lists show it straight away. */
export const forgetEveryBuilding = (kind?: string) => { if (kind) recent.delete(kind); else recent.clear() }
