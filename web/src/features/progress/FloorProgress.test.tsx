import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import type { Facility } from '../../shared/types'
import { FloorProgress } from './FloorProgress'

const unknown: Facility = { id: 'test', type: 'other', name: 'Printer', floorId: 'test-floor', roomId: null,
  point: [0, 0], details: null, quantity: 1, version: 1, state: { faultyCount: null, condition: 'unknown', presence: 'unknown', updatedAt: null } }
const render = (facilities: Facility[], guardianHidden = false) => renderToStaticMarkup(<FloorProgress
  facilities={facilities} floorId="test-floor" guardianHidden={guardianHidden} onToggleGuardian={() => {}}
  onReviewFacilities={() => {}} onAddFacility={() => {}} />)

it('shows recorded-information freshness and a review action without a collect-all target', () => {
  const html = render([unknown])
  expect(html).toContain('Some records need a fresh check')
  expect(html).toContain('Review facilities')
  expect(html.match(/Add a facility/g)).toHaveLength(1)
  expect(html).not.toContain('<dl')
  expect(html).not.toContain('Recorded')
  expect(html).toContain('width="80" height="80"')
  expect(html).not.toContain('Basics known')
  expect(html).not.toContain('/4')
})
it('invites exploration for an empty floor while respecting the hidden guardian preference', () => {
  const html = render([], true)
  expect(html).toContain('Help explore this floor')
  expect(html).toContain('Add a facility')
  expect(html).toContain('Show the floor guardian')
  expect(html).not.toContain('<img')
  expect(html).not.toContain('Review 0')
})

it('offers no Add a facility on a floor of a building the API takes no additions for', () => {
  const html = renderToStaticMarkup(<FloorProgress facilities={[]} floorId="test-floor" guardianHidden={false}
    onToggleGuardian={() => {}} onReviewFacilities={() => {}} />)
  expect(html).not.toContain('Add a facility')
})
