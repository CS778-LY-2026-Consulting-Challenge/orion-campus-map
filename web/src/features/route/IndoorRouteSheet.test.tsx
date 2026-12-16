import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import type { IndoorRoute } from '../../map/indoorRoute'
import type { Floor, Room } from '../../shared/types'
import { IndoorRouteSheet } from './IndoorRouteSheet'
import type { IndoorChoice, IndoorRouteView } from './useIndoorRoute'
import { placed } from '../../test/placed'

// A made-up floor and walk. No University data is stored here.
const room: Room = { id: '900-2/900-201', floorId: '900-2', code: '900-201', name: 'Study area', kind: 'study', toiletType: null, ...placed('study'),
  shape: [[[[0, 0], [1, 0], [1, 1], [0, 0]]]], point: [0.5, 0.5], details: null }
const floors: Floor[] = [0, 1, 2].map((order) => ({ id: `900-${order}`, buildingId: '900', name: `${order}`, order, shape: [] }))
const walk: IndoorRoute = {
  found: true, legs: [{ floorId: '900-2', line: [[0, 0], [0.0003, 0]] }], before: null, after: null, metres: 27,
  steps: [{ kind: 'from', name: 'the west entrance', room: false }, { kind: 'head', towards: 'east', metres: 27, stairs: false }, { kind: 'reach', name: 'Study area' }],
}
const places = [{ place: 0, label: 'West entrance' }, { place: 1, label: 'Nearest lift' }]
const empty: IndoorChoice = { floorId: '900-2', from: null, to: null, picking: 'from', avoidStairs: false }
const chosen: IndoorChoice = { floorId: '900-2', from: { place: 0, label: 'West entrance' }, to: { kind: 'room', floorId: '900-2', shape: null, point: [0, 0], name: 'Study area', label: 'Study area' }, picking: 'to', avoidStairs: false }
const render = (choice: IndoorChoice, route: IndoorRouteView) => renderToStaticMarkup(
  <IndoorRouteSheet choice={choice} route={route} floors={floors} rooms={[room]} onPicking={() => {}} onChoose={() => {}} onSwap={() => {}}
    onAvoidStairs={() => {}} onShowFloor={() => {}} onClose={() => {}} />)

it('lets both ends be chosen freely: a room or spot on the floor, a room by code, or a place on the floor', () => {
  const html = render(empty, { status: 'ready', places, result: null })
  expect(html).toContain('Choose a start')
  expect(html).toContain('Choose a destination')
  expect(html).toContain('tap a room or a spot on any floor')
  expect(html).toContain('900-201 · Study area · Floor 2')
  expect(html).toContain('Avoid stairs')
  expect(html).toContain('West entrance')
  expect(html).toContain('Nearest lift')
  expect(html).toContain('Swap start and destination')
  expect(html).not.toContain('location')
})

it('shows the ends chosen and the walk between them', () => {
  const html = render(chosen, { status: 'ready', places, result: walk })
  expect(html).toContain('25 m')
  expect(html).toContain('on Floor 2')
  expect(html).toContain('<li><span>Start at the west entrance</span></li>')
  expect(html).toContain('<li><span>Arrive at Study area</span></li>')
})

it('shows a walk between floors, with a button to bring each of its floors into view', () => {
  const between: IndoorRoute = {
    ...walk,
    legs: [{ floorId: '900-0', line: [[0, 0], [0.0001, 0]] }, { floorId: '900-2', line: [[0, 0], [0.0002, 0]] }],
    steps: [walk.steps[0], { kind: 'floor', by: 'lift', up: true, floors: 2, floorId: '900-2', name: '2' }, walk.steps[2]],
  }
  const html = render(chosen, { status: 'ready', places, result: between })
  expect(html).toContain('from Floor 0 to Floor 2')
  expect(html).toContain('Take the lift up to Floor 2')
  expect(html).toContain('Show Floor 0')
  expect(html).toContain('Show Floor 2')
})

it('says when only a way with stairs joins the two', () => {
  const html = render({ ...chosen, avoidStairs: true }, { status: 'ready', places, result: { found: false, reason: 'stairs-only' } })
  expect(html).toContain('Every way there takes stairs or steps')
})

it('says when nothing in the building joins the two', () => {
  const html = render(chosen, { status: 'ready', places, result: { found: false, reason: 'not-connected' } })
  expect(html).toContain('No path in this building joins the two')
})
