import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { TeamUpdates } from './TeamUpdates'

// Made-up building; not a real one.
const building = { id: 'T1', name: 'Demo Hall' }
const render = (props: Partial<Parameters<typeof TeamUpdates>[0]> = {}) => renderToStaticMarkup(
  <TeamUpdates building={building} buildingFailed={false} passphrase={null} onPassphrase={() => {}} onClose={() => {}} {...props} />,
)

it('asks for the team passphrase before showing any update', () => {
  const html = render()
  expect(html).toContain('<label for="team-passphrase">Team passphrase</label>')
  expect(html).toContain('type="password"')
  expect(html).toContain('Show updates')
  expect(html).not.toContain('Loading updates')
})

it('waits for the building before the passphrase can be sent', () => {
  expect(render({ building: null })).toMatch(/<button type="submit" disabled="">Show updates<\/button>/)
  expect(render({ building: null, buildingFailed: true })).toContain('The building could not be loaded.')
})

it('loads the list once the passphrase is known', () => {
  const html = render({ passphrase: 'team secret' })
  expect(html).toContain('Loading updates…')
  expect(html).toContain('>Lock</button>')
  expect(html).not.toContain('team secret')
})
