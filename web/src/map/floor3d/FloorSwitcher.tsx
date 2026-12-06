// The floor rail (#123, restyled in #212 after the Figma design): up and down
// arrows around one button per floor, top floor first, like a lift panel.
// Pointing at a level previews it; clicking or pressing it goes in. Arrow keys
// also switch floors (handled by the 3D view).
import { Icon } from '../../shared/brand'

type Props = {
  /** Floor names, bottom floor first. */
  names: string[]
  focus: number | null
  inside: boolean
  /** Floors with a highlighted facility. */
  marked: Set<number | undefined>
  onPreview: (f: number) => void
  onEnter: (f: number) => void
  /** Move one floor up or down, like the arrow keys. */
  onStep: (dir: 'up' | 'down') => void
}

export function FloorSwitcher({ names, focus, inside, marked, onPreview, onEnter, onStep }: Props) {
  const top = names.length - 1
  return (
    <nav className="b3d-floors" aria-label="Levels">
      <span className="b3d-floors-label" aria-hidden="true">Floors</span>
      <button type="button" className="b3d-step" aria-label="Up one level" title="Up one level (↑)"
        disabled={focus === top} onClick={() => onStep('up')}>
        <Icon name="up" size={20} />
      </button>
      {names.map((name, f) => ({ name, f })).reverse().map(({ name, f }) => {
        const on = f === focus
        return (
          <button key={f} type="button" className="b3d-floor"
            aria-current={on && inside ? 'location' : undefined}
            aria-pressed={on}
            aria-label={`Level ${name}${marked.has(f) ? ', has highlighted places' : ''}`}
            title={`Go to level ${name}`}
            onMouseEnter={() => { if (!inside) onPreview(f) }}
            onFocus={() => { if (!inside) onPreview(f) }}
            onClick={() => onEnter(f)}>
            {name}
            {marked.has(f) && <span className="b3d-dot" aria-hidden="true" />}
          </button>
        )
      })}
      <button type="button" className="b3d-step" aria-label="Down one level" title="Down one level (↓)"
        disabled={focus === 0} onClick={() => onStep('down')}>
        <Icon name="down" size={20} />
      </button>
    </nav>
  )
}
