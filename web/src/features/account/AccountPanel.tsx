import { useEffect, useState } from 'react'
import type { Me } from '../../api/account'
import { isInAppBrowser } from './inAppBrowser'
import type { SignInResult } from './signInReturn'
// Google's "G" from its pre-approved sign-in assets, unchanged: only the button around it is cropped away.
// https://developers.google.com/identity/branding-guidelines
import googleG from './google-g.svg'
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
              <img className="account-google-logo" src={googleG} alt="" width={20} height={20} />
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
