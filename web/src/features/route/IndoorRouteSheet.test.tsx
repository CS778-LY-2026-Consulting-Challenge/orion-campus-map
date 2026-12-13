import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import type { IndoorRoute } from '../../map/indoorRoute'
import { IndoorRouteSheet } from './IndoorRouteSheet'
import type { IndoorRouteView } from './useIndoorRoute'

// A made-up walk. No University data is stored here.
const walk: IndoorRoute = {
  found: true, floorId: '900-2', line: [[0, 0], [0.0003, 0]], before: null, after: null, metres: 27,
  steps: [{ kind: 'from', name: 'the west entrance', room: false }, { kind: 'head', towards: 'east', metres: 27, stairs: false }, { kind: 'reach', name: 'Study area' }],
}
const choices = [{ place: 0, label: 'West entrance', found: true }, { place: 1, label: 'Nearest lift', found: false }]
const render = (route: IndoorRouteView, { picking = false, reverse = false } = {}) => renderToStaticMarkup(
  <IndoorRouteSheet name="Study area" floorName="2" route={route} picking={picking} reverse={reverse}
    onOther={() => {}} onPick={() => {}} onSwap={() => {}} onClose={() => {}} />)

it('offers only the places that a walk joins to the room, and shows the walk from the one in use', () => {
  const html = render({ status: 'ready', choices, other: { place: 0 }, result: walk })
  expect(html).toContain('West entrance')
  expect(html).not.toContain('Nearest lift')
  expect(html).toContain('25 m')
  expect(html).toContain('<li>Start at the west entrance</li>')
  expect(html).toContain('<li>Arrive at Study area</li>')
})

it('can walk from the room instead, to an entrance or another room', () => {
  const html = render({ status: 'ready', choices, other: { place: 0 }, result: walk }, { reverse: true })
  expect(html).toContain('From Study area')
  expect(html).toContain('Go to')
  expect(html).toContain('Walk to Study area instead')
})

it('names a tapped room as the other end', () => {
  const room = { floorId: '900-2', shape: null, point: [0, 0] as [number, number], name: 'Seminar Room', room: true }
  expect(render({ status: 'ready', choices, other: room, result: walk })).toContain('Seminar Room')
})

it('asks for a tap on the floor while a room or spot is being chosen', () => {
  const html = render({ status: 'ready', choices, other: null, result: null }, { picking: true })
  expect(html).toContain('Tap a room, or a spot, on the floor')
  expect(html).not.toContain('<ol')
})

it('says when nothing on the floor joins the two', () => {
  const html = render({ status: 'ready', choices, other: { place: 0 }, result: { found: false, reason: 'not-connected' } })
  expect(html).toContain('No path on this floor joins the two')
})
