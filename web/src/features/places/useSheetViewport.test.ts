import { expect, it } from 'vitest'
import { observeSheetViewport } from './useSheetViewport'

function setup() {
  const viewport = Object.assign(new EventTarget(), { height: 844, offsetTop: 0, scale: 1 })
  const frames = new Map<number, FrameRequestCallback>()
  let nextFrame = 0
  const host = Object.assign(new EventTarget(), {
    innerHeight: 844,
    requestAnimationFrame: (callback: FrameRequestCallback) => { frames.set(++nextFrame, callback); return nextFrame },
    cancelAnimationFrame: (id: number) => { frames.delete(id) },
  })
  const content = { scrollTop: 0, getBoundingClientRect: () => ({ top: 240, bottom: 420 }) }
  const input = {
    matches: () => true,
    closest: () => content,
    getBoundingClientRect: () => ({ top: 260, bottom: 308 }),
  }
  const document = { activeElement: null as typeof input | null, documentElement: { clientHeight: 844 } }
  const styles = new Map<string, string>()
  const classes = new Set<string>()
  const sheet = Object.assign(new EventTarget(), {
    ownerDocument: document,
    contains: (element: unknown) => element === input,
    style: { setProperty: (name: string, value: string) => { styles.set(name, value) } },
    classList: { toggle: (name: string, active: boolean) => { if (active) classes.add(name); else classes.delete(name) } },
  })
  const dispose = observeSheetViewport(sheet as unknown as HTMLElement, viewport as unknown as VisualViewport, host as unknown as Window)
  const flush = () => { const callbacks = [...frames.values()]; frames.clear(); callbacks.forEach(callback => callback(0)) }
  return { viewport, host, content, input, document, styles, classes, sheet, dispose, flush }
}

it('follows the iPhone visible viewport when the keyboard both shrinks and pans it', () => {
  const state = setup()
  state.document.activeElement = state.input
  Object.assign(state.viewport, { height: 330, offsetTop: 180 })
  state.viewport.dispatchEvent(new Event('resize'))
  state.flush()
  expect(state.classes.has('is-keyboard-open')).toBe(true)
  expect(state.styles.get('--facility-viewport-top')).toBe('180px')
  expect(state.styles.get('--facility-viewport-height')).toBe('330px')
  state.viewport.offsetTop = 220
  state.viewport.dispatchEvent(new Event('scroll'))
  state.flush()
  expect(state.styles.get('--facility-viewport-top')).toBe('220px')
  state.dispose()
})

it('retains the resting height when the keyboard also shrinks the layout viewport', () => {
  const state = setup()
  state.document.activeElement = state.input
  state.host.innerHeight = 330
  state.document.documentElement.clientHeight = 330
  state.viewport.height = 330
  state.host.dispatchEvent(new Event('resize'))
  state.flush()
  expect(state.classes.has('is-keyboard-open')).toBe(true)
  state.dispose()
})

it('restores normal positioning after dismissal even if Safari leaves a stale viewport offset', () => {
  const state = setup()
  state.document.activeElement = state.input
  Object.assign(state.viewport, { height: 330, offsetTop: 180 })
  state.viewport.dispatchEvent(new Event('resize'))
  state.flush()
  state.document.activeElement = null
  state.viewport.height = 844
  state.viewport.dispatchEvent(new Event('resize'))
  state.flush()
  expect(state.classes.has('is-keyboard-open')).toBe(false)
  expect(state.styles.get('--facility-viewport-top')).toBe('0px')
  state.dispose()
})

it('scrolls the form content to an obscured input without scrolling the page', () => {
  const state = setup()
  state.document.activeElement = state.input
  state.input.getBoundingClientRect = () => ({ top: 410, bottom: 458 })
  state.viewport.height = 330
  state.sheet.dispatchEvent(new Event('focusin'))
  state.flush()
  expect(state.content.scrollTop).toBe(46)
  state.dispose()
})

it('does not mistake pinch zoom for a keyboard and stops updating a detached card', () => {
  const state = setup()
  state.document.activeElement = state.input
  Object.assign(state.viewport, { height: 422, scale: 2 })
  state.viewport.dispatchEvent(new Event('resize'))
  state.flush()
  expect(state.classes.has('is-keyboard-open')).toBe(false)
  state.dispose()
  Object.assign(state.viewport, { height: 300, scale: 1 })
  state.viewport.dispatchEvent(new Event('resize'))
  state.flush()
  expect(state.styles.get('--facility-viewport-height')).toBe('422px')
})
