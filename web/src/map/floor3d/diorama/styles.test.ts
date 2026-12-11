import { describe, expect, it } from 'vitest'
import { BUILDINGS_IN_3D, SCENERIES, sceneryFor, STYLES, styleFor } from './styles'

describe('styleFor', () => {
  it('gives a building the outside chosen for it', () => {
    expect(styleFor('315').id).toBe('glass')
    expect(styleFor('109').id).toBe('concrete')
    expect(styleFor('206').id).toBe('brick')
    expect(styleFor('310').id).toBe('metal')
  })

  it('draws the ClockTower, the landmark, in a style of its own', () => {
    expect(styleFor('105').id).toBe('clocktower')
  })

  it('keeps a style but for what sets one building apart', () => {
    const { wall, trim, ...rest } = styleFor('207')
    expect(wall).not.toBe(STYLES.brick.wall)
    expect({ ...rest, wall: STYLES.brick.wall, trim: STYLES.brick.trim }).toEqual(STYLES.brick)
    expect(trim).toBeTruthy()
  })

  it('falls back to concrete, the commonest, for a building with none chosen', () => {
    expect(styleFor('no such building')).toEqual(STYLES.concrete)
  })
})

describe('BUILDINGS_IN_3D', () => {
  it('holds each building that opens in 3D', () => {
    expect(BUILDINGS_IN_3D.size).toBe(65)
    for (const code of ['105', '260', '315', '421E']) expect(BUILDINGS_IN_3D.has(code)).toBe(true)
  })
})

describe('sceneryFor', () => {
  it('gives a building the same scenery every time', () => {
    expect(sceneryFor('206')).toBe(sceneryFor('206'))
  })

  it('mixes sceneries across buildings whatever their style', () => {
    const codes = Array.from({ length: 60 }, (_, i) => String(200 + i))
    expect(new Set(codes.map((code) => sceneryFor(code).id)).size).toBe(Object.keys(SCENERIES).length)
  })
})
