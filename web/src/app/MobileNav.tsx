import { Icon } from '../shared/brand'
import { navigation, type AppSection } from './navigation'

type Props = {
  active: AppSection
  onSelect: (section: AppSection) => void
}

export function MobileNav({ active, onSelect }: Props) {
  return (
    <nav className="app-mobile-nav" aria-label="Primary navigation">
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
