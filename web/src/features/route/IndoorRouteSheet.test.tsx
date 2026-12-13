import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import type { IndoorRoute } from '../../map/indoorRoute'
import type { Room } from '../../shared/types'
import { IndoorRouteSheet } from './IndoorRouteSheet'
import type { IndoorChoice, IndoorRouteView } from './useIndoorRoute'

// A made-up floor and walk. No University data is stored here.
const room: Room = { id: '900-2/900-201', floorId: '900-2', code: '900-201', name: 'Study area', kind: 'study', toiletType: null,
  shape: [[[[0, 0], [1, 0], [1, 1], [0, 0]]]], point: [0.5, 0.5], details: null }
const walk: IndoorRoute = {
  found: true, floorId: '900-2', line: [[0, 0], [0.0003, 0]], before: null, after: null, metres: 27,
  steps: [{ kind: 'from', name: 'the west entrance', room: false }, { kind: 'head', towards: 'east', metres: 27, stairs: false }, { kind: 'reach', name: 'Study area' }],
}
const places = [{ place: 0, label: 'West entrance' }, { place: 1, label: 'Nearest lift' }]
const empty: IndoorChoice = { floorId: '900-2', from: null, to: null, picking: 'from' }
const chosen: IndoorChoice = { floorId: '900-2', from: { place: 0, label: 'West entrance' }, to: { kind: 'room', floorId: '900-2', shape: null, point: [0, 0], name: 'Study area', label: 'Study area' }, picking: 'to' }
const render = (choice: IndoorChoice, route: IndoorRouteView) => renderToStaticMarkup(
  <IndoorRouteSheet choice={choice} floorName="2" route={route} rooms={[room]} onPicking={() => {}} onChoose={() => {}} onSwap={() => {}} onClose={() => {}} />)

it('lets both ends be chosen freely: a room or spot on the floor, a room by code, or a place on the floor', () => {
  const html = render(empty, { status: 'ready', places, result: null })
  expect(html).toContain('Choose a start')
  expect(html).toContain('Choose a destination')
  expect(html).toContain('tap a room or a spot on the floor')
  expect(html).toContain('900-201 · Study area')
  expect(html).toContain('West entrance')
  expect(html).toContain('Nearest lift')
  expect(html).toContain('Swap start and destination')
  expect(html).not.toContain('location')
})

it('shows the ends chosen and the walk between them', () => {
  const html = render(chosen, { status: 'ready', places, result: walk })
  expect(html).toContain('25 m')
  expect(html).toContain('<li>Start at the west entrance</li>')
  expect(html).toContain('<li>Arrive at Study area</li>')
})

it('says when nothing on the floor joins the two', () => {
  const html = render(chosen, { status: 'ready', places, result: { found: false, reason: 'not-connected' } })
  expect(html).toContain('No path on this floor joins the two')
})
