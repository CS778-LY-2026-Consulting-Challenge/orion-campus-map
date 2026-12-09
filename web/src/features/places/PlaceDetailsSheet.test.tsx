import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { BuildingData, Facility } from '../../shared/types'
import { PlaceCardContent } from './PlaceCardContent'
import { resolvePlaceDetails } from './placeDetails'
import { PlaceDetailsSheet } from './PlaceDetailsSheet'
import { StateUpdate } from './StateUpdate'
import { MoveFacilitySheet } from './MoveFacilitySheet'

const building: BuildingData = {
  building: { id: 'demo', code: 'D01', name: 'Demo Hall', entranceFloorId: 'demo-0', shape: [] },
  floors: [{ id: 'demo-0', buildingId: 'demo', name: '0', order: 0, shape: [] }],
  rooms: [{ id: 'demo-0/D01-001', floorId: 'demo-0', code: 'D01-001', name: 'Study room', kind: 'study', toiletType: null, shape: null, point: [174.7, -36.8], details: 'Quiet study area.' }],
}

const facility: Facility = {
  id: 'water-1', type: 'water', floorId: 'demo-0', roomId: 'demo-0/D01-001',
  point: [174.7, -36.8], name: 'Bottle refill', details: 'Cold drinking water.',
  state: { condition: 'unknown', presence: 'unknown', updatedAt: null },
}

