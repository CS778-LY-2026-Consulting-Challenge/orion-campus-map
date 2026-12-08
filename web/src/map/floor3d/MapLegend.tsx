import { useEffect, useId, useRef, useState } from 'react'
import { Icon } from '../../shared/brand'
import { StateBadge } from './StateKey'
import { MARKER_STATES, markerStateLabels, markerStateMeanings } from './facilityState'
import './map-legend.css'

/** Map-wide marker help, independent of the building and floor information cards. */
export function MapLegend() {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const id = useId()

  useEffect(() => {
    if (!open) return
    const dismissOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.stopPropagation()
      setOpen(false)
      trigger.current?.focus()
    }
    document.addEventListener('pointerdown', dismissOutside, true)
    document.addEventListener('keydown', dismissOnEscape, true)
    return () => {
      document.removeEventListener('pointerdown', dismissOutside, true)
      document.removeEventListener('keydown', dismissOnEscape, true)
    }
  }, [open])

  return <div className="b3d-legend" ref={root}>
    <button type="button" className="b3d-legend-trigger" ref={trigger} aria-expanded={open} aria-controls={id}
      onClick={() => setOpen((value) => !value)} title="Map legend">
      <Icon name="map" size={18} /><span>Legend</span>
    </button>
    <section id={id} className="b3d-legend-panel" aria-label="Map legend" hidden={!open}>
      <header><strong>Map legend</strong><button type="button" aria-label="Close map legend"
        onClick={() => { setOpen(false); trigger.current?.focus() }}><Icon name="close" size={16} /></button></header>
      <ul>{MARKER_STATES.map((state) => <li key={state}>
        <StateBadge state={state} /><div><strong>{markerStateLabels[state]}</strong><span>{markerStateMeanings[state]}</span></div>
      </li>)}</ul>
    </section>
  </div>
}
