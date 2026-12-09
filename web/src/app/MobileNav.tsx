import { Icon } from '../shared/brand'
import { navigation, type AppSection } from './navigation'

type Props = {
  active: AppSection
  collapsed?: boolean
  onSelect: (section: AppSection) => void
}

export function MobileNav({ active, collapsed = false, onSelect }: Props) {
  return (
    <nav className={`app-mobile-nav${collapsed ? ' is-collapsed' : ''}`} aria-label="Primary navigation"
      inert={collapsed} aria-hidden={collapsed || undefined}>
      {navigation.map(({ id, label, icon }) => (
        <button key={id} type="button" className={active === id ? 'is-active' : ''}
          aria-current={active === id ? 'page' : undefined} onClick={() => onSelect(id)}>
          <Icon name={icon} size={22} />
          <span>{label}</span>
        </button>
      ))}
    </nav>
  )
}
