// The team's passphrase and the changes waiting for its check (#306). The app
// keeps both, so opening a building does not lock the team out, and a new
// change is announced wherever the team is in the app.
import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError, listWaitingChanges } from '../../api/facilities'
import type { WaitingChange } from '../../shared/types'
import { latestOnly } from './latestOnly'
import { teamErrorMessage } from './updateDescriptions'

/** How often the app looks for new changes. The server takes 20 team requests a minute from one network. */
export const WAITING_REFRESH_MS = 60_000

export type WaitingList = { phase: 'loading' } | { phase: 'ready'; changes: WaitingChange[] } | { phase: 'failed'; message: string }

/** The newest change in the list; IDs count up, so a higher one arrived later. */
export const newestId = (changes: WaitingChange[]) => Math.max(0, ...changes.map((change) => Number(change.id)))

/** How many changes arrived after the newest one seen. A change put back by an undo is not new. */
export const arrivedAfter = (seen: number, changes: WaitingChange[]) => changes.filter((change) => Number(change.id) > seen).length

export type TeamCheck = ReturnType<typeof useTeamCheck>

export function useTeamCheck(buildingId: string | null) {
  // In memory only (#148): a reload or a borrowed phone forgets it.
  const [passphrase, setPassphrase] = useState<string | null>(null)
  const [refusal, setRefusal] = useState<string | null>(null)
  const [waiting, setWaiting] = useState<WaitingList>({ phase: 'loading' })
  /** Changes that arrived since the team last looked. */
  const [arrived, setArrived] = useState(0)
  const seen = useRef<number | null>(null)
  const [requests] = useState(latestOnly)

  const lock = useCallback((reason: string | null = null) => {
    requests.cancel()
    setPassphrase(null)
    setRefusal(reason)
    setWaiting({ phase: 'loading' })
    setArrived(0)
    seen.current = null
  }, [requests])

  const unlock = useCallback((key: string) => {
    setRefusal(null)
    setPassphrase(key)
  }, [])

  /** Loads the list again. When that fails, the list shown before stays until the next try. */
  const reload = useCallback(async () => {
    if (passphrase === null || buildingId === null) return
    const current = requests.start()
    try {
      const changes = await listWaitingChanges(buildingId, passphrase)
      if (!current()) return
      setWaiting({ phase: 'ready', changes })
      const count = seen.current === null ? 0 : arrivedAfter(seen.current, changes)
      if (count > 0) setArrived((before) => before + count)
      seen.current = Math.max(seen.current ?? 0, newestId(changes))
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      if (!current()) return
      if (error.status === 401) lock(teamErrorMessage(error))
      else setWaiting((list) => list.phase === 'ready' ? list : { phase: 'failed', message: teamErrorMessage(error) })
    }
  }, [passphrase, buildingId, requests, lock])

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
  }, [reload])

  /** Takes a decided change off the list at once, before the list loads again. */
  const forget = useCallback((changeId: string) => setWaiting((list) =>
    list.phase === 'ready' ? { phase: 'ready', changes: list.changes.filter((change) => change.id !== changeId) } : list), [])

  const clearArrived = useCallback(() => setArrived(0), [])

  return { passphrase, refusal, waiting, arrived, unlock, lock, reload, forget, clearArrived }
}
