import { useEffect, useState } from 'react'
import type { Me } from '../../api/account'
import { isInAppBrowser } from './inAppBrowser'
import type { SignInResult } from './signInReturn'
import { useAccount, type AccountBusy, type AccountNote, type AccountStatus } from './useAccount'
import './account.css'

const roleNames: Record<Me['role'], string> = { member: 'Member', volunteer: 'Volunteer', admin: 'Admin' }

const notes: Record<AccountNote, string> = {
  cancelled: 'You are not signed in.',
  failed: 'Sign-in did not work. Try again. The map still works without it.',
  ended: 'Your session ended. Sign in again if you need your account.',
  'signed-out': 'You are signed out.',
  deleted: 'Your account is deleted.',
  'not-done': 'That did not work. Check your connection and try again.',
}

type Props = {
  status: AccountStatus
  note: AccountNote | null
  busy: AccountBusy | null
  /**
   * This page's address, when it is open inside another app, such as a chat
   * app, where Google does not allow signing in. Null in Safari, Chrome and
   * other browsers.
   */
  openElsewhere: string | null
  onRetry: () => void
  onSignIn: () => void
  onSignOut: () => void
  onDelete: () => void
}

/**
 * Google's standard "G", unchanged, as its sign-in branding guidelines ask:
 * https://developers.google.com/identity/branding-guidelines
 */
function GoogleLogo() {
  return (
    <svg className="account-google-logo" viewBox="0 0 48 48" width="20" height="20" aria-hidden="true" focusable="false">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  )
}

/** Signing in, signing out and deleting the account, under Me (#325). */
export function AccountPanel({ status, note, busy, openElsewhere, onRetry, onSignIn, onSignOut, onDelete }: Props) {
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [copied, setCopied] = useState<boolean | null>(null)

  return (
    <section className="account-panel" aria-labelledby="account-heading">
      <h2 id="account-heading">Account</h2>
      <p className="account-note" role="status">{note ? notes[note] : ''}</p>
      {status.phase === 'checking' ? (
        <p>Checking whether you are signed in…</p>
      ) : status.phase === 'unknown' ? (
        <>
          <p>Could not check your account just now. The map still works.</p>
          <button type="button" className="account-secondary" onClick={onRetry}>Try again</button>
        </>
      ) : status.phase === 'signed-in' ? (
        confirmingDelete ? (
          <div className="account-confirm" role="group" aria-label="Delete my account">
            <p><strong>Delete your account?</strong> It is deleted at once, and you are signed out on every phone. Updates you sent stay on the map, without your account.</p>
            <button type="button" className="account-danger" disabled={busy !== null} onClick={onDelete}>{busy === 'deleting' ? 'Deleting…' : 'Delete my account'}</button>
            <button type="button" className="account-secondary" disabled={busy !== null} onClick={() => setConfirmingDelete(false)}>Keep my account</button>
          </div>
        ) : (
          <>
            <p>You are signed in as a <strong>{roleNames[status.me.role]}</strong>.</p>
            <button type="button" className="account-secondary" disabled={busy !== null} onClick={onSignOut}>{busy === 'signing-out' ? 'Signing out…' : 'Sign out'}</button>
            <button type="button" className="account-quiet" disabled={busy !== null} onClick={() => setConfirmingDelete(true)}>Delete my account</button>
          </>
        )
      ) : (
        <>
          <p>You can use the map without an account. Signing in is optional. It will let you keep your saved places on all your phones, see what happened to your changes, and look after the map as a Volunteer.</p>
          <p className="account-keep">We keep an account number from Google. We do not keep your name, email or photo. <a href="/privacy.html">Privacy</a></p>
          {openElsewhere !== null ? (
            <div className="account-in-app">
              <p>Google does not allow signing in inside this app. Open this page in Safari or Chrome to sign in: <span className="account-address">{openElsewhere}</span></p>
              <button type="button" className="account-secondary" onClick={() => {
                navigator.clipboard.writeText(openElsewhere).then(() => setCopied(true), () => setCopied(false))
              }}>Copy link</button>
              <span role="status">{copied === true ? 'Link copied.' : copied === false ? 'Copy the address above by hand.' : ''}</span>
            </div>
          ) : (
            <button type="button" className="account-google" disabled={busy !== null} onClick={onSignIn}>
              <GoogleLogo />
              <span>{busy === 'waking' ? 'Getting ready…' : 'Continue with Google'}</span>
            </button>
          )}
        </>
      )}
    </section>
  )
}

/**
 * The account panel, reading the account when Me opens.
 * @param onReturnedShown Called once the result of a sign-in is shown, so it is not shown again.
 */
export function MeAccount({ returned, onReturnedShown, onLeave }: { returned: SignInResult | null; onReturnedShown: () => void; onLeave: () => void }) {
  const account = useAccount(returned, onLeave)
  useEffect(onReturnedShown, [onReturnedShown])
  return <AccountPanel status={account.status} note={account.note} busy={account.busy}
    openElsewhere={isInAppBrowser(navigator.userAgent) ? `${window.location.origin}/` : null}
    onRetry={account.retry} onSignIn={account.signIn} onSignOut={account.signOut} onDelete={account.deleteAccount} />
}
