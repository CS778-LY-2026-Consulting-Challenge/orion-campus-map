import { expect, it } from 'vitest'
import { newFacilitySchema, stateChangeSchema } from './types'

it('needs at least one state value in a change', () => {
  expect(stateChangeSchema.safeParse({}).success).toBe(false)
  expect(stateChangeSchema.safeParse({ presence: 'absent' }).success).toBe(true)
})

it('needs a name for a new facility, ignoring spaces around it', () => {
  const facility = { type: 'microwave', floorId: 'T1-1', roomId: null, point: [174.77, -36.85], details: null }

  expect(newFacilitySchema.safeParse({ ...facility, name: '   ' }).success).toBe(false)
  expect(newFacilitySchema.parse({ ...facility, name: ' Microwave ' }).name).toBe('Microwave')
})
