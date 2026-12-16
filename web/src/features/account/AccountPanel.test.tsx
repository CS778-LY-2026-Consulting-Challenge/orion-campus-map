import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { AccountPanel } from './AccountPanel'
import type { AccountBusy, AccountNote, AccountStatus } from './useAccount'

const panel = (status: AccountStatus, extra: { note?: AccountNote; busy?: AccountBusy; openElsewhere?: string } = {}) => renderToStaticMarkup(
  <AccountPanel status={status} note={extra.note ?? null} busy={extra.busy ?? null} openElsewhere={extra.openElsewhere ?? null}
    onRetry={() => {}} onSignIn={() => {}} onSignOut={() => {}} onDelete={() => {}} />)

it('says accounts are optional, and what we keep, before the person continues', () => {
  const html = panel({ phase: 'signed-out' })

  expect(html).toContain('You can use the map without an account. Signing in is optional.')
  expect(html).toContain('We keep an account number from Google. We do not keep your name, email or photo.')
  expect(html.indexOf('We keep an account number')).toBeLessThan(html.indexOf('Continue with Google'))
  expect(html).toContain('href="/privacy.html"')
})

it('offers Google only, with its logo on the button', () => {
  const html = panel({ phase: 'signed-out' })

  expect(html).toMatch(/<button[^>]*class="account-google"[^>]*><img class="account-google-logo" src="[^"]*google-g\.svg" alt=""[^>]*\/><span>Continue with Google<\/span><\/button>/)
  expect(html).not.toContain('Microsoft')
})

it('waits for a sleeping API instead of opening an empty page', () => {
  const html = panel({ phase: 'signed-out' }, { busy: 'waking' })

  expect(html).toMatch(/<button[^>]*disabled=""[^>]*>.*<span>Getting ready…<\/span><\/button>/)
})

it('suggests Safari or Chrome inside another app, with a link to copy, instead of a sign-in Google would refuse', () => {
  const html = panel({ phase: 'signed-out' }, { openElsewhere: 'https://site.example/' })

  expect(html).toContain('Open this page in Safari or Chrome to sign in: <span class="account-address">https://site.example/</span>')
  expect(html).toContain('Copy link')
  expect(html).not.toContain('Continue with Google')
})

it.each([
  ['cancelled', 'You are not signed in.'],
  ['failed', 'Sign-in did not work. Try again. The map still works without it.'],
  ['ended', 'Your session ended. Sign in again if you need your account.'],
] as const)('says clearly when a sign-in was %s', (note, message) => {
  const html = panel({ phase: 'signed-out' }, { note })

  expect(html).toContain(`role="status">${message}</p>`)
  expect(html).toContain('Continue with Google')
})

it('says when the API could not be reached, and that the map still works', () => {
  const html = panel({ phase: 'unknown' })

  expect(html).toContain('Could not check your account just now. The map still works.')
  expect(html).toContain('Try again')
})

it('shows the role, with Sign out and Delete my account, once signed in', () => {
  const html = panel({ phase: 'signed-in', me: { role: 'member' } })

  expect(html).toContain('You are signed in as a <strong>Member</strong>.')
  expect(html).toContain('Sign out')
  expect(html).toContain('Delete my account')
  expect(html).not.toContain('Continue with Google')
})
