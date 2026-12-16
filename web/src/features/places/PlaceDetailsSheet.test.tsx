import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { BuildingData, Facility } from '../../shared/types'
import { PlaceCardContent } from './PlaceCardContent'
import { resolvePlaceDetails } from './placeDetails'
import { PlaceDetailsSheet } from './PlaceDetailsSheet'
import { EditFacilitySheet } from './EditFacilitySheet'
import { StateUpdate } from './StateUpdate'
import { RemoveFacilitySheet } from './RemoveFacilitySheet'
import { placed } from '../../test/placed'

const building: BuildingData = {
  building: { id: 'demo', code: 'D01', name: 'Demo Hall', entranceFloorId: 'demo-0', shape: [] },
  floors: [{ id: 'demo-0', buildingId: 'demo', name: '0', order: 0, shape: [] }],
  rooms: [{ id: 'demo-0/D01-001', floorId: 'demo-0', code: 'D01-001', name: 'Study room', kind: 'study', toiletType: null, ...placed('study'), shape: null, point: [174.7, -36.8], details: 'Quiet study area.' }],
}

const facility: Facility = {
  id: 'water-1', type: 'water', floorId: 'demo-0', roomId: 'demo-0/D01-001',
  point: [174.7, -36.8], name: 'Bottle refill', details: 'Cold drinking water.',
  quantity: 1, version: 1, state: { faultyCount: null, condition: 'unknown', presence: 'unknown', updatedAt: null },
}

describe('place detail cards', () => {
  it('shows location and one compact report summary without inventing a report date', () => {
    const details = resolvePlaceDetails({ kind: 'facility', id: facility.id }, building, [facility])!
    const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}} />)
    expect(html).toContain('Bottle refill')
    expect(html).toContain('Water')
    expect(html).toContain('<strong>Demo Hall</strong>')
    expect(html).toContain('Floor 0 · D01-001')
    expect(html).toContain('Cold drinking water.')
    expect(html).toContain('Usage not checked yet')
    expect(html).not.toContain('class="place-states"')
    expect(html).not.toContain('Last updated')
    expect(html).not.toContain('<time')
  })

  it('shows words and the reported date when a facility has known states', () => {
    const reported: Facility = { ...facility, state: { faultyCount: null, condition: 'working', presence: 'present', updatedAt: '2026-12-03T00:00:00Z' } }
    const details = resolvePlaceDetails({ kind: 'facility', id: reported.id }, building, [reported])!
    const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}} />)
    expect(html).toContain('Working')
    expect(html).toContain('Latest report')
    expect(html).toContain('dateTime="2026-12-03T00:00:00Z"')
  })

  it('keeps a reported state visible when the other state is unknown', () => {
    const reported: Facility = { ...facility, state: { ...facility.state, presence: 'present' } }
    const details = resolvePlaceDetails({ kind: 'facility', id: reported.id }, building, [reported])!
    const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}} />)
    expect(html).toContain('Usage not checked yet')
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

  it('keeps expanded facts for rooms without duplicating the facility summary', () => {
    const facilityDetails = resolvePlaceDetails({ kind: 'facility', id: facility.id }, building, [facility])!
    const roomDetails = resolvePlaceDetails({ kind: 'room', id: building.rooms[0].id }, building, [])!
    const facilityHtml = renderToStaticMarkup(<PlaceCardContent details={facilityDetails} building={building.building}
      typeLabel="Water" expanded />)
    const roomHtml = renderToStaticMarkup(<PlaceCardContent details={roomDetails} building={building.building}
      typeLabel="Study space" expanded />)
    expect(roomHtml).toContain('Demo Hall (D01)')
    expect(roomHtml).toContain('<dt>Floor</dt><dd>0</dd>')
    expect(roomHtml).toContain('<dt>Type</dt>')
    expect(facilityHtml).toContain('Floor 0 · D01-001')
    expect(facilityHtml).not.toContain('place-facts')
    expect(facilityHtml).not.toContain('Facility details')
  })

  it('offers Report usage on a facility card that can be saved, with no confirm button', () => {
    const details = resolvePlaceDetails({ kind: 'facility', id: facility.id }, building, [facility])!
    const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}}
      onUpdateState={async () => {}} />)
    expect(html).toContain('Is it working? Tell others</button>')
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
    expect(roomHtml).not.toContain('Is it working? Tell others')
    expect(demoHtml).not.toContain('Is it working? Tell others')
  })

  it('says a state saved a moment ago was updated just now', () => {
    const saved: Facility = { ...facility, state: { faultyCount: null, condition: 'working', presence: 'present', updatedAt: new Date().toISOString() } }
    const details = resolvePlaceDetails({ kind: 'facility', id: saved.id }, building, [saved])!
    const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}} />)
    expect(html).toContain('<time')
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
    expect(html).toContain('Floor 0 · Open floor area')
  })
})