describe('place detail cards', () => {
  it('shows facility location, details, both unknown states and no date when unreported', () => {
    const details = resolvePlaceDetails({ kind: 'facility', id: facility.id }, building, [facility])!
    const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}} />)
    expect(html).toContain('Bottle refill')
    expect(html).toContain('Water')
    expect(html).toContain('<strong>Demo Hall</strong>')
    expect(html).toContain('Floor 0 · D01-001')
    expect(html).toContain('Cold drinking water.')
    expect(html).toContain('Condition')
    expect(html).toContain('Presence')
    expect(html.match(/>Unknown</g)).toHaveLength(2)
    expect(html).toContain('Condition and presence unknown')
    expect(html).not.toContain('Last updated')
    expect(html).not.toContain('<time')
  })

  it('shows words and the reported date when a facility has known states', () => {
    const reported: Facility = { ...facility, state: { condition: 'working', presence: 'present', updatedAt: '2026-12-03T00:00:00Z' } }
    const details = resolvePlaceDetails({ kind: 'facility', id: reported.id }, building, [reported])!
    const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}} />)
    expect(html).toContain('Working')
    expect(html).toContain('Present')
    expect(html).toContain('Last updated')
    expect(html).toContain('dateTime="2026-12-03T00:00:00Z"')
  })

  it('keeps a reported state visible when the other state is unknown', () => {
    const reported: Facility = { ...facility, state: { ...facility.state, presence: 'present' } }
    const details = resolvePlaceDetails({ kind: 'facility', id: reported.id }, building, [reported])!
    const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}} />)
    expect(html).toContain('Present')
    expect(html).toContain('Unknown')
    expect(html).not.toContain('Condition and presence unknown')
  })

  it('shows room information without inventing facility states', () => {
    const details = resolvePlaceDetails({ kind: 'room', id: building.rooms[0].id }, building, [])!
    const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}} />)
    expect(html).toContain('Study room')
    expect(html).toContain('Study space')
    expect(html).toContain('D01-001')
    expect(html).toContain('Quiet study area.')
    expect(html).not.toContain('Condition and presence unknown')
    expect(html).not.toContain('class="place-states"')
    expect(html).not.toContain('Last updated')
  })

  it('shows the full building, floor, code and type fields in expanded cards', () => {
    const facilityDetails = resolvePlaceDetails({ kind: 'facility', id: facility.id }, building, [facility])!
    const roomDetails = resolvePlaceDetails({ kind: 'room', id: building.rooms[0].id }, building, [])!
    const facilityHtml = renderToStaticMarkup(<PlaceCardContent details={facilityDetails} building={building.building}
      typeLabel="Water" expanded />)
    const roomHtml = renderToStaticMarkup(<PlaceCardContent details={roomDetails} building={building.building}
      typeLabel="Study space" expanded />)
    for (const html of [facilityHtml, roomHtml]) {
      expect(html).toContain('Demo Hall (D01)')
      expect(html).toContain('D01-001')
      expect(html).toContain('<dt>Floor</dt><dd>0</dd>')
      expect(html).toContain('<dt>Type</dt>')
      expect(html).not.toContain('Condition and presence unknown')
    }
  })

  it('offers a one-tap update on a facility card that can be saved', () => {
    const details = resolvePlaceDetails({ kind: 'facility', id: facility.id }, building, [facility])!
    const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}}
      onUpdateState={async () => {}} />)
    expect(html).toContain('Is it working right now?')
    for (const answer of ['Working', 'Not working', 'Not there']) expect(html).toContain(`aria-pressed="false">${answer}</button>`)
  })

  it('offers no update on a room card, or where the facility cannot be saved', () => {
    const roomDetails = resolvePlaceDetails({ kind: 'room', id: building.rooms[0].id }, building, [])!
    const facilityDetails = resolvePlaceDetails({ kind: 'facility', id: facility.id }, building, [facility])!
    const roomHtml = renderToStaticMarkup(<PlaceDetailsSheet details={roomDetails} building={building.building} onClose={() => {}}
      onUpdateState={async () => {}} />)
    const demoHtml = renderToStaticMarkup(<PlaceDetailsSheet details={facilityDetails} building={building.building} onClose={() => {}} />)
    expect(roomHtml).not.toContain('Is it working right now?')
    expect(demoHtml).not.toContain('Is it working right now?')
  })

  it('shows Not saved with Retry after a failed save, with the choice kept', () => {
    const html = renderToStaticMarkup(<StateUpdate current={facility.state} onChoose={() => {}} onRetry={() => {}}
      status={{ phase: 'failed', choice: 'not-working', requestId: 'request-1', reason: 'Check your connection and try again.' }} />)
    expect(html).toContain('Not saved yet.')
    expect(html).toContain('Your choice is kept.')
    expect(html).toContain('aria-pressed="true">Not working</button>')
    expect(html).toContain('>Retry</button>')
  })

  it('shows Saving while a save is on its way, with the answers paused', () => {
    const html = renderToStaticMarkup(<StateUpdate current={facility.state} onChoose={() => {}} onRetry={() => {}} status={{ phase: 'saving', choice: 'working' }} />)
    expect(html).toContain('Saving…')
    expect(html.match(/disabled=""/g)).toHaveLength(3)
    expect(html).not.toContain('Retry')
  })

  it('says a state saved a moment ago was updated just now', () => {
    const saved: Facility = { ...facility, state: { condition: 'working', presence: 'present', updatedAt: new Date().toISOString() } }
    const details = resolvePlaceDetails({ kind: 'facility', id: saved.id }, building, [saved])!
    const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}} />)
    expect(html).toContain('Last updated <time')
    expect(html).toContain('>just now</time>')
  })

  it('finds no place when the selected facility was removed', () => {
    expect(resolvePlaceDetails({ kind: 'facility', id: facility.id }, building, [])).toBeNull()
  })

  it('shows a facility placed on a floor outside a room', () => {
    const corridorFacility: Facility = { ...facility, roomId: null }
    const details = resolvePlaceDetails({ kind: 'facility', id: corridorFacility.id }, building, [corridorFacility])!
    const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}} />)
    expect(html).toContain('<strong>Demo Hall</strong>')
    expect(html).toContain('Floor 0 · No room code')
  })
})

it('makes confirming a known state primary and keeps adding nearby a secondary action', () => {
  const saved: Facility = { ...facility, state: { condition: 'not-working', presence: 'present', updatedAt: '2026-12-08T01:00:00Z' } }
  const details = resolvePlaceDetails({ kind: 'facility', id: saved.id }, building, [saved])!
  const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}} onUpdateState={async () => {}} onAddHere={() => {}} />)
  expect(html).toContain('Confirm status')
  expect(html).toContain('Update status')
  expect(html).toContain('Condition: Not working')
  expect(html).toContain('Presence: Present')
  expect(html).toContain('class="state-update-choices" hidden=""')
  expect(html.indexOf('Confirm status')).toBeLessThan(html.indexOf('Add another facility nearby'))
})

