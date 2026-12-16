import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { PLACE_ICON_LEGEND, TOILET_PRESENTATION } from '../../shared/roomPresentation'
import { Icon } from '../../shared/brand'
import { UNIVERSITY_CREDIT } from '../adapter'
import { StateBadge } from './StateKey'
import { MARKER_STATES, markerStateLabels, markerStateMeanings } from './facilityState'
import './map-legend.css'

type LegendTab = 'status' | 'places'

/** Map-wide marker help, independent of the building and floor information cards. */
export function MapLegend({ disabled = false }: { disabled?: boolean }) {
  const [open, setOpen] = useState(false)
  // The legend sits outside the map's inert controls, so a locked map closes it.
  if (disabled && open) setOpen(false)
  const [tab, setTab] = useState<LegendTab>('status')
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const id = useId()

  useLayoutEffect(() => {
    const element = root.current
    const button = trigger.current
    if (!element || !button) return
    const viewport = window.visualViewport
    let scheduled = 0
    const measure = () => {
      const parent = element.parentElement!.getBoundingClientRect()
      const left = viewport?.offsetLeft ?? 0, top = viewport?.offsetTop ?? 0
      const width = viewport?.width ?? window.innerWidth, height = viewport?.height ?? window.innerHeight
      element.style.setProperty('--legend-viewport-width', `${width}px`)
      element.style.setProperty('--legend-viewport-top', `${Math.max(12, top - parent.top + 12)}px`)
      element.style.setProperty('--legend-viewport-right', `${Math.max(12, parent.right - left - width + 12)}px`)
      const available = top + height - button.getBoundingClientRect().bottom - 8
      element.style.setProperty('--legend-available-height', `${Math.max(0, available)}px`)
    }
    const schedule = () => {
      cancelAnimationFrame(scheduled)
      scheduled = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('resize', schedule)
    window.addEventListener('scroll', schedule)
    viewport?.addEventListener('resize', schedule)
    viewport?.addEventListener('scroll', schedule)
    return () => {
      cancelAnimationFrame(scheduled)
      window.removeEventListener('resize', schedule)
      window.removeEventListener('scroll', schedule)
      viewport?.removeEventListener('resize', schedule)
      viewport?.removeEventListener('scroll', schedule)
    }
  }, [])

  useEffect(() => {
    if (!open) return
    const dismissOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    const dismissOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
      trigger.current?.focus()
    }
    const dismissOnFocus = (event: FocusEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', dismissOutside, true)
    document.addEventListener('keydown', dismissOnEscape, true)
    document.addEventListener('focusin', dismissOnFocus)
    return () => {
      document.removeEventListener('pointerdown', dismissOutside, true)
      document.removeEventListener('keydown', dismissOnEscape, true)
      document.removeEventListener('focusin', dismissOnFocus)
    }
  }, [open])

  return <div className="b3d-legend" ref={root}>
    <button type="button" className="b3d-legend-trigger" ref={trigger} aria-expanded={open} aria-controls={id}
      disabled={disabled} onClick={() => setOpen((value) => !value)} title="Map legend">
      <Icon name="service" size={18} /><span>Legend</span>
    </button>
    <section id={id} className="b3d-legend-panel" aria-label="Map legend" hidden={!open}>
      <header><strong>Map legend</strong><button type="button" aria-label="Close map legend"
        onClick={() => { setOpen(false); trigger.current?.focus() }}><Icon name="close" size={16} /></button></header>
      <div className="b3d-legend-tabs" role="tablist" aria-label="Legend information">
        {(['status', 'places'] as const).map(value => <button key={value} type="button" role="tab" id={`${id}-${value}-tab`}
          data-legend-tab={value} aria-selected={tab === value} aria-controls={`${id}-${value}`} tabIndex={tab === value ? 0 : -1}
          onClick={() => setTab(value)} onKeyDown={event => {
            let next: LegendTab
            if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') next = value === 'status' ? 'places' : 'status'
            else if (event.key === 'Home') next = 'status'
            else if (event.key === 'End') next = 'places'
            else return
            event.preventDefault()
            event.stopPropagation()
            setTab(next)
            root.current?.querySelector<HTMLButtonElement>(`[data-legend-tab="${next}"]`)?.focus()
          }}>{value === 'status' ? 'Status' : 'Place icons'}</button>)}
      </div>
      <div className="b3d-legend-body" id={`${id}-status`} role="tabpanel" aria-labelledby={`${id}-status-tab`} tabIndex={0} hidden={tab !== 'status'}>
        <ul className="b3d-status-legend">{MARKER_STATES.map(state => <li key={state}>
          <StateBadge state={state} /><div><strong>{markerStateLabels[state]}</strong><span>{markerStateMeanings[state]}.</span></div>
        </li>)}
          <li><span className="b3d-legend-unconfirmed" aria-hidden="true" /><div><strong>Unconfirmed</strong><span>A student added it and the team has not checked it yet.</span></div></li>
        </ul>
        <p>Select a facility for counts and report time.</p>
      </div>
      <div className="b3d-legend-body" id={`${id}-places`} role="tabpanel" aria-labelledby={`${id}-places-tab`} tabIndex={0} hidden={tab !== 'places'}>
        <ul className="b3d-room-legend">
          {PLACE_ICON_LEGEND.map(({ icon, label }) => <li key={icon}><Icon name={icon} size={22} /><strong>{label}</strong></li>)}
          <li><Icon name="toilet" size={22} /><strong>Toilet</strong></li>
          {Object.entries(TOILET_PRESENTATION).map(([type, { label, icon }]) => <li key={type}><Icon name={icon} size={22} /><strong>{label}</strong></li>)}
          <li><Icon name="lift" size={22} /><strong>Lift</strong></li>
          <li><Icon name="stairs" size={22} /><strong>Stairs</strong></li>
        </ul>
      </div>
      {/* The 3D view has no map credits of its own; the building, floors and rooms come from this data (#290). */}
      <p className="b3d-legend-credit">{UNIVERSITY_CREDIT}</p>
    </section>
  </div>
}
