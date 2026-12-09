import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { BuildingData, Facility } from '../../shared/types'
import { PlaceCardContent } from './PlaceCardContent'
import { resolvePlaceDetails } from './placeDetails'
import { PlaceDetailsSheet } from './PlaceDetailsSheet'
import { MoveFacilitySheet } from './MoveFacilitySheet'

const building: BuildingData = {
  building: { id: 'demo', code: 'D01', name: 'Demo Hall', entranceFloorId: 'demo-0', shape: [] },
  floors: [{ id: 'demo-0', buildingId: 'demo', name: '0', order: 0, shape: [] }],
  rooms: [{ id: 'demo-0/D01-001', floorId: 'demo-0', code: 'D01-001', name: 'Study room', kind: 'study', toiletType: null, shape: null, point: [174.7, -36.8], details: 'Quiet study area.' }],
}

const facility: Facility = {
  id: 'water-1', type: 'water', floorId: 'demo-0', roomId: 'demo-0/D01-001',
  point: [174.7, -36.8], name: 'Bottle refill', details: 'Cold drinking water.',
  quantity: 1, version: 1, state: { faultyCount: null, condition: 'unknown', presence: 'unknown', updatedAt: null },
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
    const reported: Facility = { ...facility, state: { faultyCount: null, condition: 'working', presence: 'present', updatedAt: '2026-12-03T00:00:00Z' } }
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

  it('offers Update usage on a facility card that can be saved, with no confirm button', () => {
    const details = resolvePlaceDetails({ kind: 'facility', id: facility.id }, building, [facility])!
    const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}}
      onUpdateState={async () => {}} />)
    expect(html).toContain('Update usage</button>')
    expect(html).not.toContain('Confirm status')
    // The short card opens only when asked, so nothing is sent by just looking.
    expect(html).not.toContain('Submit update')
  })

  it('offers no update on a room card, or where the facility cannot be saved', () => {
    const roomDetails = resolvePlaceDetails({ kind: 'room', id: building.rooms[0].id }, building, [])!
    const facilityDetails = resolvePlaceDetails({ kind: 'facility', id: facility.id }, building, [facility])!
    const roomHtml = renderToStaticMarkup(<PlaceDetailsSheet details={roomDetails} building={building.building} onClose={() => {}}
      onUpdateState={async () => {}} />)
    const demoHtml = renderToStaticMarkup(<PlaceDetailsSheet details={facilityDetails} building={building.building} onClose={() => {}} />)
    expect(roomHtml).not.toContain('Update usage')
    expect(demoHtml).not.toContain('Update usage')
  })

  it('says a state saved a moment ago was updated just now', () => {
    const saved: Facility = { ...facility, state: { faultyCount: null, condition: 'working', presence: 'present', updatedAt: new Date().toISOString() } }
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

it('keeps Update usage primary and adding nearby a secondary action', () => {
  const saved: Facility = { ...facility, state: { faultyCount: 1, condition: 'not-working', presence: 'present', updatedAt: '2026-12-08T01:00:00Z' } }
  const details = resolvePlaceDetails({ kind: 'facility', id: saved.id }, building, [saved])!
  const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}} onUpdateState={async () => {}} onAddHere={() => {}} />)
  expect(html).toContain('Condition: Not working')
  expect(html).toContain('Presence: Present')
  expect(html.indexOf('Update usage')).toBeLessThan(html.indexOf('Add another facility nearby'))
})

it('lists all recorded room facilities and their states without requiring a map filter', () => {
  const details = resolvePlaceDetails({ kind: 'room', id: building.rooms[0].id }, building, [])!
  const other: Facility = { ...facility, id: 'printer', type: 'other', name: 'Printer', quantity: 1, version: 1, state: { faultyCount: null, condition: 'not-working', presence: 'present', updatedAt: null } }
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
    const item: Facility = { ...facility, state: { faultyCount: null, condition: 'working', presence: 'present', updatedAt } }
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

it('shows a group by its count, and how many of it the latest report found not working', () => {
  const group: Facility = { ...facility, name: 'Microwave', type: 'microwave', quantity: 8,
    state: { condition: 'not-working', presence: 'present', faultyCount: 2, updatedAt: '2026-12-09T01:00:00Z' } }
  const details = resolvePlaceDetails({ kind: 'facility', id: group.id }, building, [group])!
  const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}} />)
  expect(html).toContain('Microwave<span class="place-quantity"> ×8</span>')
  expect(html).toContain('<strong>2 of 8 not working</strong><span>The rest are not confirmed</span>')
  // Not working in a group means some were found not working, not all.
  expect(html).toContain('aria-label="Condition: Some not working"')
  expect(html).not.toContain('Condition: Not working')
})

it('keeps moving and removing under More on a facility that can be saved, and not on a room', () => {
  const details = resolvePlaceDetails({ kind: 'facility', id: facility.id }, building, [facility])!
  const roomDetails = resolvePlaceDetails({ kind: 'room', id: building.rooms[0].id }, building, [])!
  const corrections = { onMove: () => {}, onRemove: async () => {} }
  const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}} {...corrections} />)
  const roomHtml = renderToStaticMarkup(<PlaceDetailsSheet details={roomDetails} building={building.building} onClose={() => {}} {...corrections} />)
  const readOnlyHtml = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}} />)
  expect(html).toContain('aria-expanded="false">More')
  expect(html).not.toContain('Remove</button>')
  expect(roomHtml).not.toContain('More actions')
  expect(readOnlyHtml).not.toContain('More actions')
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

it('moves a group whole, and says its usage stays', () => {
  const group: Facility = { ...facility, name: 'Microwave', quantity: 8 }
  const html = renderToStaticMarkup(<MoveFacilitySheet building={building} facility={group} onSave={async () => {}} onLockChange={() => {}} onClose={() => {}}
    location={{ floorId: 'demo-0', roomId: null, point: [174.71, -36.81] }} />)
  expect(html).toContain('Move microwave ×8 here?')
  expect(html).toContain('Moves all 8. Their usage stays as it is.')
})
