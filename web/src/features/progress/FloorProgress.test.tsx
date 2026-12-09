import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { Facility } from '../../shared/types'
import { FloorProgress } from './FloorProgress'

const now = Date.parse('2026-12-08T12:00:00Z')
beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(now) })
afterEach(() => { vi.useRealTimers() })
const unknown: Facility = { id: 'test', type: 'printer', name: 'Printer', floorId: 'test-floor', roomId: null,
  point: [0, 0], details: null, quantity: 8, version: 1, state: { faultyCount: null, condition: 'unknown', presence: 'unknown', updatedAt: null } }
const current: Facility = { ...unknown, state: { condition: 'working', presence: 'present', faultyCount: 0, updatedAt: new Date(now).toISOString() } }
const render = (facilities: Facility[], guardianHidden = false) => renderToStaticMarkup(<FloorProgress
  facilities={facilities} floorId="test-floor" guardianHidden={guardianHidden} onToggleGuardian={() => {}}
  onReviewFacilities={() => {}} onAddFacility={() => {}} />)

it('invites the first record with the original sleeping mascot', () => {
  const html = render([])
  expect(html).toContain('is-sleeping')
  expect(html).toContain('No facility records yet')
  expect(html).toContain('Add first')
  expect(html).toContain('width="44" height="44"')
})
it('shows unconfirmed places rather than equipment units with the original awake mascot', () => {
  const html = render([unknown])
  expect(html).toContain('is-awake')
  expect(html).toContain('1 to confirm')
  expect(html).toContain('Review')
  expect(html).not.toContain('8 to confirm')
})
it('uses the active mascot to invite an update to an expired report', () => {
  const html = render([{ ...current, state: { ...current.state, updatedAt: new Date(now - 25 * 60 * 60 * 1000).toISOString() } }])
  expect(html).toContain('is-active')
  expect(html).toContain('1 to update')
})
it('thanks contributors with the shining mascot without claiming the floor is fully mapped', () => {
  const html = render([current])
  expect(html).toContain('is-shining')
  expect(html).toContain('Recorded information is up to date')
  expect(html).not.toContain('Review')
  expect(html).not.toContain('100%')
})
it('keeps the status and show control when the mascot is hidden', () => {
  const html = render([unknown], true)
  expect(html).toContain('1 to confirm')
  expect(html).toContain('Show the floor guardian')
  expect(html).not.toContain('<img')
})
it('offers no adding action where additions are unavailable', () => {
  const html = renderToStaticMarkup(<FloorProgress facilities={[]} guardianHidden={false} onReviewFacilities={() => {}} />)
  expect(html).not.toContain('Add first')
})
