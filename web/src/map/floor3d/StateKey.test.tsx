import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { StateKey } from './StateKey'
import { MARKER_STATES, markerStateLabels, markerStateMeanings } from './facilityState'

describe('StateKey', () => {
  it('starts collapsed with a native keyboard-operable Map key disclosure', () => {
    const html = renderToStaticMarkup(<StateKey />)
    expect(html).toContain('<details class="b3d-key">')
    expect(html).toMatch(/<summary><span>Map key<\/span>/)
    expect(html).not.toMatch(/<details[^>]* open/)
  })

  it('explains every marker state with the matching badge and no facility counts', () => {
    const html = renderToStaticMarkup(<StateKey />)
    for (const state of MARKER_STATES) {
      expect(html).toContain(`b3d-badge is-${state}`)
      expect(html).toContain(markerStateLabels[state])
      expect(html).toContain(markerStateMeanings[state])
    }
    expect(html).not.toContain('b3d-key-count')
    expect(html).not.toContain('No facilities on this floor')
  })
})
