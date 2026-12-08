import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { FacilityCollection } from './FacilityCollection'
import { OverviewSheet } from './OverviewSheet'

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

it('keeps the merged floor-progress slot inside the overview and hides it until facilities load', async () => {
  const { FloorOverviewSheet } = await import('./FloorOverviewSheet')
  const render = (status: 'ready' | 'loading') => renderToStaticMarkup(<FloorOverviewSheet
    floor={{ id: 'test-0', buildingId: 'test', name: '0', order: 0, shape: [] }}
    floorInfo={<span>Floor progress content</span>} rooms={[]} facilities={[]} highlightedIds={[]} status={status}
    onRetry={() => {}} onSelect={() => {}} onHighlight={() => {}} onClose={() => {}}>
    {null}
  </FloorOverviewSheet>)
  expect(render('ready')).toContain('Floor progress content')
  expect(render('loading')).not.toContain('Floor progress content')
})

it('does not repeat a zero count or an empty list underneath the purple exploration card', async () => {
  const { FloorOverviewSheet } = await import('./FloorOverviewSheet')
  const html = renderToStaticMarkup(<FloorOverviewSheet
    floor={{ id: 'test-0', buildingId: 'test', name: '0', order: 0, shape: [] }}
    floorInfo={<button type="button">Add a facility</button>} rooms={[]} facilities={[]} highlightedIds={[]} status="ready"
    onRetry={() => {}} onSelect={() => {}} onHighlight={() => {}} onClose={() => {}}>{null}</FloorOverviewSheet>)
  expect(html.match(/Add a facility/g)).toHaveLength(1)
  expect(html).not.toContain('Recorded facilities')
  expect(html).not.toContain('No facilities recorded yet')
  expect(html).not.toContain('floor-summary-actions')
  expect(html).toContain('<details class="b3d-key">')
  expect(html.match(/Map key/g)).toHaveLength(1)
  expect(html).not.toContain('b3d-key-count')
})
