import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { StateKey } from './StateKey'

const counts = [{ state: 'working' as const, count: 2 }]

describe('StateKey', () => {
  it('shows the explanations only while open, so the view can close them when a card opens', () => {
    const closed = renderToStaticMarkup(<StateKey counts={counts} open={false} onToggle={() => {}} />)
    const opened = renderToStaticMarkup(<StateKey counts={counts} open onToggle={() => {}} />)
    expect(closed).not.toMatch(/<details[^>]* open/)
    expect(opened).toMatch(/<details[^>]* open/)
  })

  it('still counts the states on the floor while closed', () => {
    expect(renderToStaticMarkup(<StateKey counts={counts} open={false} onToggle={() => {}} />)).toContain('2 working')
  })
})
