import { expect, it } from 'vitest'
import { changeRows, rejectionWarning } from './describeChange'
import { building, waitingChange } from './testChanges'

it('shows the old and new value of each thing a correction changes, and nothing else', () => {
  const rows = changeRows(waitingChange({ proposed: { quantity: 10, place: null, name: 'Fast charger', details: '' } }), building)
  expect(rows).toEqual([
    { label: 'Name', from: 'Charger', to: 'Fast charger' },
    { label: 'Total', from: '8', to: '10' },
    { label: 'Details', from: 'By the door', to: 'None' },
  ])
})

it('names both places of a move, and says how far when it stays in one place', () => {
  const place = (floorId: string, lat: number) => ({ quantity: null, place: { floorId, roomId: null, point: [174.77, lat] as [number, number] }, name: null, details: null })
  expect(changeRows(waitingChange({ proposed: place('T1-2', -36.85) }), building))
    .toEqual([{ label: 'Place', from: 'Floor 1 · Open floor area', to: 'Floor 2 · Open floor area' }])
  expect(changeRows(waitingChange({ proposed: place('T1-1', -36.8501) }), building)[0].to).toBe('Same place, 11 m away')
})

it('proposes no values for an addition or a removal', () => {
  expect(changeRows(waitingChange({ kind: 'added', proposed: null }), building)).toEqual([])
})

it('warns before rejecting deletes what a student typed', () => {
  const edit = { quantity: null, place: null, name: null, details: null }
  expect(rejectionWarning(waitingChange({ kind: 'added', proposed: null }))).toContain('cannot be brought back')
  expect(rejectionWarning(waitingChange({ proposed: { ...edit, details: 'Upstairs' } }))).toContain('cannot be brought back')
  expect(rejectionWarning(waitingChange({ proposed: { ...edit, quantity: 2 } }))).toBe('Everyone keeps seeing the current information.')
  expect(rejectionWarning(waitingChange({ kind: 'removed', proposed: null }))).toBe('It stays on the map.')
})
