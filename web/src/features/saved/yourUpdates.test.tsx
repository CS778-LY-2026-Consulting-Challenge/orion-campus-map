import { renderToStaticMarkup } from 'react-dom/server'
import { beforeEach, expect, it } from 'vitest'
import type { Facility } from '../../shared/types'
import { ChangeAlert } from './ChangeAlert'
import { changes, THIS_PAGE } from './follows'
import { YourPlaces } from './YourPlaces'
import { rememberUpdate, yourUpdates } from './yourUpdates'

// Made-up data.
const water: Facility = {
  id: 'water-1', type: 'water', floorId: '315-2', roomId: null, point: [0, 0], name: 'Water fountain', details: null, quantity: 1, version: 3,
  state: { condition: 'working', presence: 'present', faultyCount: 0, updatedAt: '2026-12-16T21:10:00Z', reportVersion: 3 },
}

beforeEach(() => {
  yourUpdates().update(() => [])
  changes().update(() => [])
})

it('remembers each report this browser sent once, newest first', () => {
  rememberUpdate(water, '315')
  rememberUpdate(water, '315')
  rememberUpdate({ ...water, version: 5, state: { ...water.state, condition: 'not-working', faultyCount: 1, reportVersion: 5 } }, '315')
  expect(yourUpdates().list().map(({ reportVersion, headline }) => [reportVersion, headline])).toEqual([[5, 'Not working'], [3, 'Working']])
})

it('remembers nothing for a facility added without a check', () => {
  rememberUpdate({ ...water, state: { ...water.state, condition: 'unknown', presence: 'unknown', faultyCount: null, updatedAt: null, reportVersion: null } }, '315')
  expect(yourUpdates().list()).toEqual([])
})

const me = () => renderToStaticMarkup(<YourPlaces buildings={null} onOpen={() => {}} />)

it('opens Me on saved places, with tabs for following, changes and my updates', () => {
  const html = me()
  expect(html).toMatch(/role="tab"[^>]*aria-selected="true"[^>]*>Saved</)
  expect(html).toContain('>Following<')
  expect(html).toContain('>My updates<')
})

it('opens on Changes when a followed facility changed, and says how many are new', () => {
  changes().update(() => [{ facilityId: 'p', buildingCode: '315', reportVersion: 7, name: 'Printer', headline: 'Not working', uncertain: true, students: 1, at: '2026-12-17T01:00:00Z', announced: true, announcedIn: null, read: false }])
  const html = me()
  expect(html).toMatch(/aria-selected="true"[^>]*>Changes \(1 new\)</)
  expect(html).toContain('Printer reported not working')
  expect(html).toContain('View latest report')
})

const change = (reportVersion: number, name: string, announcedIn: string | null = THIS_PAGE) => ({
  facilityId: name, buildingCode: '315', reportVersion, name, headline: 'Working', uncertain: false, students: 1,
  at: '2026-12-17T01:00:00Z', announced: announcedIn !== null, announcedIn, read: false,
})
const alert = () => renderToStaticMarkup(<ChangeAlert onOpen={() => {}} onOpenChanges={() => {}} />)

it('reads a new change out to a screen reader as an alert', () => {
  changes().update(() => [change(8, 'Printer')])
  const html = alert()
  expect(html).toMatch(/role="status" aria-live="polite"/)
  expect(html).toContain('Printer reported working')
  expect(html).toContain('1 student reported this')
})

it('welcomes a student with no updates yet, and says the list lives in this browser', async () => {
  const { UpdatesList } = await import('./YourPlaces')
  const html = renderToStaticMarkup(<UpdatesList nameOf={() => 'Demo Hall'} />)
  expect(html).toContain('A small update helps the next person.')
  expect(html).toContain('Clearing browser data or changing phone loses this list.')
  expect(html).not.toMatch(/points|rank/i)
})

it("lists this browser's updates with times seen, confirmations and thanks, and a refresh for other phones", async () => {
  const { UpdatesList } = await import('./YourPlaces')
  rememberUpdate(water, '315')
  const html = renderToStaticMarkup(<UpdatesList nameOf={() => 'Demo Hall'} />)
  expect(html).toContain('<strong>Water fountain · Working</strong>')
  expect(html).toMatch(/Times seen.*Confirmations.*Thanks/)
  expect(html).toContain('Refresh')
  expect(html).toContain('Refresh to see counts from other phones.')
})

it('shows Follow on a facility card, pressed once followed', async () => {
  const { FollowToggle } = await import('./FollowToggle')
  const { toggleFollow } = await import('./follows')
  expect(renderToStaticMarkup(<FollowToggle facility={water} buildingCode="315" />)).toMatch(/aria-pressed="false".*Follow<\/span>/)
  toggleFollow(water, '315')
  expect(renderToStaticMarkup(<FollowToggle facility={water} buildingCode="315" />)).toMatch(/aria-pressed="true".*Following<\/span>/)
  toggleFollow(water, '315')
})

it('sums up several changes found at once, with View opening Changes, so none is passed over', () => {
  changes().update(() => [change(3, 'Printer'), change(4, 'Water fountain'), change(5, 'Microwave')])
  const html = alert()
  expect(html).toContain('3 followed facilities changed')
  expect(html).toContain('Printer, Water fountain, Microwave')
  expect(html).toContain('View changes')
})

it("shows nothing for a change another tab already alerted", () => {
  changes().update(() => [change(3, 'Printer', 'another-tab')])
  expect(alert()).not.toContain('Printer')
})

it('shows the counts the server gave for an update, and zeros when nobody counted it', async () => {
  const { UpdateCard } = await import('./YourPlaces')
  const update = { facilityId: 'water-1', reportVersion: 3, buildingCode: '315', name: 'Water fountain', headline: 'Working', at: '2026-12-16T21:10:00Z' }
  const counted = renderToStaticMarkup(<UpdateCard update={update} counts={{ facilityId: 'water-1', reportVersion: 3, seen: 18, confirmations: 1, thanks: 4 }} buildingName="Demo Hall" now={Date.parse('2026-12-17T00:00:00Z')} />)
  expect(counted).toMatch(/Times seen<\/dt><dd>18<.*Confirmation<\/dt><dd>1<.*Thanks<\/dt><dd>4</)
  const none = renderToStaticMarkup(<UpdateCard update={update} counts={undefined} buildingName="Demo Hall" now={Date.parse('2026-12-17T00:00:00Z')} />)
  expect(none).toMatch(/Times seen<\/dt><dd>0<.*Confirmations<\/dt><dd>0<.*Thanks<\/dt><dd>0</)
})
