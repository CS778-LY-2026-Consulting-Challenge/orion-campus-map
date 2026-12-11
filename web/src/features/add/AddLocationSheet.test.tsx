import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { AddLocationSheet, type AddEntry } from './AddLocationSheet'
import { relatedRecords } from './location'
import type { BuildingData, Facility, PickedLocation } from '../../shared/types'

// Made-up test data; not a real building or room.
const building: BuildingData = {
  building: { id: 'T1', code: 'T1', name: 'Demo Hall', entranceFloorId: 'T1-0', shape: [] },
  floors: [{ id: 'T1-0', buildingId: 'T1', name: '0', order: 0, shape: [] }], rooms: [],
}
const location: PickedLocation = { floorId: 'T1-0', roomId: null, point: [174.7, -36.8] }
const render = (entry: AddEntry, picked: PickedLocation | null = null) => renderToStaticMarkup(
  <AddLocationSheet entry={entry} location={picked} building={building} facilities={[]}
    onClose={() => {}} onSaved={() => {}} onViewFacility={() => {}} onTypeChange={() => {}} onLockChange={() => {}} onPick={() => {}} />,
)

describe('adding a facility', () => {
  it('starts on the map: place the pin, then Add here', () => {
    const waiting = render('pick')
    expect(waiting).toContain('Where are you adding?')
    expect(waiting).toContain('Tap the map to place the pin.')
    expect(waiting).toContain('With a keyboard, press Enter to place it in the middle of the view.')
    expect(waiting).toMatch(/<button class="add-primary" type="button" disabled="">.*Add here<\/button>/)
    const placed = render('pick', location)
    expect(placed).toContain('Floor 0 · Open floor area')
    expect(placed).not.toContain('What is here?')
  })

  it('asks for type, how many and what was found on one card, with not checked chosen at first', () => {
    const html = render('form', location)
    expect(html).toContain('What is here?')
    expect(html).toContain('Change location')
    for (const label of ['Microwave', 'Printer', 'Vending machine', 'Water', 'Other facility']) expect(html).toContain(label)
    expect(html).toContain('How many are here?')
    expect(html).toContain('value="1"')
    expect(html).toContain('aria-pressed="true">Not checked</button>')
    expect(html).toContain('aria-pressed="false">Working</button>')
    expect(html).toContain('aria-pressed="false">Not working</button>')
    expect(html).toContain('>Save<')
  })
})

describe('records already at this spot', () => {
  const existing: Facility = {
    id: 'mw-group', type: 'microwave', floorId: 'T1-0', roomId: 'T1-0/K01', point: [174.7, -36.8], name: 'Microwave',
    details: null, quantity: 8, version: 1, state: { condition: 'unknown', presence: 'present', faultyCount: null, updatedAt: null },
  }

  it('finds the same type in the same room, wherever the pin is in it', () => {
    const inRoom: PickedLocation = { floorId: 'T1-0', roomId: 'T1-0/K01', point: [174.71, -36.81] }
    expect(relatedRecords([existing], inRoom, 'microwave', 'Microwave')).toEqual([existing])
    expect(relatedRecords([existing], inRoom, 'water', 'Drinking water')).toEqual([])
    expect(relatedRecords([existing], { ...inRoom, roomId: 'T1-0/K02' }, 'microwave', 'Microwave')).toEqual([])
  })

  it('outside rooms, finds the same type within a few metres only', () => {
    const corridor = { ...existing, roomId: null }
    expect(relatedRecords([corridor], location, 'microwave', 'Microwave')).toEqual([corridor])
    expect(relatedRecords([corridor], { ...location, point: [174.701, -36.8] }, 'microwave', 'Microwave')).toEqual([])
  })

  it.each([
    ['printer', 'Printer'], ['vending', 'Vending machine'],
  ] as const)('finds %s duplicates when entered under Other', (type, name) => {
    const record = { ...existing, type, name }
    expect(relatedRecords([record], record, 'other', `  ${name.toUpperCase()}  `)).toEqual([record])
  })

  it('keeps different Other names separate', () => {
    const record: Facility = { ...existing, type: 'other', name: 'Charging station' }
    expect(relatedRecords([record], record, 'other', ' charging STATION ')).toEqual([record])
    expect(relatedRecords([record], record, 'other', 'Binding machine')).toEqual([])
  })
})
