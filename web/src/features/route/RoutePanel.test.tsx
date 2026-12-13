import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import type { CampusBuilding } from '../../map/adapter'
import type { Route } from '../../map/walking'
import { RoutePanel } from './RoutePanel'
import type { WalkingRoute } from './useWalkingRoute'

// Made-up buildings and route. No University data is stored here.
const to: CampusBuilding = { id: '900', code: '900', name: 'Test Hall', point: [0, 0], shape: [] }
const names = (code: string) => ({ '900': 'Test Hall', '901': 'Test Commons' })[code] ?? code
const render = (route: WalkingRoute) => renderToStaticMarkup(<RoutePanel to={to} route={route} nameOf={names} onClose={() => {}} />)

const route: Route = {
  found: true, line: [[0, 0], [0.001, 0]], approach: null, metres: 152, minutes: 2, door: [0.001, 0],
  steps: [
    { kind: 'leave', code: '901', floor: 'G' },
    { kind: 'head', towards: 'east', metres: 152, stairs: false },
    { kind: 'arrive', code: '900', floor: '1' },
  ],
}

it('asks for a start chosen on the map, never for the location', () => {
  const html = render({ status: 'ready', result: null })
  expect(html).toContain('Tap the map where you are starting from')
  expect(html).toContain('press Enter on the map')
})

it('shows the walk\'s time, length and steps', () => {
  const html = render({ status: 'ready', result: route })
  expect(html).toContain('2 min')
  expect(html).toContain('150 m')
  expect(html).toContain('<li>Leave Test Commons by its level G entrance</li>')
  expect(html).toContain('<li>Arrive at the level 1 entrance of Test Hall</li>')
  expect(html).toContain('Tap the map again to change the start')
})

it('names the building the walk goes into, and its floor', () => {
  const html = renderToStaticMarkup(<RoutePanel to={to} route={{ status: 'ready', result: route }} nameOf={names} onClose={() => {}} onGoInside={() => {}} />)
  expect(html).toContain('Go inside Test Hall, level 1')
})

it('says plainly when there is no route, with no steps', () => {
  const html = render({ status: 'ready', result: { found: false, reason: 'not-connected' } })
  expect(html).toContain('No walking route joins that start to the building')
  expect(html).not.toContain('<ol')
})

it('does not ask for another start when the building has no entrance on the paths', () => {
  const html = render({ status: 'ready', result: { found: false, reason: 'no-doors' } })
  expect(html).toContain('Test Hall&#x27;s entrances are not on the campus paths')
  expect(html).not.toContain('Tap the map')
})

it('offers to try again when the paths cannot be loaded', () => {
  const html = render({ status: 'failed', retry: () => {} })
  expect(html).toContain('The campus paths could not be loaded')
  expect(html).toContain('Try again')
})