it('keeps reporting and editing visible without duplicate add, delete or More entries', () => {
  const details = resolvePlaceDetails({ kind: 'facility', id: facility.id }, building, [facility])!
  const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}}
    onUpdateState={async () => {}} onEdit={() => {}} onAddHere={() => {}} />)
  expect(html).toContain('Is it working? Tell others</button>')
  // Fix wrong details sits under Details (design #295).
  expect(html).toContain('aria-expanded="false">Details</button>')
  expect(html).not.toContain('Delete record')
  expect(html).not.toContain('Add a facility here')
  expect(html).not.toContain('>More<')
  expect(html).not.toContain('<form')
  expect(html).not.toContain('More details')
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
  expect(old).toContain('<time')
  const fresh = renderReport(new Date().toISOString())
  expect(fresh).toContain('Working')
  expect(fresh).not.toContain('Needs update')
  expect(fresh).toContain('just now')
})

it('shows a group by its count, and how many of it the latest report found not working', () => {
  const group: Facility = { ...facility, name: 'Microwave', type: 'microwave', quantity: 8,
    state: { condition: 'not-working', presence: 'present', faultyCount: 2, updatedAt: '2026-12-09T01:00:00Z' } }
  const details = resolvePlaceDetails({ kind: 'facility', id: group.id }, building, [group])!
  const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}} />)
  expect(html).toContain('Microwave<span class="place-quantity"> ×8</span>')
  expect(html).toContain('<strong>2 of 8 not working</strong><span>The rest are not confirmed</span>')
  // Not working in a group means some were found not working, not all.
  expect(html).not.toContain('All 8 working')
})

it('offers corrections under Details on editable facilities, and not on rooms or read-only facilities', () => {
  const details = resolvePlaceDetails({ kind: 'facility', id: facility.id }, building, [facility])!
  const roomDetails = resolvePlaceDetails({ kind: 'room', id: building.rooms[0].id }, building, [])!
  const corrections = { onEdit: () => {} }
  const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}} {...corrections} />)
  const roomHtml = renderToStaticMarkup(<PlaceDetailsSheet details={roomDetails} building={building.building} onClose={() => {}} {...corrections} />)
  const readOnlyHtml = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}} />)
  expect(html).toContain('aria-expanded="false">Details</button>')
  expect(html).not.toContain('Ask to remove')
  expect(roomHtml).not.toContain('Fix wrong details')
  // A read-only facility with no report has nothing under Details.
  expect(readOnlyHtml).not.toContain('>Details</button>')
})

const editProps = {
  building, facility, facilities: [], location: null, picking: false,
  onStartPicking: () => {}, onFinishPicking: () => {}, onCancelPicking: () => {},
  onLockChange: () => {}, onSave: async () => {}, onClose: () => {},
}

it('offers a removal request in the edit sheet as a separate action that does not submit the draft', () => {
  const editable = renderToStaticMarkup(<EditFacilitySheet {...editProps} onRemove={async () => {}} />)
  const withoutRemoval = renderToStaticMarkup(<EditFacilitySheet {...editProps} />)
  expect(editable).toMatch(/type="button"[^>]*>Ask to remove this record<\/button>/)
  expect(editable).toContain('Send for a check')
  expect(withoutRemoval).not.toContain('Ask to remove')
})

it('offers the total and current location in one edit without asking for a report', () => {
  const html = renderToStaticMarkup(<EditFacilitySheet {...editProps} facility={{ ...facility, quantity: 8 }} />)
  expect(html).toContain('Edit information')
  expect(html).toContain('Total recorded here')
  expect(html).toContain('value="8"')
  expect(html).toContain('Floor 0 · Study room (D01-001)')
  expect(html).toContain('Send for a check')
  expect(html).toContain('Everyone keeps seeing the current information until then.')
  expect(html).not.toContain('already waiting')
  expect(html).not.toContain('What did you find?')
})

