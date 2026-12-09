import { expect, it } from 'vitest'
import { roomWayfinding, TOILET_PRESENTATION } from './roomPresentation'
import type { ToiletType } from './types'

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
