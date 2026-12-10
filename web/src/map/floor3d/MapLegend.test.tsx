import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { MapLegend } from './MapLegend'
import { MARKER_STATES, markerStateLabels, markerStateMeanings } from './facilityState'

it('names each state as the markers, lists and summaries do', () => {
  const html = renderToStaticMarkup(<MapLegend />)
  for (const state of MARKER_STATES) {
    expect(html).toContain(`<strong>${markerStateLabels[state]}</strong>`)
    expect(html).toContain(`${markerStateMeanings[state]}.`)
  }
})
