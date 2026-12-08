import { expect, it } from 'vitest'
import { layoutMarkers } from './markerLayout'
const marker = (id: string, x = 200) => ({ id, x, y: 200, halfWidth: 45, halfHeight: 22 })
it('keeps co-located facilities as separate clickable labels without changing source positions', () => {
  const source = [marker('toilet'), marker('microwave')]
  const result = layoutMarkers(source)
  expect(result.map((point) => point.id)).toEqual(['toilet', 'microwave'])
  expect(result[0]).not.toEqual(result[1])
  expect(source[0].x).toBe(source[1].x)
  expect(source[0].y).toBe(source[1].y)
})
it('does not move facilities whose labels already fit', () => {
  const source = [marker('a'), marker('b', 400)]
  expect(layoutMarkers(source)).toEqual(source)
})
it('gives each of eight coincident machines a non-overlapping label', () => {
  const result = layoutMarkers(Array.from({length:8},(_,i)=>marker(String(i))))
  for (let i=0;i<result.length;i++) for (let j=i+1;j<result.length;j++) {
    expect(Math.abs(result[i].x-result[j].x)>=98 || Math.abs(result[i].y-result[j].y)>=52).toBe(true)
  }
})
