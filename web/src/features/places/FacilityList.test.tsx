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

it('includes this building’s mapped study spaces in the shared category list without counting a saved room twice', () => {
  const room = { id: 'study-room', floorId: 'test-0', code: null, name: 'Study room', kind: 'study' as const, shape: null, point: [0, 0] as [number, number], details: null }
  const study: Facility = { ...facility, id: 'study-record', type: 'study', roomId: room.id }
  const html = renderToStaticMarkup(<FacilityList facilities={[facility, study]} studyRooms={[room, { ...room, id: 'another-study-room' }]} onSelect={() => {}} onHighlight={() => {}} />)
  expect(html).toContain('Recorded facilities <span>3</span>')
  expect(html).toContain('Study space')
  expect(html).toContain('facility-category-total">2</span>')
  expect(html).not.toContain('Explore study areas')
  expect(html).toContain('Highlight 2 Study space facilities on map')
  expect(html).toContain('1 working · 1 unknown')
  expect(html).not.toContain('facility-count-row')
})

it('shows the same category selection when the list is recreated on another view', () => {
  const render = (ids: string[]) => renderToStaticMarkup(<FacilityList facilities={[facility]}
    highlightedIds={ids} onSelect={() => {}} onHighlight={() => {}} />)
  expect(render(['one', 'a-machine-on-another-floor'])).toContain('aria-pressed="true"')
  expect(render(['one'])).toContain('Microwave highlighted on the map.')
  expect(render([])).toContain('aria-pressed="false"')
  expect(render([])).not.toContain('Microwave highlighted on the map.')
})
