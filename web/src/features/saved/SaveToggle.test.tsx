import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { savedPlaces } from './savedPlaces'
import { SaveToggle } from './SaveToggle'

it('tells a screen reader whether the place is saved', () => {
  const place = { kind: 'room', id: 'toggle-room', buildingCode: '315', name: 'Quiet room' } as const
  expect(renderToStaticMarkup(<SaveToggle place={place} />)).toMatch(/aria-pressed="false".*Save<\/span>/)
  savedPlaces().toggle(place)
  expect(renderToStaticMarkup(<SaveToggle place={place} />)).toMatch(/aria-pressed="true".*Saved<\/span>/)
})

it('lists nothing saved with a hint, and saved places with a way to open and unsave them', async () => {
  const { SavedPlacesList } = await import('./SavedPlacesList')
  const buildings = [{ id: 'b', code: '901', name: 'Demo Hall', shape: [], point: [0, 0] }] as never
  const empty = renderToStaticMarkup(<SavedPlacesList buildings={buildings} onOpen={() => {}} />)
  expect(empty).toContain('Saved places')
  savedPlaces().toggle({ kind: 'building', id: '901', buildingCode: '901', name: 'Demo Hall' })
  const html = renderToStaticMarkup(<SavedPlacesList buildings={buildings} onOpen={() => {}} />)
  expect(html).toMatch(/<strong>Demo Hall<\/strong><small>Building<\/small>/)
  expect(html).toContain('aria-pressed="true"')
  expect(empty === html).toBe(false)
})

it('keeps saved places, and says they were not checked, when the campus map failed to load', async () => {
  const { SavedPlacesList } = await import('./SavedPlacesList')
  savedPlaces().toggle({ kind: 'building', id: '902', buildingCode: '902', name: 'Kept Hall' })
  const html = renderToStaticMarkup(<SavedPlacesList buildings={null} onOpen={() => {}} />)
  expect(html).toContain('<strong>Kept Hall</strong>')
  expect(html).not.toContain('Nothing saved yet')
  expect(html).toContain("Some places couldn&#x27;t be checked right now")
})
