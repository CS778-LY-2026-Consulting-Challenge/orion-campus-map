import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import type { BuildingData, Facility, FacilityState } from '../../shared/types'
import { PlaceDetailsSheet } from './PlaceDetailsSheet'
import { resolvePlaceDetails } from './placeDetails'
import { ReportFeedback } from './ReportFeedback'
import { feedbackLog } from './feedbackLog'

// Made-up test data.
const building: BuildingData = {
  building: { id: 'demo', code: 'D', name: 'Demo', entranceFloorId: 'D-0', shape: [] },
  floors: [{ id: 'D-0', buildingId: 'demo', name: '0', order: 0, shape: [] }], rooms: [],
}
let next = 0
const facility = (values: Partial<FacilityState> = {}): Facility => ({
  id: `printer-${++next}`, type: 'printer', floorId: 'D-0', roomId: null, point: [0, 0], name: 'Printer', details: null, quantity: 1, version: 4,
  state: { condition: 'not-working', presence: 'present', faultyCount: 1, updatedAt: new Date().toISOString(), reportVersion: 4, confirmations: 0, uncertain: true, seen: 12, thanks: 2, ...values },
})
const actions = { confirm: vi.fn(), count: vi.fn(() => Promise.resolve()), reload: vi.fn() }
const card = (item: Facility) => renderToStaticMarkup(<PlaceDetailsSheet details={resolvePlaceDetails({ kind: 'facility', id: item.id }, building, [item])!}
  building={building.building} onClose={() => {}} reportFeedback={actions} onUpdateState={async () => {}} />)

it('shows a single not working report as Uncertain, with how many other students confirmed', () => {
  const html = card(facility())
  expect(html).toContain('facility-latest-report--uncertain')
  expect(html).toContain('Uncertain')
  expect(html).toContain('Reported not working')
  expect(html).toContain('1 student reported this')
  expect(html).toContain('0 of 2 other students confirmed')
  expect(html).toContain('12 seen · 0 confirmations · 2 thanks')
  expect(html).toContain('Yes, still not working')
  expect(html).toContain('Say thanks')
  expect(html).toContain('Is it working? Tell others')
})

it('shows a not working report agreed by 2 other students as settled', () => {
  const html = card(facility({ confirmations: 2, uncertain: false }))
  expect(html).not.toContain('facility-latest-report--uncertain')
  expect(html).toContain('2 of 2 other students confirmed')
})

it("hides Confirm and Say thanks on this phone's own report", () => {
  const item = facility()
  feedbackLog().mark(item.id, 4, 'own')
  const html = card(item)
  expect(html).toContain('Your update')
  expect(html).toContain('Other students can confirm and thank it.')
  expect(html).not.toContain('Yes, still not working')
  expect(html).not.toContain('Say thanks')
})

it('shows a confirmation and a thanks this phone already sent, and cannot send them again', () => {
  const item = facility({ confirmations: 1 })
  feedbackLog().mark(item.id, 4, 'confirmed')
  feedbackLog().mark(item.id, 4, 'thanked')
  const html = renderToStaticMarkup(<ReportFeedback facility={item} actions={actions} />)
  expect(html).toMatch(/disabled="">.*Confirmed by you/)
  expect(html).toMatch(/disabled="">.*Thanks sent/)
  expect(html).toContain('Your confirmation is saved. One more is needed.')
})

it('offers nothing to confirm or thank before anyone reports', () => {
  const html = card(facility({ condition: 'unknown', presence: 'unknown', faultyCount: null, updatedAt: null, reportVersion: null, uncertain: false }))
  expect(html).not.toContain('Checked this facility?')
  expect(html).not.toContain('seen ·')
})

it('does not call a working report Uncertain', () => {
  const html = card(facility({ condition: 'working', faultyCount: 0, uncertain: false, confirmations: 1 }))
  expect(html).toContain('Latest report')
  expect(html).toContain('Confirmed by 1 other student')
  expect(html).toContain('Yes, still working')
})

it('still asks for an update on an old Uncertain report', () => {
  const html = card(facility({ updatedAt: '2026-01-01T00:00:00Z' }))
  expect(html).toContain('facility-latest-report--uncertain')
  expect(html).toContain(' · Needs update')
})
