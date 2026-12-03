import { Icon, orionLogo } from '../shared/brand'
import { navigation, type AppSection } from './navigation'

type Props = {
  active: AppSection | 'ask' | 'help'
  onSelect: (section: AppSection | 'ask' | 'help') => void
}

export function DesktopSidebar({ active, onSelect }: Props) {
  return (
    <nav className="app-desktop-sidebar" aria-label="Primary navigation">
      <img className="app-sidebar-logo" src={orionLogo} alt="Orion" />
      <button type="button" className={`app-sidebar-ask${active === 'ask' ? ' is-active' : ''}`}
        aria-current={active === 'ask' ? 'page' : undefined} onClick={() => onSelect('ask')}>
        <Icon name="star" size={22} /><span>Ask Map</span>
      </button>
      {navigation.map(({ id, label, icon }) => (
        <button key={id} type="button" className={active === id ? 'is-active' : ''}
          aria-current={active === id ? 'page' : undefined} onClick={() => onSelect(id)}>
          <Icon name={icon} size={22} /><span>{label}</span>
        </button>
      ))}
      <button type="button" className={`app-sidebar-help${active === 'help' ? ' is-active' : ''}`}
        aria-current={active === 'help' ? 'page' : undefined} onClick={() => onSelect('help')}>
        <Icon name="unknown" size={22} /><span>Help</span>
      </button>
    </nav>
  )
}
