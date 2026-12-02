// The floor switcher (#123): one button per floor, top floor first, like a lift
// panel. Pointing at a level previews it; clicking or pressing it goes in.
// Arrow keys also switch floors (handled by the 3D view).

type Props = {
  /** Floor names, bottom floor first. */
  names: string[]
  focus: number | null
  inside: boolean
  /** Floors with a highlighted facility. */
  marked: Set<number | undefined>
  onPreview: (f: number) => void
  onEnter: (f: number) => void
}

export function FloorSwitcher({ names, focus, inside, marked, onPreview, onEnter }: Props) {
  return (
    <nav className="b3d-floors" aria-label="Levels">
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
    </nav>
  )
}
