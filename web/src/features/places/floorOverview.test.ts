import { expect, it } from 'vitest'
import type { Room } from '../../shared/types'
import { floorOverview } from './floorOverview'
import { placed } from '../../test/placed'
const room = (kind: Room['kind'], name = 'Test room'): Room => ({ id: name, name, kind, toiletType: null, ...placed(kind, name), floorId: 'test-0', code: null, shape: null, point: [0, 0], details: null })
it('describes only the uses mapped on the selected floor', () => {
  expect(floorOverview([room('teaching'), room('office')])).toBe('Mapped here: learning spaces.')
  expect(floorOverview([room('food')])).not.toContain('study')
})
it('does not advertise restricted or community rooms as study areas', () => {
  expect(floorOverview([room('study', 'Prayer room')])).not.toContain('study space')
})
it('avoids making up a floor purpose when the map contains no useful room types', () => {
  expect(floorOverview([])).toContain('Explore the rooms')
})
