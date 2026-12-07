import { describe, expect, it } from 'vitest'
import { atmosphereGoal, lookOf, settled, stepAtmosphere } from './atmosphere'

describe('stepAtmosphere', () => {
  it('eases from day to night over a few seconds instead of jumping', () => {
    const goal = atmosphereGoal('night', 'clear')
    let now = atmosphereGoal('day', 'clear')
    now = stepAtmosphere(now, goal, 0.5)
    expect(now.night).toBeGreaterThan(0.2)
    expect(now.night).toBeLessThan(0.6)
    for (let t = 0; t < 10; t += 0.1) now = stepAtmosphere(now, goal, 0.1)
    expect(settled(now, goal)).toBe(true)
  })

  it('lays snow on the ground more slowly than it falls', () => {
    const now = stepAtmosphere(atmosphereGoal('day', 'clear'), atmosphereGoal('day', 'snow'), 1)
    expect(now.snow).toBeGreaterThan(now.cover)
  })
})

describe('lookOf', () => {
  it('turns the grass white under snow and dims the sun at night', () => {
    const snowy = lookOf(atmosphereGoal('day', 'snow'))
    expect(Math.min(...snowy.grass)).toBeGreaterThan(0.9)
    expect(lookOf(atmosphereGoal('night', 'clear')).sun).toBeLessThan(lookOf(atmosphereGoal('day', 'clear')).sun / 4)
  })

  it('lights the windows at night and wets the ground in the rain', () => {
    expect(lookOf(atmosphereGoal('night', 'clear')).glow).toBe(1)
    expect(lookOf(atmosphereGoal('day', 'clear')).glow).toBe(0)
    expect(lookOf(atmosphereGoal('day', 'rain')).wet).toBe(1)
  })
})
