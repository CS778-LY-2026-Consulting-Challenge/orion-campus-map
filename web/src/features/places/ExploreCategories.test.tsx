import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import type { Facility, Floor, Room } from '../../shared/types'
import { ExploreCategories } from './ExploreCategories'
import { placed } from '../../test/placed'

const facility: Facility = { id: 'test-microwave', type: 'microwave', floorId: 'test-0', roomId: null, point: [0, 0], name: 'Microwave', details: null, quantity: 8, version: 1, state: { condition: 'unknown', presence: 'unknown', faultyCount: null, updatedAt: null } }

it.each(['building', 'floor'] as const)('shows recorded device quantity, not floors or locations, in a %s entry', (scope) => {
  const html = renderToStaticMarkup(<ExploreCategories facilities={[facility]} rooms={[]} floors={[]} scope={scope} status="ready" onRetry={() => {}} />)
  expect(html).toContain('Recorded here')
  expect(html).toContain('8 devices')
  expect(html).not.toContain('1 floor')
  expect(html).not.toContain('1 location')
  expect(html).not.toContain('8 working')
})

it('does not display stale inventory while its feed is loading', () => {
  const html = renderToStaticMarkup(<ExploreCategories facilities={[facility]} rooms={[]} floors={[]} scope="building" status="loading" onRetry={() => {}} />)
  expect(html).toContain('Loading facilities')
  expect(html).not.toContain('8 devices')
})

it('keeps category controls available beside the separate destination results', () => {
  const html = renderToStaticMarkup(<ExploreCategories facilities={[facility]} rooms={[]} floors={[]} scope="building" status="ready" onRetry={() => {}} initialCategoryKey="facility:microwave" />)
  expect(html).toContain('aria-label="Microwave results"')
  expect(html).toContain('aria-label="Recorded in this building"')
  expect(html).toContain('aria-pressed="true"')
  expect(html).toContain('Clear category')
  expect(html).toContain('8 devices · 1 location')
})

it('names the list of results for screen readers', () => {
  const html = renderToStaticMarkup(<ExploreCategories facilities={[facility]} rooms={[]} floors={[]} scope="building" status="ready" onRetry={() => {}} initialCategoryKey="facility:microwave" />)
  // A label on a plain div is ignored; the list needs a role to carry it.
  expect(html).toContain('role="group" aria-label="Microwave locations"')
})

it('routes community checks to the results surface while retaining category controls', () => {
  const html = renderToStaticMarkup(<ExploreCategories facilities={[facility]} rooms={[]} floors={[]} scope="floor" status="ready" onRetry={() => {}} initialCategoryKey="review:needs-check" />)
  expect(html).toContain('Needs a fresh check results')
  expect(html).toContain('1 location to check')
  expect(html).toContain('Needs confirmation')
  expect(html).toContain('Recorded on this floor')
  expect(html).toContain('Community information check-in')
})

it('provides an explicit way to restore categories while focusing on results', () => {
  const html = renderToStaticMarkup(<ExploreCategories facilities={[facility]} rooms={[]} floors={[]} scope="building" status="ready" onRetry={() => {}} initialCategoryKey="facility:microwave" />)
  expect(html).toContain('explore-categories is-focused')
  expect(html).toContain('aria-label="Show categories"')
  expect(html).toContain('aria-expanded="false"')
  expect(html).toContain('explore-disclosure-icon')
  expect(html).not.toContain('Change category')
})

it('lists one category with the same places as a combined search: none in restricted rooms or on hidden floors', () => {
  const floors: Floor[] = [{ id: 'test-0', buildingId: 'test', name: '0', order: 0, shape: [] }]
  const staffKitchen: Room = { id: 'test-staff', floorId: 'test-0', code: 'T-001', name: 'Staff only kitchen', kind: 'food', toiletType: null, ...placed('food'), shape: null, point: [0, 0], details: null }
  const restricted = { ...facility, id: 'test-staff-microwave', roomId: staffKitchen.id, quantity: 2 }
  const hidden = { ...facility, id: 'test-hidden-microwave', floorId: 'test-9', quantity: 3 }
  const props = { facilities: [facility, restricted, hidden], rooms: [staffKitchen], floors, scope: 'building' as const, status: 'ready' as const, onRetry: () => {} }
  const single = renderToStaticMarkup(<ExploreCategories {...props} initialCategoryKey="facility:microwave" />)
  expect(single).toContain('8 devices · 1 location')
  const combined = renderToStaticMarkup(<ExploreCategories {...props} choice={{ facilityTypes: ['microwave', 'printer'], roomCategories: [], onlyWorking: false }} />)
  expect(combined).toContain('1 location')
  expect(combined).not.toContain('Staff only kitchen')
})

it('places availability in facility results, keeps an empty result recoverable and leaves room results alone', () => {
  const html = renderToStaticMarkup(<ExploreCategories facilities={[facility]} rooms={[]} floors={[]} scope="building" status="ready" onRetry={() => {}}
    choice={{ facilityTypes: ['microwave'], roomCategories: [], onlyWorking: true }} />)
  expect(html).toContain('Device availability')
  expect(html).toContain('No devices here have been confirmed working yet.')
  expect(html).toContain('Has working units')
  expect(html).toContain('8 devices')
  const rooms = renderToStaticMarkup(<ExploreCategories facilities={[]} rooms={[]} floors={[]} scope="floor" status="ready" onRetry={() => {}}
    choice={{ facilityTypes: [], roomCategories: ['toilets'], onlyWorking: false }} />)
  expect(rooms).not.toContain('Device availability')
  expect(rooms).toContain('Combined search')
})
