import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import type { Facility } from '../../shared/types'
import { FacilityList } from './FacilityList'
const facility: Facility = { id: 'one', type: 'microwave', name: 'Microwave', floorId: 'test-0', roomId: null, point: [0, 0], details: null, state: { condition: 'working', presence: 'present', updatedAt: null } }
it('summarizes machines as category rows with counts and map targeting rather than filter chips', () => {
  const html = renderToStaticMarkup(<FacilityList facilities={[facility, { ...facility, id: 'two', state: { ...facility.state, condition: 'not-working' } }, { ...facility, id: 'demo-one' }]} onSelect={() => {}} onHighlight={() => {}} />)
  expect(html).toContain('Highlight 2 Microwave facilities on map')
  expect(html).toContain('1 working · 1 not working')
  expect(html).toContain('facility-category-total">2</span>')
  expect(html).not.toContain('facility-category-counts')
  expect(html).not.toContain('All <span>')
  expect(html).toContain('Demo examples')
})
it('keeps individual machine rows for an exact-location collection', () => {
  const html = renderToStaticMarkup(<FacilityList facilities={[facility, { ...facility, id: 'two', name: 'Second microwave' }]} onSelect={() => {}} />)
  expect(html).toContain('Second microwave')
  expect(html).not.toContain('Highlight 2')
})

it('shows the same category selection when the list is recreated on another view', () => {
  const render = (ids: string[]) => renderToStaticMarkup(<FacilityList facilities={[facility]}
    highlightedIds={ids} onSelect={() => {}} onHighlight={() => {}} />)
  expect(render(['one', 'a-machine-on-another-floor'])).toContain('aria-pressed="true"')
  expect(render(['one'])).toContain('Microwave highlighted on the map.')
  expect(render([])).toContain('aria-pressed="false"')
  expect(render([])).not.toContain('Microwave highlighted on the map.')
})
