// Signing in, signing out and deleting the account (#325). The session is a
// cookie that scripts cannot read: the browser sends it to /api on our own
// site by itself, and this code never sees it.
import { z } from 'zod'
import { ApiError, request, SAVE_TIMEOUT_MS } from './facilities'

const meSchema = z.object({ role: z.enum(['member', 'volunteer', 'admin']) })
export type Me = z.infer<typeof meSchema>

/** Who is signed in in this browser, or why nobody is: `ended` when a session was there but ended. */
export type SignInStatus = { kind: 'signed-in'; me: Me } | { kind: 'signed-out'; ended: boolean }

export async function readSignIn(signal?: AbortSignal): Promise<SignInStatus> {
  try {
    return { kind: 'signed-in', me: meSchema.parse(await request('/api/me', { signal: signal ?? AbortSignal.timeout(SAVE_TIMEOUT_MS) })) }
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return { kind: 'signed-out', ended: error.code === 'session-ended' }
    throw error
  }
}

/**
 * Waits until the API answers. The free host sleeps when idle and can take
 * about a minute to wake; sign-in waits here, instead of opening an empty page.
 */
export async function wakeApi(): Promise<void> {
  await request('/api/health', { signal: AbortSignal.timeout(SAVE_TIMEOUT_MS) })
}

/** The address that starts a sign-in with Google. The API returns to `returnTo`, a path on this site. */
export function signInAddress(returnTo: string): string {
  return `/api/auth/google/start?returnTo=${encodeURIComponent(returnTo)}`
}

/** Ends this browser's session on the server, too. */
export async function signOut(): Promise<void> {
  await request('/api/auth/session', { method: 'DELETE', signal: AbortSignal.timeout(SAVE_TIMEOUT_MS) })
}

/** Deletes the account, its ways to sign in and its sessions. Changes it sent stay, without an author. */
export async function deleteAccount(): Promise<void> {
  await request('/api/me', { method: 'DELETE', signal: AbortSignal.timeout(SAVE_TIMEOUT_MS) })
}
