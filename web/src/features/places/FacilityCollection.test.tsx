import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import type { Facility, Room } from '../../shared/types'
import { FacilityCollection } from './FacilityCollection'
import { OverviewSheet } from './OverviewSheet'
import { placed } from '../../test/placed'

it('distinguishes unavailable data from a real zero total', () => {
  const render = (status: 'loading' | 'failed' | 'ready') => renderToStaticMarkup(
    <FacilityCollection status={status} onRetry={() => {}} facilities={[]} onSelect={() => {}} />,
  )
  expect(render('loading')).toContain('Loading recorded facilities')
  expect(render('loading')).not.toContain('Recorded facilities <span>0')
  expect(render('failed')).toContain('Retry')
  expect(render('failed')).not.toContain('No facilities recorded yet')
  expect(render('ready')).toContain('No facilities recorded yet')
})

it('keeps heading semantics and exposes standard buttons for card controls', () => {
  const html = renderToStaticMarkup(<OverviewSheet label="Overview" eyebrow="Building" title="Test building"
    closeLabel="Close information" onClose={() => {}}>Information</OverviewSheet>)
  expect(html).toContain('<h2 tabindex="-1">Test building</h2>')
  expect(html).toContain('type="button" class="place-sheet-close" aria-label="Collapse information"')
  expect(html).toContain('aria-expanded="true"')
  expect(html).not.toContain('role="button"')
})

it('shows the guardian status only after facilities have loaded', async () => {
  const { FloorOverviewSheet } = await import('./FloorOverviewSheet')
  const render = (status: 'ready' | 'loading') => renderToStaticMarkup(<FloorOverviewSheet
    floor={{ id: 'test-0', buildingId: 'test', name: '0', order: 0, shape: [] }}
    rooms={[]} facilities={[]} status={status}
    onRetry={() => {}} onOpen={() => {}} onHighlight={() => {}} onClose={() => {}}>
    {null}
  </FloorOverviewSheet>)
  expect(render('ready')).toContain('Community information check-in')
  expect(render('loading')).not.toContain('Community information check-in')
})

it('invites exploration without a redundant zero total', async () => {
  const { FloorOverviewSheet } = await import('./FloorOverviewSheet')
  const html = renderToStaticMarkup(<FloorOverviewSheet
    floor={{ id: 'test-0', buildingId: 'test', name: '0', order: 0, shape: [] }}
    onAdd={() => {}} rooms={[]} facilities={[]} status="ready"
    onRetry={() => {}} onOpen={() => {}} onHighlight={() => {}} onClose={() => {}}>{null}</FloorOverviewSheet>)
  expect(html).toContain('Add facility')
  expect(html).not.toContain('Recorded facilities')
  expect(html).toContain('No facility records yet')
  expect(html).not.toContain('floor-summary-actions')
})

const facility: Facility = { id: 'one', type: 'microwave', name: 'Microwave', floorId: 'test-0', roomId: null, point: [0, 0], details: null, quantity: 1, version: 1, state: { faultyCount: null, condition: 'working', presence: 'present', updatedAt: null } }
const room: Room = { id: 'study-room', floorId: 'test-0', code: null, name: 'Study room', kind: 'study', toiletType: null, ...placed('study'), shape: null, point: [0, 0], details: null }

it('lists study spaces and toilets from the map data as rooms, after the recorded facilities', () => {
  const mapRooms: Room[] = [
    room, { ...room, id: 'another-study-room' },
    { ...room, id: 'wc', name: 'WC', kind: 'toilet', toiletType: null, ...placed('toilet') },
    // Never offered: a restricted study room, a prayer room. Teaching rooms appear under more types.
    { ...room, id: 'staff-study', name: 'Staff only study' },
    { ...room, id: 'prayer', name: 'Prayer room' },
    { ...room, id: 'lecture', name: 'Lecture theatre', kind: 'teaching', toiletType: null, ...placed('teaching') },
  ]
  const html = renderToStaticMarkup(<FacilityCollection status="ready" onRetry={() => {}} facilities={[facility]}
    mapRooms={mapRooms} onSelect={() => {}} onHighlight={() => {}} />)
  expect(html).toContain('Recorded facilities <span>1</span>')
  expect(html.indexOf('Recorded facilities')).toBeLessThan(html.indexOf('Rooms on the University map'))
  expect(html).toContain('Highlight 2 Study space rooms on map')
  expect(html).toContain('Highlight 1 Toilets and showers rooms on map')
  expect(html).toContain('More room types')
  expect(html).not.toContain('Highlight 1 Learning spaces rooms on map')
})

it('shows the rooms on the map while facilities load, after loading fails, and when none is recorded', () => {
  const wc: Room = { ...room, id: 'wc', name: 'WC', kind: 'toilet', toiletType: null, ...placed('toilet') }
  for (const status of ['loading', 'failed', 'ready'] as const) {
    const html = renderToStaticMarkup(<FacilityCollection status={status} onRetry={() => {}} facilities={[]}
      mapRooms={[wc]} onSelect={() => {}} onHighlight={() => {}} />)
    expect(html).toContain('Highlight 1 Toilets and showers rooms on map')
  }
})
