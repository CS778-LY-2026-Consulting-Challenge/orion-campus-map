import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import type { BuildingData, Facility } from '../../shared/types'
import { PlaceCardContent } from './PlaceCardContent'
import { resolvePlaceDetails } from './placeDetails'
import { PlaceDetailsSheet } from './PlaceDetailsSheet'

const building: BuildingData = {
  building: { id: 'demo', code: 'D01', name: 'Demo Hall', entranceFloorId: 'demo-0', shape: [] },
  floors: [{ id: 'demo-0', buildingId: 'demo', name: '0', order: 0, shape: [] }],
  rooms: [{ id: 'demo-0/D01-001', floorId: 'demo-0', code: 'D01-001', name: 'Study room', kind: 'study', shape: null, point: [174.7, -36.8], details: 'Quiet study area.' }],
}

const facility: Facility = {
  id: 'water-1', type: 'water', floorId: 'demo-0', roomId: 'demo-0/D01-001',
  point: [174.7, -36.8], name: 'Bottle refill', details: 'Cold drinking water.',
  state: { condition: 'unknown', presence: 'unknown', updatedAt: null },
}

describe('place detail cards', () => {
  it('shows facility location, details, both unknown states and no date when unreported', () => {
    const details = resolvePlaceDetails({ kind: 'facility', id: facility.id }, building, [facility])
    const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}} />)
    expect(html).toContain('Bottle refill')
    expect(html).toContain('Water')
    expect(html).toContain('<strong>Demo Hall</strong>')
    expect(html).toContain('Floor 0 · D01-001')
    expect(html).toContain('Cold drinking water.')
    expect(html).toContain('Condition')
    expect(html).toContain('Presence')
    expect(html.match(/Unknown/g)).toHaveLength(2)
    expect(html).toContain('Condition and presence unknown')
    expect(html).not.toContain('Last updated')
    expect(html).not.toContain('<time')
  })

  it('shows words and the reported date when a facility has known states', () => {
    const reported: Facility = { ...facility, state: { condition: 'working', presence: 'present', updatedAt: '2026-12-03T00:00:00Z' } }
    const details = resolvePlaceDetails({ kind: 'facility', id: reported.id }, building, [reported])
    const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}} />)
    expect(html).toContain('Working')
    expect(html).toContain('Present')
    expect(html).toContain('Last updated')
    expect(html).toContain('dateTime="2026-12-03T00:00:00Z"')
  })

  it('keeps a reported state visible when the other state is unknown', () => {
    const reported: Facility = { ...facility, state: { ...facility.state, presence: 'present' } }
    const details = resolvePlaceDetails({ kind: 'facility', id: reported.id }, building, [reported])
    const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}} />)
    expect(html).toContain('Present')
    expect(html).toContain('Unknown')
    expect(html).not.toContain('Condition and presence unknown')
  })

  it('shows a room card with its type and an honest unknown state without a date', () => {
    const details = resolvePlaceDetails({ kind: 'room', id: building.rooms[0].id }, building, [])
    const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}} />)
    expect(html).toContain('Study room')
    expect(html).toContain('Study space')
    expect(html).toContain('D01-001')
    expect(html).toContain('Quiet study area.')
    expect(html.match(/Unknown/g)).toHaveLength(2)
    expect(html).not.toContain('Last updated')
  })

  it('shows the full building, floor, code and type fields in expanded cards', () => {
    const facilityDetails = resolvePlaceDetails({ kind: 'facility', id: facility.id }, building, [facility])
    const roomDetails = resolvePlaceDetails({ kind: 'room', id: building.rooms[0].id }, building, [])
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

  it('shows a facility placed on a floor outside a room', () => {
    const corridorFacility: Facility = { ...facility, roomId: null }
    const details = resolvePlaceDetails({ kind: 'facility', id: corridorFacility.id }, building, [corridorFacility])
    const html = renderToStaticMarkup(<PlaceDetailsSheet details={details} building={building.building} onClose={() => {}} />)
    expect(html).toContain('<strong>Demo Hall</strong>')
    expect(html).toContain('Floor 0 · No room code')
  })
})
