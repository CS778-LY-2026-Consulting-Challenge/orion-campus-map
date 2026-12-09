import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import type { Facility } from '../../shared/types'
import { FacilityList } from './FacilityList'
const facility: Facility = { id: 'one', type: 'microwave', name: 'Microwave', floorId: 'test-0', roomId: null, point: [0, 0], details: null, quantity: 1, version: 1, state: { faultyCount: null, condition: 'working', presence: 'present', updatedAt: null } }
it('summarizes machines as category rows with counts and map targeting rather than filter chips', () => {
  const html = renderToStaticMarkup(<FacilityList facilities={[facility, { ...facility, id: 'two', quantity: 1, version: 1, state: { ...facility.state, condition: 'not-working' } }]} onSelect={() => {}} onHighlight={() => {}} />)
  expect(html).toContain('Highlight 2 Microwave facilities on map')
  expect(html).toContain('1 working · 1 not working')
  expect(html).toContain('facility-category-total">2</span>')
  expect(html).not.toContain('facility-category-counts')
  expect(html).not.toContain('All <span>')
})
it('counts a group by how many it holds, and the rest of a group with some not working as unknown', () => {
  const group: Facility = { ...facility, id: 'group', quantity: 8, state: { ...facility.state, condition: 'not-working', faultyCount: 2 } }
  const html = renderToStaticMarkup(<FacilityList facilities={[facility, group]} onSelect={() => {}} onHighlight={() => {}} />)
  expect(html).toContain('1 working · 2 not working · 6 unknown')
  expect(html).toContain('facility-category-total">9</span>')
  expect(html).toContain('Recorded facilities <span>9</span>')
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

it('counts only checked working units in partial groups, leaving unchecked units unknown', () => {
  const partial: Facility = { ...facility, quantity: 8, state: { condition: 'partial', presence: 'present', workingCount: 6, faultyCount: 0, updatedAt: null } }
  const render = (item: Facility) => renderToStaticMarkup(<FacilityList facilities={[item]} onSelect={() => {}} onHighlight={() => {}} />)
  expect(render(partial)).toContain('6 working · 2 unknown')
  expect(render({ ...partial, state: { ...partial.state, faultyCount: 2 } })).toContain('6 working · 2 not working')
})
