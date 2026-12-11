import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { wantsFocus, type OverviewFocusRequest } from './overviewFocus'
import { Icon } from '../../shared/brand'
import './place-details.css'

export type OverviewDisclosure = { collapsed: boolean; onExpand: () => void }

type Props = {
  label: string
  eyebrow: string
  title: string
  closeLabel: string
  className?: string
  onClose: () => void
  children: ReactNode
  headingAccessory?: ReactNode
  footer?: ReactNode
  mapActions?: ReactNode
  disclosure?: OverviewDisclosure
  collapsedLabel?: string
  restoreFocusRef?: OverviewFocusRequest
  /** This overview's key in restoreFocusRef: 'building', or 'floor:' and the floor ID. */
  focusKey?: string
}

export function OverviewSheet({ label, eyebrow, title, closeLabel, className = '', onClose, children, footer, mapActions, headingAccessory, disclosure, collapsedLabel = title, restoreFocusRef, focusKey }: Props) {
  const [locallyCollapsed, setCollapsed] = useState(false)
  const collapsed = disclosure?.collapsed ?? locallyCollapsed
  const reopenRef = useRef<HTMLButtonElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const previousCollapsed = useRef(collapsed)
  const contentId = useId()
  const toggle = () => disclosure ? (collapsed ? disclosure.onExpand() : onClose()) : setCollapsed((value) => !value)
  useEffect(() => {
    if (collapsed === previousCollapsed.current) return
    previousCollapsed.current = collapsed
    const target = collapsed ? reopenRef.current : headingRef.current
    if (target?.getClientRects().length) target.focus({ preventScroll: true })
  }, [collapsed])
  // Runs after the results inside, which may have taken focus already.
  useEffect(() => {
    if (!restoreFocusRef || (restoreFocusRef.current !== 'any' && restoreFocusRef.current !== focusKey)) return
    const lost = wantsFocus(restoreFocusRef, focusKey)
    restoreFocusRef.current = null
    const target = collapsed ? reopenRef.current : headingRef.current
    if (lost && target?.getClientRects().length) target.focus({ preventScroll: true })
    // Only when the overview appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return <section id="map-overview-card" className={`place-sheet place-detail-sheet ${className}${collapsed ? ' is-collapsed' : ''}${disclosure?.collapsed ? ' is-dismissed' : ''}`}
    aria-label={label}
    onDoubleClick={(event) => {
      event.stopPropagation()
      if ((event.target as Element).closest('button, a, summary, input, select, textarea')) return
      event.preventDefault()
      toggle()
    }}
    onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); onClose() } }}>
    {disclosure?.collapsed && <button ref={reopenRef} type="button" className="overview-reopen" aria-label={`Show ${label.toLowerCase()}`}
      aria-expanded={false} aria-controls={contentId} onClick={disclosure.onExpand}>
      <Icon name="floors" size={18} /><strong>{collapsedLabel}</strong><span>Details</span><Icon name="up" size={16} />
    </button>}
    <header className="place-sheet-heading">
      <div><span className="place-sheet-eyebrow">{eyebrow}</span><h2 ref={headingRef} tabIndex={-1}>{title}</h2></div>
      <div className="overview-sheet-controls">
        {headingAccessory}
        <button type="button" className="place-sheet-close" aria-label={collapsed ? 'Expand information' : 'Collapse information'}
          aria-expanded={!collapsed} aria-controls={contentId} onClick={toggle}>
          <Icon name={collapsed ? 'down' : 'up'} size={18} />
        </button>
        <button type="button" className={`place-sheet-close${disclosure ? ' overview-collapse' : ''}`} aria-label={disclosure ? `Collapse ${label.toLowerCase()}` : closeLabel} onClick={onClose}><Icon name="close" size={20} />{disclosure && <Icon name="down" size={20} className="overview-collapse-chevron" />}</button>
      </div>
    </header>
    <div id={contentId} className="place-sheet-scroll" hidden={collapsed}>{children}</div>
    {!collapsed && footer}
    {mapActions}
  </section>
}
