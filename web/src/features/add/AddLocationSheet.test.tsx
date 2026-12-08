import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AddLocationSheet } from './AddLocationSheet'
import type { BuildingData, PickedLocation } from '../../shared/types'

const building: BuildingData = {
  building: { id: 'T1', code: 'T1', name: 'Demo Hall', entranceFloorId: 'T1-0', shape: [] },
  floors: [{ id: 'T1-0', buildingId: 'T1', name: '0', order: 0, shape: [] }], rooms: [],
}
const location: PickedLocation = { floorId: 'T1-0', roomId: null, point: [174.7, -36.8] }
const render = (entry: 'offer' | 'types', picked: PickedLocation | null = null) => renderToStaticMarkup(
  <AddLocationSheet entry={entry} location={picked} building={building} facilities={[]}
    onClose={() => {}} onSaved={() => {}} onTypeChange={() => {}} onLockChange={() => {}} />,
)

describe('facility entry paths', () => {
  it('offers adding at the selected location before asking for a type', () => {
    const html = render('offer', location)
    expect(html).toContain('Add something here?')
    expect(html).toContain('Floor 0 · Open floor area')
    expect(html).toContain('Add a facility here')
    expect(html).not.toContain('Confirm addition')
  })
  it('offers five types immediately from the Add button, without a text form or default selection', () => {
    const html = render('types')
    for (const label of ['Microwave', 'Printer', 'Vending machine', 'Water', 'Other facility']) expect(html).toContain(label)
    expect(html).not.toContain('<input')
    expect(html).not.toContain('aria-pressed="true"')
    expect(html).not.toContain('Confirm addition')
  })
})
