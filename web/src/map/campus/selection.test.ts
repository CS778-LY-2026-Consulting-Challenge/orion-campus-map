import { describe, expect, it, vi } from 'vitest'
import { Point, type Map, type MapGeoJSONFeature } from 'maplibre-gl'
import { buildingAtPoint } from './selection'

const feature = (code: string) => ({ properties: { code } }) as unknown as MapGeoJSONFeature

describe('building selection', () => {
  it('selects the visible tag outside its polygon instead of a neighbouring building', () => {
    const queryRenderedFeatures = vi.fn<Map['queryRenderedFeatures']>()
      .mockReturnValueOnce([feature('104')])
      .mockReturnValue([feature('105')])
    expect(buildingAtPoint({ queryRenderedFeatures }, new Point(20, 30))).toBe('104')
    expect(queryRenderedFeatures).toHaveBeenCalledWith(new Point(20, 30), { layers: ['building-label'] })
    expect(queryRenderedFeatures).toHaveBeenCalledTimes(1)
  })

  it('keeps the generous polygon hit target when no label is tapped', () => {
    const queryRenderedFeatures = vi.fn<Map['queryRenderedFeatures']>()
      .mockReturnValueOnce([]).mockReturnValueOnce([feature('105')])
    expect(buildingAtPoint({ queryRenderedFeatures }, new Point(20, 30))).toBe('105')
    expect(queryRenderedFeatures).toHaveBeenLastCalledWith([[12, 22], [28, 38]], { layers: ['building-fill'] })
  })

  it('clears selection when neither a tag nor a building is tapped', () => {
    const queryRenderedFeatures = vi.fn<Map['queryRenderedFeatures']>().mockReturnValue([])
    expect(buildingAtPoint({ queryRenderedFeatures }, new Point(20, 30))).toBeNull()
  })
})
