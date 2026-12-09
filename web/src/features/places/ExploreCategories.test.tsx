import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import type { Facility } from '../../shared/types'
import { ExploreCategories } from './ExploreCategories'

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

it('places availability in facility results, keeps an empty result recoverable and leaves room results alone', () => {
  const html = renderToStaticMarkup(<ExploreCategories facilities={[facility]} rooms={[]} floors={[]} scope="building" status="ready" onRetry={() => {}}
    choice={{ facilityTypes: ['microwave'], roomKinds: [], onlyWorking: true }} />)
  expect(html).toContain('Device availability')
  expect(html).toContain('No devices here have been confirmed working yet.')
  expect(html).toContain('Has working units')
  expect(html).toContain('8 devices')
  const rooms = renderToStaticMarkup(<ExploreCategories facilities={[]} rooms={[]} floors={[]} scope="floor" status="ready" onRetry={() => {}}
    choice={{ facilityTypes: [], roomKinds: ['toilet'], onlyWorking: false }} />)
  expect(rooms).not.toContain('Device availability')
  expect(rooms).toContain('Combined search')
})
