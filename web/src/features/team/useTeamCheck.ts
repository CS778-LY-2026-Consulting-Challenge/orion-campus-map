// The team's passphrase and the changes waiting for its check (#306). The app
// keeps both, so opening a building does not lock the team out, and a new
// change is announced wherever the team is in the app.
import { useCallback, useEffect, useState } from 'react'
import { ApiError, listWaitingChanges } from '../../api/facilities'
import type { WaitingChange } from '../../shared/types'
import { latestOnly } from './latestOnly'
import { teamSession } from './teamSession'
import { teamErrorMessage } from './updateDescriptions'

/** How often the app looks for new changes. The server takes 20 team requests a minute from one network. */
export const WAITING_REFRESH_MS = 60_000

export type WaitingList = { phase: 'loading' } | { phase: 'ready'; changes: WaitingChange[] } | { phase: 'failed'; message: string }

/** The newest change in the list; IDs count up, so a higher one arrived later. */
export const newestId = (changes: WaitingChange[]) => Math.max(0, ...changes.map((change) => Number(change.id)))

/** How many changes arrived after the newest one seen. A change put back by an undo is not new. */
export const arrivedAfter = (seen: number, changes: WaitingChange[]) => changes.filter((change) => Number(change.id) > seen).length

/** How many changes still waiting arrived since the team last looked. One decided meanwhile, here or on another phone, no longer counts. */
export const arrivedIn = (waiting: WaitingList, seen: number | null) =>
  waiting.phase === 'ready' && seen !== null ? arrivedAfter(seen, waiting.changes) : 0

export type TeamCheck = ReturnType<typeof useTeamCheck>

export function useTeamCheck(buildingId: string | null) {
  // In memory only (#148): a reload or a borrowed phone forgets it.
  const [passphrase, setPassphrase] = useState<string | null>(null)
  const [sessions] = useState(teamSession)
  const [refusal, setRefusal] = useState<string | null>(null)
  const [waiting, setWaiting] = useState<WaitingList>({ phase: 'loading' })
  /** The newest change when the team last looked; null until the list first loads. */
  const [seen, setSeen] = useState<number | null>(null)
  const [requests] = useState(latestOnly)

  const lock = useCallback((reason: string | null = null) => {
    sessions.end()
    requests.cancel()
    setPassphrase(null)
    setRefusal(reason)
    setWaiting({ phase: 'loading' })
    setSeen(null)
  }, [sessions, requests])

  const unlock = useCallback((key: string) => {
    sessions.begin(key)
    setRefusal(null)
    setPassphrase(key)
  }, [sessions])

  /** Loads the list again. When that fails, the list shown before stays until the next try. */
  const reload = useCallback(async () => {
    const session = sessions.current()
    if (session === null || buildingId === null) return
    const latest = requests.start()
    const current = () => latest() && session.lasts()
    try {
      const changes = await listWaitingChanges(buildingId, session.passphrase)
      if (!current()) return
      setWaiting({ phase: 'ready', changes })
      setSeen((before) => before ?? newestId(changes))
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      if (!current()) return
      if (error.status === 401) lock(teamErrorMessage(error))
      else setWaiting((list) => list.phase === 'ready' ? list : { phase: 'failed', message: teamErrorMessage(error) })
    }
  }, [sessions, buildingId, requests, lock])

  useEffect(() => {
    const refreshInView = () => {
      if (document.visibilityState === 'visible') void reload()
    }
    void reload()
    const timer = window.setInterval(refreshInView, WAITING_REFRESH_MS)
    document.addEventListener('visibilitychange', refreshInView)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', refreshInView)
    }
  }, [reload, passphrase])

  /** The session in effect, for a decision: its answer counts only while the session lasts. */
  const session = useCallback(() => sessions.current(), [sessions])

  /** Takes a decided change off the list at once, before the list loads again. */
  const forget = useCallback((changeId: string) => setWaiting((list) =>
    list.phase === 'ready' ? { phase: 'ready', changes: list.changes.filter((change) => change.id !== changeId) } : list), [])

  const clearArrived = useCallback(() => setSeen((before) =>
    before === null || waiting.phase !== 'ready' ? before : Math.max(before, newestId(waiting.changes))), [waiting])

  return { passphrase, refusal, waiting, arrived: arrivedIn(waiting, seen), unlock, lock, reload, session, forget, clearArrived }
}