it('lists all recorded room facilities and their states without requiring a map filter', () => {
  const details = resolvePlaceDetails({ kind: 'room', id: building.rooms[0].id }, building, [])!
  const other: Facility = { ...facility, id: 'printer', type: 'other', name: 'Printer', state: { condition: 'not-working', presence: 'present', updatedAt: null } }
  const elsewhere: Facility = { ...facility, id: 'elsewhere', name: 'Outside this room', roomId: null }
  const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} facilityCollection={{ facilities: [facility, other, elsewhere], status: 'ready', retry: () => {} }} onSelectFacility={() => {}} onClose={() => {}} />)
  expect(html).toContain('Recorded facilities <span>2</span>')
  expect(html).toContain('Bottle refill')
  expect(html).toContain('Printer')
  expect(html).toContain('Not working')
  expect(html).not.toContain('Outside this room')
  expect(html).not.toContain('class="place-states"')
})

it('says no facilities are recorded rather than claiming the room has none', () => {
  const details = resolvePlaceDetails({ kind: 'room', id: building.rooms[0].id }, building, [])!
  const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} facilityCollection={{ facilities: [], status: 'ready', retry: () => {} }} onSelectFacility={() => {}} onClose={() => {}} />)
  expect(html).toContain('No facilities recorded yet.')
  expect(html).not.toContain('Condition and presence unknown')
})

it('shows information needing an update independently of whether the facility is working', () => {
  const renderReport = (updatedAt: string) => {
    const item: Facility = { ...facility, state: { condition: 'working', presence: 'present', updatedAt } }
    const details = resolvePlaceDetails({ kind: 'facility', id: item.id }, building, [item])!
    return renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}} />)
  }
  const old = renderReport(new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString())
  expect(old).toContain('Working')
  expect(old).toContain('Needs update')
  expect(old).toContain('Last report is over 24 hours old')
  const fresh = renderReport(new Date().toISOString())
  expect(fresh).toContain('Working')
  expect(fresh).not.toContain('Needs update')
  expect(fresh).toContain('Recently checked')
})

it('does not ask to confirm a report just saved from the card, and still offers to change it', () => {
  const saved = { condition: 'working' as const, presence: 'present' as const, updatedAt: new Date().toISOString() }
  const html = renderToStaticMarkup(<StateUpdate current={saved} onChoose={() => {}} onRetry={() => {}} status={{ phase: 'saved', choice: 'working' }} />)
  expect(html).not.toContain('Confirm status')
  expect(html).toContain('Update status')
  expect(html).toContain('Saved for everyone. Thanks!')
})

it('offers to move or remove a facility that can be saved, and not a room', () => {
  const details = resolvePlaceDetails({ kind: 'facility', id: facility.id }, building, [facility])!
  const roomDetails = resolvePlaceDetails({ kind: 'room', id: building.rooms[0].id }, building, [])!
  const corrections = { onMove: () => {}, onRemove: async () => {} }
  const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}} {...corrections} />)
  const roomHtml = renderToStaticMarkup(<PlaceDetailsSheet details={roomDetails} building={building.building} onClose={() => {}} {...corrections} />)
  const readOnlyHtml = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}} />)
  expect(html).toContain('Something wrong?')
  expect(html).toContain('Move</button>')
  expect(html).toContain('Remove</button>')
  expect(roomHtml).not.toContain('Something wrong?')
  expect(readOnlyHtml).not.toContain('Something wrong?')
})

it('asks for the new spot before offering to save a move, and shows where the facility is now', () => {
  const props = { building, facility, onSave: async () => {}, onLockChange: () => {}, onClose: () => {} }
  const picking = renderToStaticMarkup(<MoveFacilitySheet {...props} location={null} />)
  const picked = renderToStaticMarkup(<MoveFacilitySheet {...props} location={{ floorId: 'demo-0', roomId: null, point: [174.71, -36.81] }} />)
  expect(picking).toContain('Where is the bottle refill?')
  expect(picking).toContain('Now: Floor 0 · Study room (D01-001)')
  expect(picking).not.toContain('Save new position')
  expect(picked).toContain('Move bottle refill here?')
  expect(picked).toContain('Floor 0 · Open floor area')
  expect(picked).toContain('Save new position')
})
