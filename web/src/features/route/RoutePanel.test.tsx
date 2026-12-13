import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import type { CampusBuilding } from '../../map/adapter'
import type { Route } from '../../map/walking'
import { RoutePanel } from './RoutePanel'
import type { RouteChoice, WalkingRoute } from './useWalkingRoute'

// Made-up buildings and route. No University data is stored here.
const hall: CampusBuilding = { id: '900', code: '900', name: 'Test Hall', point: [0, 0], shape: [] }
const names = (code: string) => ({ '900': 'Test Hall', '901': 'Test Commons' })[code] ?? code
const empty: RouteChoice = { from: null, to: null, picking: 'from' }
const chosen: RouteChoice = { from: { point: [0, 0], building: null, label: 'My location' }, to: { point: [0, 0], building: '900', label: 'Test Hall' }, picking: 'to' }
let with3D: ReadonlySet<string> = new Set(['900'])
const render = (choice: RouteChoice, route: WalkingRoute) => renderToStaticMarkup(<RoutePanel choice={choice} route={route} buildings={[hall]} nameOf={names}
  onPicking={() => {}} onChoose={() => {}} onMyLocation={() => {}} onSwap={() => {}} onClose={() => {}} buildingsWith3D={with3D} onGoInside={() => {}} />)

const route: Route = {
  found: true, line: [[0, 0], [0.001, 0]], approach: null, after: null, metres: 152, minutes: 2, end: [0.001, 0],
  steps: [
    { kind: 'leave', code: '901', floor: 'G' },
    { kind: 'head', towards: 'east', metres: 152, stairs: false },
    { kind: 'arrive', code: '900', floor: '1' },
  ],
}

it('lets both ends be chosen: on the map, a building by name, or the student\'s position', () => {
  const html = render(empty, { status: 'ready', result: null })
  expect(html).toContain('Choose a start')
  expect(html).toContain('Choose a destination')
  expect(html).toContain('tap the map or a building on it, or find a building by code or name')
  expect(html).toContain('900 · Test Hall')
  expect(html).toContain('My location')
  expect(html).toContain('Swap start and destination')
})

it('shows the ends chosen, and the walk\'s time, length and steps', () => {
  const html = render(chosen, { status: 'ready', result: route })
  expect(html).toContain('My location')
  expect(html).toContain('2 min')
  expect(html).toContain('150 m')
  expect(html).toContain('<li>Leave Test Commons by its level G entrance</li>')
  expect(html).toContain('<li>Arrive at the level 1 entrance of Test Hall</li>')
  expect(html).toContain('Go inside Test Hall, level 1')
})

it('offers to go inside only a building that opens in 3D', () => {
  with3D = new Set()
  expect(render(chosen, { status: 'ready', result: route })).not.toContain('Go inside')
  with3D = new Set(['900'])
})

it('says plainly when there is no route, with no steps', () => {
  const html = render(chosen, { status: 'ready', result: { found: false, reason: 'not-connected' } })
  expect(html).toContain('No walking route joins the two')
  expect(html).not.toContain('<ol')
})
