import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { MapLegend } from './MapLegend'
import { MARKER_STATES, markerStateLabels, markerStateMeanings } from './facilityState'
import { PLACE_ICON_LEGEND } from '../../shared/roomPresentation'

it('names each state as the markers, lists and summaries do', () => {
  const html = renderToStaticMarkup(<MapLegend />)
  for (const state of MARKER_STATES) {
    expect(html).toContain(`<strong>${markerStateLabels[state]}</strong>`)
    expect(html).toContain(`${markerStateMeanings[state]}.`)
  }
})

it('names each room category icon under Place icons', () => {
  const html = renderToStaticMarkup(<MapLegend />)
  for (const { label } of PLACE_ICON_LEGEND) expect(html).toContain(`<strong>${label}</strong>`)
})
