import { expect, it } from 'vitest'
import { PLACE_ICON_LEGEND, PLACE_ICONS, roomPlaceIcon, roomWayfinding, TOILET_PRESENTATION } from './roomPresentation'
import type { Room, ToiletType } from './types'
import { placed } from '../test/placed'

const room = (kind: Room['kind'], name = 'Test room', place = placed(kind, name).place): Room =>
  ({ id: name, name, kind, toiletType: null, ...placed(kind, name), place, floorId: 'test-0', code: null, shape: null, point: [0, 0], details: null })

it('distinguishes each official toilet subtype by icon and readable label', () => {
  const presentations = Object.keys(TOILET_PRESENTATION).map((type) => roomWayfinding({ kind: 'toilet', toiletType: type as ToiletType })!)
  expect(new Set(presentations.map(({ icon }) => icon)).size).toBe(7)
  expect(new Set(presentations.map(({ label }) => label)).size).toBe(7)
  expect(roomWayfinding({ kind: 'toilet', toiletType: 'Shower' })?.tone).toBe('shower')
})
it('provides a neutral toilet fallback and keeps circulation separate', () => {
  expect(roomWayfinding({ kind: 'toilet', toiletType: null })).toMatchObject({ icon: 'toilet', label: 'Toilet' })
  expect(roomWayfinding({ kind: 'lift', toiletType: null })).toMatchObject({ icon: 'lift', tone: 'circulation' })
  expect(roomWayfinding({ kind: 'stairs', toiletType: null })).toMatchObject({ icon: 'stairs', tone: 'circulation' })
  expect(roomWayfinding({ kind: 'study', toiletType: null })).toBeNull()
})

it('shows a listed room with its category\'s icon and subtype', () => {
  expect(roomPlaceIcon(room('study'))).toEqual({ icon: 'study', label: 'Study space' })
  expect(roomPlaceIcon(room('service'))).toEqual({ icon: 'support', label: 'Student Hub' })
  expect(roomPlaceIcon(room('lab', 'Music room', { subtype: 'music', groups: ['learning'] }))).toEqual({ icon: 'lab', label: 'Music space' })
})

it('gives no category to rooms lists leave out, or to toilets, which keep their type icons', () => {
  expect(roomPlaceIcon(room('study', 'Staff only study room'))).toBeNull()
  expect(roomPlaceIcon(room('office'))).toBeNull()
  expect(roomPlaceIcon(room('toilet'))).toBeNull()
})

it('explains every category icon in the legend, toilets and showers with their types', () => {
  const explained = new Set([...PLACE_ICON_LEGEND.map(({ icon }) => icon), 'toilet', ...Object.values(TOILET_PRESENTATION).map(({ icon }) => icon)])
  for (const icon of Object.values(PLACE_ICONS)) expect(explained).toContain(icon)
  expect(new Set(PLACE_ICON_LEGEND.map(({ icon }) => icon)).size).toBe(PLACE_ICON_LEGEND.length)
})
