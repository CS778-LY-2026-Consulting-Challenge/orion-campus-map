import { describe, expect, it } from 'vitest'
import { atmosphereGoal, lookOf, settled, stepAtmosphere, still, type Atmosphere } from './atmosphere'

/** Step from `from` towards `goal` for `seconds`, a tenth of a second at a time. */
function run(from: Atmosphere, goal: Atmosphere, seconds: number, speed = still()): [Atmosphere, Atmosphere] {
  let state: [Atmosphere, Atmosphere] = [from, speed]
  for (let t = 0; t < seconds - 1e-9; t += 0.1) state = stepAtmosphere(state[0], state[1], goal, 0.1)
  return state
}

describe('stepAtmosphere', () => {
  it('eases from day to night: gently at first, then all the way, with no jump', () => {
    const goal = atmosphereGoal('night', 'clear')
    const [early] = run(atmosphereGoal('day', 'clear'), goal, 0.3)
    expect(early.night).toBeGreaterThan(0)
    expect(early.night).toBeLessThan(0.2)
    const [half] = run(atmosphereGoal('day', 'clear'), goal, 1.2)
    expect(half.night).toBeGreaterThan(0.3)
    expect(half.night).toBeLessThan(0.9)
    const [end] = run(atmosphereGoal('day', 'clear'), goal, 10)
    expect(settled(end, goal)).toBe(true)
  })

  it('never overshoots its goal', () => {
    const goal = atmosphereGoal('dusk', 'clear')
    let state: [Atmosphere, Atmosphere] = [atmosphereGoal('day', 'clear'), still()]
    for (let t = 0; t < 6; t += 0.1) {
      state = stepAtmosphere(state[0], state[1], goal, 0.1)
      expect(state[0].dusk).toBeLessThanOrEqual(1)
    }
  })

  it('keeps moving smoothly when the goal changes halfway', () => {
    const [mid, speed] = run(atmosphereGoal('day', 'clear'), atmosphereGoal('night', 'clear'), 1)
    const [next] = stepAtmosphere(mid, speed, atmosphereGoal('day', 'clear'), 0.1)
    // Still heading towards night for a moment, as a moving thing would, instead of snapping back.
    expect(next.night).toBeGreaterThan(mid.night - 0.05)
  })

  it('lays snow on the ground more slowly than it falls', () => {
    const [now] = run(atmosphereGoal('day', 'clear'), atmosphereGoal('day', 'snow'), 1)
    expect(now.snow).toBeGreaterThan(now.cover)
  })
})

describe('lookOf', () => {
  it('turns the grass white under snow and dims the sun at night', () => {
    const snowy = lookOf(atmosphereGoal('day', 'snow'))
    expect(Math.min(...snowy.grass)).toBeGreaterThan(0.9)
    expect(lookOf(atmosphereGoal('night', 'clear')).sun).toBeLessThan(lookOf(atmosphereGoal('day', 'clear')).sun / 4)
  })

  it('lights the lamps at night, some windows at dusk, and wets the ground in the rain', () => {
    expect(lookOf(atmosphereGoal('night', 'clear')).glow).toBe(1)
    expect(lookOf(atmosphereGoal('day', 'clear')).glow).toBe(0)
    const dusk = lookOf(atmosphereGoal('dusk', 'clear'))
    expect(dusk.windows).toBeGreaterThan(0)
    expect(dusk.windows).toBeLessThan(1)
    expect(lookOf(atmosphereGoal('day', 'rain')).wet).toBe(1)
  })

  it('sets the sun low at dusk, so shadows grow long', () => {
    expect(lookOf(atmosphereGoal('dusk', 'clear')).sunFrom[2]).toBeLessThan(lookOf(atmosphereGoal('day', 'clear')).sunFrom[2] / 2)
  })

  it('goes from dusk to night without passing back through day', () => {
    const halfway = { ...atmosphereGoal('dusk', 'clear'), dusk: 0.5, night: 0.5 }
    const day = lookOf(atmosphereGoal('day', 'clear')).skyBottom
    const dusk = lookOf(atmosphereGoal('dusk', 'clear')).skyBottom
    const sky = lookOf(halfway).skyBottom
    // Darker than dusk, so no daylight comes back.
    expect(sky.reduce((s, c) => s + c, 0)).toBeLessThan(dusk.reduce((s, c) => s + c, 0))
    expect(sky.reduce((s, c) => s + c, 0)).toBeLessThan(day.reduce((s, c) => s + c, 0))
  })
})
