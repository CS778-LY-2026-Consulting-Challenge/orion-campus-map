import { describe, expect, it } from 'vitest'
import type { BuildingData, Room } from '../../shared/types'
import { searchRooms } from './roomSearch'
import { placed } from '../../test/placed'

const room = (floorId: string, code: string | null, name = 'Room'): Room =>
  ({ id: `${floorId}/${code ?? name}`, floorId, code, name, kind: 'teaching', toiletType: null, ...placed('teaching'), shape: null, point: [174.7, -36.8], details: null })

const data: BuildingData = {
  building: { id: 'b', code: '900', name: 'Test Hall', entranceFloorId: '900-1', shape: [] },
  floors: [
    { id: '900-1', buildingId: 'b', name: '1', order: 1, shape: [] },
    { id: '900-3', buildingId: 'b', name: '3', order: 3, shape: [] },
  ],
  rooms: [
    room('900-3', '900-303S', 'Store'),
    room('900-3', '900-303', 'Study commons'),
    room('900-3', '900-304'),
    room('900-1', '900-100L2', 'Lift'),
    room('900-1', null, 'Stairs'),
    // On a floor the building data does not show.
    room('900-9', '900-901'),
  ],
}

const codes = (query: string) => searchRooms(data, query).map((m) => `${m.room.code}${m.exact ? '!' : ''}`)

describe('searchRooms', () => {
  it('finds a room by its full code, with or without the building code, and says which floor', () => {
    expect(searchRooms(data, '900-303')[0]).toMatchObject({ room: { code: '900-303' }, floorName: '3', exact: true })
    expect(codes('303')[0]).toBe('900-303!')
  })

  it('ignores spaces, hyphens and letter case', () => {
    expect(codes('900 303')[0]).toBe('900-303!')
    expect(codes('900303')[0]).toBe('900-303!')
    expect(codes('900-100l2')).toEqual(['900-100L2!'])
  })

  it('tells 303 and 303S apart: each whole code finds its own room first', () => {
    expect(codes('303')).toEqual(['900-303!', '900-303S'])
    expect(codes('303s')).toEqual(['900-303S!'])
  })

  it('lists the rooms a part of a code starts, in code order', () => {
    expect(codes('30')).toEqual(['900-303', '900-303S', '900-304'])
  })

  it('finds nothing for an unknown code, for words with no digit, or on hidden floors', () => {
    expect(codes('555')).toEqual([])
    expect(codes('study')).toEqual([])
    expect(codes('901')).toEqual([])
  })
})
