import { expect, it } from 'vitest'
import { facilitySchema, newFacilitySchema, stateChangeSchema } from './types'

it('takes only the three reports: all working, some not working with how many, or not there', () => {
  expect(stateChangeSchema.safeParse({ condition: 'working', presence: 'present', faultyCount: 0 }).success).toBe(true)
  expect(stateChangeSchema.safeParse({ condition: 'not-working', presence: 'present', faultyCount: 2 }).success).toBe(true)
  expect(stateChangeSchema.safeParse({ condition: 'unknown', presence: 'absent', faultyCount: null }).success).toBe(true)
  for (const change of [{}, { presence: 'absent' }, { condition: 'working', presence: 'present', faultyCount: 2 },
    { condition: 'not-working', presence: 'present', faultyCount: 0 }, { condition: 'unknown', presence: 'present', faultyCount: null }]) {
    expect(stateChangeSchema.safeParse(change).success).toBe(false)
  }
})

const facility = { type: 'microwave', floorId: 'T1-1', roomId: null, point: [174.77, -36.85], details: null, name: 'Microwave',
  quantity: 8, initialState: { condition: 'unknown', faultyCount: null } }

it('needs a name for a new facility, ignoring spaces around it', () => {
  expect(newFacilitySchema.safeParse({ ...facility, name: '   ' }).success).toBe(false)
  expect(newFacilitySchema.parse({ ...facility, name: ' Microwave ' }).name).toBe('Microwave')
})

it('needs a whole quantity from 1 to 999, and no more not working than that', () => {
  for (const quantity of [0, -1, 2.5, 1000]) expect(newFacilitySchema.safeParse({ ...facility, quantity }).success).toBe(false)
  expect(newFacilitySchema.safeParse({ ...facility, initialState: { condition: 'not-working', faultyCount: 9 } }).success).toBe(false)
  expect(newFacilitySchema.safeParse({ ...facility, initialState: { condition: 'not-working', faultyCount: 8 } }).success).toBe(true)
  expect(newFacilitySchema.safeParse({ ...facility, initialState: { condition: 'working', faultyCount: 0 } }).success).toBe(true)
})


it('requires consistent checked counts for a partial facility response', () => {
  const response = { ...facility, id: 'group', version: 2, state: { condition: 'partial', presence: 'present', workingCount: 6, faultyCount: 2, updatedAt: null } }
  expect(facilitySchema.safeParse(response).success).toBe(true)
  expect(facilitySchema.safeParse({ ...response, state: { ...response.state, workingCount: null } }).success).toBe(false)
  expect(facilitySchema.safeParse({ ...response, state: { ...response.state, faultyCount: 3 } }).success).toBe(false)
  expect(newFacilitySchema.safeParse({ ...facility, initialState: { condition: 'partial', workingCount: 6, faultyCount: 2 } }).success).toBe(true)
  expect(newFacilitySchema.safeParse({ ...facility, initialState: { condition: 'partial', workingCount: 8, faultyCount: 0 } }).success).toBe(false)
})
