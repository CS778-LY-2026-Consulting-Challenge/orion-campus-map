import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { TeamAlert } from './TeamAlert'
import { TeamScreen } from './TeamScreen'
import { building, teamCheck, waitingChange } from './testChanges'
import { arrivedAfter, arrivedIn, newestId, type TeamCheck } from './useTeamCheck'

const render = (team: Partial<TeamCheck> = {}, props: Partial<Parameters<typeof TeamScreen>[0]> = {}) => renderToStaticMarkup(
  <TeamScreen building={building} buildingFailed={false} team={teamCheck(team)} onClose={() => {}} {...props} />,
)

it('asks for the team passphrase before showing anything', () => {
  const html = render({ passphrase: null, waiting: { phase: 'ready', changes: [waitingChange()] } })
  expect(html).toContain('<label for="team-passphrase">Team passphrase</label>')
  expect(html).toContain('type="password"')
  expect(html).not.toContain('Charger')
})

it('waits for the building before the passphrase can be sent', () => {
  expect(render({ passphrase: null }, { building: null })).toMatch(/<button type="submit" disabled="">Open<\/button>/)
  expect(render({ passphrase: null }, { building: null, buildingFailed: true })).toContain('The building could not be loaded.')
})

it('says why the server refused the passphrase', () => {
  expect(render({ passphrase: null, refusal: 'That passphrase is not right.' })).toContain('role="alert" class="team-error">That passphrase is not right.')
})

it('loads the waiting changes once the passphrase is known, without showing it', () => {
  const html = render()
  expect(html).toContain('Loading changes…')
  expect(html).toContain('>Lock</button>')
  expect(html).not.toContain('team secret')
})

it('shows how many wait, where each one is, and the old and new values', () => {
  const html = render({ waiting: { phase: 'ready', changes: [waitingChange(), waitingChange({ id: '8', kind: 'removed', proposed: null })] } })
  expect(html).toContain('2 changes waiting for a check')
  expect(html).toContain('Waiting (2)')
  expect(html).toContain('Floor 1 · Open floor area')
  expect(html).toContain('<dt>Total</dt><dd><small>Now</small>8</dd><dd class="team-change-new"><small>New</small>10</dd>')
  expect(html).toContain('dateTime="2026-12-14T01:00:00Z"')
  expect(html).toContain('aria-label="Approve correction, Charger"')
  expect(html).toContain('aria-label="Reject request to remove, Charger"')
})

it('says when nothing is waiting, or that the list could not load', () => {
  expect(render({ waiting: { phase: 'ready', changes: [] } })).toContain('Nothing is waiting for a check')
  expect(render({ waiting: { phase: 'failed', message: 'Could not reach the server.' } })).toContain('Retry')
})

it('alerts the team only to changes that arrived after the newest one seen', () => {
  const list = ['7', '9', '10'].map((id) => waitingChange({ id }))
  expect(newestId([])).toBe(0)
  expect(newestId(list)).toBe(10)
  expect(arrivedAfter(9, list)).toBe(1)
  expect(arrivedAfter(10, list)).toBe(0)

  // Counted from the list as it is now: a change decided meanwhile, here or on another phone, no longer counts.
  expect(arrivedIn({ phase: 'ready', changes: list }, 9)).toBe(1)
  expect(arrivedIn({ phase: 'ready', changes: list.slice(0, 2) }, 9)).toBe(0)
  expect(arrivedIn({ phase: 'ready', changes: list }, null)).toBe(0)
  expect(arrivedIn({ phase: 'loading' }, 0)).toBe(0)

  const alert = (arrived: number) => renderToStaticMarkup(<TeamAlert arrived={arrived} onReview={() => {}} onDismiss={() => {}} />)
  expect(alert(0)).toBe('<div role="status"></div>')
  expect(alert(1)).toContain('1 new change is waiting for a check.')
  expect(alert(2)).toContain('2 new changes are waiting for a check.')
})
