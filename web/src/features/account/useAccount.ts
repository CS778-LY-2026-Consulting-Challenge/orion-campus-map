import { useCallback, useEffect, useRef, useState } from 'react'
import { deleteAccount, readSignIn, signInAddress, signOut, wakeApi, type Me } from '../../api/account'
import { ApiError } from '../../api/facilities'
import { returnPath, type SignInResult } from './signInReturn'

/** What Me knows about the account: still checking, signed in or out, or the API could not say. */
export type AccountStatus = { phase: 'checking' } | { phase: 'signed-out' } | { phase: 'signed-in'; me: Me } | { phase: 'unknown' }

/** A short message after something happened, shown once. */
export type AccountNote = SignInResult | 'ended' | 'signed-out' | 'deleted' | 'not-done'

/** What is under way: the API waking before sign-in leaves the page, signing out, or deleting. */
export type AccountBusy = 'waking' | 'signing-out' | 'deleting'

/**
 * Waits for the API to wake, then leaves for Google, keeping where the
 * person is first. If Me was closed meanwhile, the person went back to the
 * map: nothing leaves the page.
 */
export async function startSignIn(steps: {
  wake: () => Promise<void>
  stillOpen: () => boolean
  leave: () => void
  go: (address: string) => void
}, returnTo: string): Promise<'left' | 'closed' | 'failed'> {
  try {
    await steps.wake()
  } catch {
    return 'failed'
  }
  if (!steps.stillOpen()) return 'closed'
  steps.leave()
  steps.go(signInAddress(returnTo))
  return 'left'
}

/**
 * The account under Me (#325). It reads the account when Me opens and never
 * asks anyone to sign in by itself.
 * @param returned Why the API sent the browser back, if a sign-in was cancelled or failed.
 * @param onLeave Keeps where the person is, just before the page leaves for Google.
 */
export function useAccount(returned: SignInResult | null, onLeave: () => void) {
  const [status, setStatus] = useState<AccountStatus>({ phase: 'checking' })
  const [note, setNote] = useState<AccountNote | null>(returned)
  const [busy, setBusy] = useState<AccountBusy | null>(null)
  // Whether Me is still open: closing it cancels a sign-in that is waiting for the API.
  const open = useRef(true)
  useEffect(() => {
    open.current = true
    return () => { open.current = false }
  }, [])

  const read = useCallback(() => {
    let current = true
    readSignIn().then((found) => {
      if (!current) return
      if (found.kind === 'signed-in') setStatus({ phase: 'signed-in', me: found.me })
      else {
        setStatus({ phase: 'signed-out' })
        if (found.ended) setNote('ended')
      }
    }, () => {
      if (current) setStatus({ phase: 'unknown' })
    })
    return () => { current = false }
  }, [])
  useEffect(read, [read])

  // Back from Google's page, the browser can show this page as it was left, still waiting.
  useEffect(() => {
    const shown = (event: PageTransitionEvent) => { if (event.persisted) setBusy(null) }
    window.addEventListener('pageshow', shown)
    return () => window.removeEventListener('pageshow', shown)
  }, [])

  const signIn = async () => {
    setNote(null)
    setBusy('waking')
    const result = await startSignIn({ wake: wakeApi, stillOpen: () => open.current, leave: onLeave, go: (address) => window.location.assign(address) }, returnPath())
    if (result === 'failed') {
      setBusy(null)
      setNote('failed')
    }
  }

  /** Signs out or deletes the account; either way, this browser is signed out after. */
  const endSession = (busyWith: AccountBusy, action: () => Promise<void>, done: AccountNote) => async () => {
    setNote(null)
    setBusy(busyWith)
    try {
      await action()
      setStatus({ phase: 'signed-out' })
      setNote(done)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setStatus({ phase: 'signed-out' })
        setNote('ended')
      } else setNote('not-done')
    } finally {
      setBusy(null)
    }
  }

  return {
    status,
    note,
    busy,
    retry: () => {
      setStatus({ phase: 'checking' })
      read()
    },
    signIn,
    signOut: endSession('signing-out', signOut, 'signed-out'),
    deleteAccount: endSession('deleting', deleteAccount, 'deleted'),
  }
}
