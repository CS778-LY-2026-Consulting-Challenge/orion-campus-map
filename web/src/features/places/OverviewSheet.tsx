import { useId, useState, type ReactNode } from 'react'
import { Icon } from '../../shared/brand'
import './place-details.css'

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
}

export function OverviewSheet({ label, eyebrow, title, closeLabel, className = '', onClose, children, footer, mapActions, headingAccessory }: Props) {
  const [collapsed, setCollapsed] = useState(false)
  const contentId = useId()
  const toggle = () => setCollapsed((value) => !value)

  return <section id="map-overview-card" className={`place-sheet place-detail-sheet ${className}${collapsed ? ' is-collapsed' : ''}`}
    aria-label={label}
    onDoubleClick={(event) => {
      event.stopPropagation()
      if ((event.target as Element).closest('button, a, summary, input, select, textarea')) return
      event.preventDefault()
      toggle()
    }}
    onKeyDown={(event) => { if (event.key === 'Escape') { event.stopPropagation(); onClose() } }}>
    <header className="place-sheet-heading">
      <div><span className="place-sheet-eyebrow">{eyebrow}</span><h2 tabIndex={-1}>{title}</h2></div>
      <div className="overview-sheet-controls">
        {headingAccessory}
        <button type="button" className="place-sheet-close" aria-label={collapsed ? 'Expand information' : 'Collapse information'}
          aria-expanded={!collapsed} aria-controls={contentId} onClick={toggle}>
          <Icon name={collapsed ? 'down' : 'up'} size={18} />
        </button>
        <button type="button" className="place-sheet-close" aria-label={closeLabel} onClick={onClose}><Icon name="close" size={20} /></button>
      </div>
    </header>
    <div id={contentId} className="place-sheet-scroll" hidden={collapsed}>{children}</div>
    {!collapsed && footer}
    {mapActions}
  </section>
}
