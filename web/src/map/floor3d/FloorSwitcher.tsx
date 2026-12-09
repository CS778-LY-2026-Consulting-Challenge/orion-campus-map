// The floor rail (#123, restyled in #212 after the Figma design): up and down
// arrows around one button per floor, top floor first, like a lift panel.
// Pointing at a level previews it; clicking or pressing it goes in. Arrow keys
// also switch floors (handled by the 3D view). Only the floor list scrolls, so
// the arrows stay in view, and the current floor is scrolled into view.
import { useEffect, useRef } from 'react'
import { Icon } from '../../shared/brand'

type Props = {
  /** Floor names, bottom floor first. */
  names: string[]
  /** Re-reveal the active floor when the mobile picker opens. */
  expanded?: boolean
  focus: number | null
  inside: boolean
  /** Floors with a highlighted facility. */
  marked: Set<number | undefined>
  onPreview: (f: number) => void
  onEnter: (f: number) => void
  /** Move one floor up or down, like the arrow keys. */
  onStep: (dir: 'up' | 'down') => void
  /** Filter results per floor, bottom floor first (#160); shown in place of the dot. */
  counts?: number[]
}

export function FloorSwitcher({ names, focus, inside, marked, onPreview, onEnter, onStep, counts, expanded = true }: Props) {
  const list = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = list.current
    if (!element) return
    const revealCurrent = () => {
      const current = element.querySelector<HTMLElement>('[aria-pressed="true"]')
      if (!current || element.clientHeight === 0) return
      const viewport = element.getBoundingClientRect(), target = current.getBoundingClientRect()
      if (target.top < viewport.top || target.bottom > viewport.bottom) element.scrollTop += target.top - viewport.top - (viewport.height - target.height) / 2
      if (target.left < viewport.left || target.right > viewport.right) element.scrollLeft += target.left - viewport.left - (viewport.width - target.width) / 2
    }
    const observer = new ResizeObserver(revealCurrent)
    observer.observe(element)
    revealCurrent()
    return () => observer.disconnect()
  }, [focus, expanded])

  const top = names.length - 1
  return (
    <nav className="b3d-rail" aria-label="Levels">
      <span className="b3d-floors-label" aria-hidden="true">Floors</span>
      <button type="button" className="b3d-step" aria-label="Up one level" title="Up one level (↑)"
        disabled={focus === top} onClick={() => onStep('up')}>
        <Icon name="up" size={20} />
      </button>
      <div ref={list} className="b3d-floors">
        {names.map((name, f) => ({ name, f })).reverse().map(({ name, f }) => {
          const on = f === focus
          const n = counts?.[f] ?? 0
          const extra = n > 0 ? `, ${n} ${n === 1 ? 'match' : 'matches'}` : marked.has(f) ? ', has highlighted places' : ''
          return (
            <button key={f} type="button" className="b3d-floor"
              aria-current={on && inside ? 'location' : undefined}
              aria-pressed={on}
              aria-label={`Level ${name}${extra}`}
              title={`Go to level ${name}`}
              onMouseEnter={() => { if (!inside) onPreview(f) }}
              onFocus={() => { if (!inside) onPreview(f) }}
              onClick={() => onEnter(f)}>
              {name}
              {n > 0
                ? <span className="b3d-count" aria-hidden="true">{n}</span>
                : marked.has(f) && <span className="b3d-dot" aria-hidden="true" />}
            </button>
          )
        })}
      </div>
      <button type="button" className="b3d-step" aria-label="Down one level" title="Down one level (↓)"
        disabled={focus === 0} onClick={() => onStep('down')}>
        <Icon name="down" size={20} />
      </button>
    </nav>
  )
}
