import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import type { Facility } from '../../shared/types'
import { CategoryReview } from './CategoryReview'
import { REVIEW_AFTER_MS } from './facilityReview'

const now = Date.parse('2026-12-08T12:00:00Z')
const record = (id: string, age: number): Facility => ({ id, type: 'microwave', name: `Microwave ${id}`, floorId: 'test-0', roomId: null,
  point: [0, 0], details: null, quantity: 1, version: 1, state: { faultyCount: null, presence: 'present', condition: 'working', updatedAt: new Date(now - age).toISOString() } })
const records = [record('old-1', REVIEW_AFTER_MS * 2), record('old-2', REVIEW_AFTER_MS * 3), record('recent', 1)]
const render = (highlightedIds: string[]) => renderToStaticMarkup(<CategoryReview facilities={records} rooms={[]}
  highlightedIds={highlightedIds} now={now} onHighlight={() => {}} />)

it('shows the overdue quantity without replacing the category aggregate', () => {
  expect(render([])).toContain('2 overdue')
  expect(render([])).toContain('Status needs confirmation')
  expect(render([])).not.toContain('is-overdue')
  expect(render([])).not.toContain('Microwave old-1')
})
it('identifies just the overdue machines when their map selection is active', () => {
  const html = render(['old-1', 'old-2'])
  expect(html).toContain('Status needs confirmation')
  expect(html).toContain('Microwave old-1')
  expect(html).toContain('Microwave old-2')
  expect(html).not.toContain('On this floor')
  expect(html).not.toContain('Microwave recent')
  expect(html).toContain('aria-pressed="true"')
})