it('corrects the details of any facility, and the name of an Other one with the names already used in the building', () => {
  const fixed = renderToStaticMarkup(<EditFacilitySheet {...editProps} facility={{ ...facility, details: 'Cold only' }} />)
  expect(fixed).toContain('Details')
  expect(fixed).toContain('Cold only</textarea>')
  expect(fixed).not.toContain('<span>Name</span>')
  const charger = { ...facility, id: 'charger', type: 'other' as const, name: 'Charger' }
  const other = renderToStaticMarkup(<EditFacilitySheet {...editProps} facility={charger}
    facilities={[charger, { ...charger, id: 'point', name: 'Charging point' }]} />)
  expect(other).toContain('<span>Name</span>')
  expect(other).toContain('value="Charger"')
  expect(other).toContain('<option value="Charging point">')
  expect(other).not.toContain('<option value="Charger">')
})

it('keeps location picking separate from editing and requires a pin before using it', () => {
  const waiting = renderToStaticMarkup(<EditFacilitySheet {...editProps} picking />)
  const picked = renderToStaticMarkup(<EditFacilitySheet {...editProps} picking location={{ floorId: 'demo-0', roomId: null, point: [174.71, -36.81] }} />)
  expect(waiting).toContain('Back to editing')
  expect(waiting).toContain('Nothing is saved yet.')
  expect(waiting).toContain('disabled="">Use this location')
  expect(picked).toContain('Floor 0 · Open floor area')
  expect(picked).not.toContain('<input')
  expect(picked).not.toContain('Send for a check')
})

it('shows reporting as a task sheet with a back action and an explicit submit, without repeating details', () => {
  const html = renderToStaticMarkup(<StateUpdate facility={{ ...facility, quantity: 8 }} onSave={async () => {}} onCancel={() => {}} onSaved={() => {}} />)
  expect(html).toContain('Back to details')
  expect(html).toContain('Bottle refill · 8 in total')
  expect(html).toContain('All working')
  expect(html).toContain('Partly available')
  expect(html).toContain('None working')
  expect(html).toContain('None of them are here')
  expect(html).toContain('Share update')
  expect(html).not.toContain('Cold drinking water.')
  expect(html).not.toContain('<input')
  expect(html.match(/class="place-sheet /g)).toHaveLength(1)
})

it('names the whole group in a separate removal request, and says it stays until the team agrees', () => {
  const html = renderToStaticMarkup(<RemoveFacilitySheet facility={{ ...facility, name: 'Microwave', quantity: 8 }} onRemove={async () => {}} onCancel={() => {}} />)
  expect(html).toContain('Microwave ×8')
  expect(html).toContain('it stays on the map until then. If they agree, all 8 leave the map for everyone.')
  expect(html).toContain('Send request')
  expect(html).toContain('Keep record')
  expect(html).not.toContain('class="facility-latest-report')
})

const cardOf = (extra: Partial<Facility>) => renderToStaticMarkup(<PlaceDetailsSheet building={building.building} onClose={() => {}}
  details={resolvePlaceDetails({ kind: 'facility', id: facility.id }, building, [{ ...facility, ...extra }])!} />)

it('marks a facility the team has not checked as Unconfirmed, and no other', () => {
  expect(cardOf({ unconfirmed: true })).toContain('<strong>Unconfirmed</strong>')
  expect(cardOf({ unconfirmed: false, waitingChanges: 0 })).not.toContain('facility-check-note')
  // An older API says nothing about checks.
  expect(cardOf({})).not.toContain('facility-check-note')
})

it('says that changes to a facility are waiting, while it shows the current information', () => {
  expect(cardOf({ waitingChanges: 1 })).toContain('1 change is waiting for a check')
  expect(cardOf({ waitingChanges: 2 })).toContain('2 changes are waiting for a check')
  expect(cardOf({ waitingChanges: 1 })).toContain('This shows the current information until the team approves.')
})

it('tells a student who edits that another change is already waiting', () => {
  const html = renderToStaticMarkup(<EditFacilitySheet {...editProps} facility={{ ...facility, waitingChanges: 1 }} />)
  expect(html).toContain('Another change is already waiting; yours is checked as well.')
})

it('offers Save on room and facility cards, for Saved places (#341)', () => {
  const facilityHtml = renderToStaticMarkup(<PlaceDetailsSheet details={resolvePlaceDetails({ kind: 'facility', id: facility.id }, building, [facility])!}
    building={building.building} onClose={() => {}} />)
  const roomHtml = renderToStaticMarkup(<PlaceDetailsSheet details={resolvePlaceDetails({ kind: 'room', id: building.rooms[0].id }, building, [])!}
    building={building.building} onClose={() => {}} />)
  expect(facilityHtml).toMatch(/class="save-toggle" aria-pressed="false"/)
  expect(roomHtml).toMatch(/class="save-toggle" aria-pressed="false"/)
})
