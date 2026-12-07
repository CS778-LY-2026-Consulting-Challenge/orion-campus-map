import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { CampusBuilding } from '../map/adapter'
import { Icon, kiwiMascot, type IconName } from '../shared/brand'
import type { BuildingData, FacilityType } from '../shared/types'
import { FacilityTypeChips } from '../features/explore/FacilityTypeChips'
import { BuildingPanel } from '../features/explore/BuildingPanel'
import { SearchBar } from '../features/explore/SearchBar'
import { DesktopSidebar } from './DesktopSidebar'
import { MobileNav } from './MobileNav'
import type { AppSection, PlaceholderSection } from './navigation'
import './app-shell.css'

const placeholderCopy: Record<PlaceholderSection, { title: string; description: string }> = {
  contribute: { title: 'Contribute', description: 'Updates and contributions are coming soon.' },
  me: { title: 'Me', description: 'Your personal space is coming soon.' },
  ask: { title: 'Ask Map', description: 'Ask Map is coming soon. You can explore the campus map now.' },
  help: { title: 'Help', description: 'Help and feedback are coming soon.' },
}

const previewItems: Partial<Record<PlaceholderSection, { label: string; icon: IconName }[]>> = {
  contribute: [
    { label: 'Update status', icon: 'working' },
    { label: 'Add facility', icon: 'add' },
    { label: 'Rate a space', icon: 'star' },
    { label: 'Add photo', icon: 'add' },
    { label: 'Busy now', icon: 'unknown' },
    { label: 'Tags', icon: 'flag' },
    { label: 'Uncertain state', icon: 'uncertain' },
  ],
  me: [
    { label: 'Sign in', icon: 'me' },
    { label: 'Kiwi news', icon: 'star' },
    { label: 'Saved places', icon: 'save' },
  ],
}

type Props = {
  children: ReactNode
  buildings: CampusBuilding[]
  loading: boolean
  selectedTypes: FacilityType[]
  onToggleType: (type: FacilityType) => void
  selectedBuilding: CampusBuilding | null
  has3D: boolean
  showWelcome: boolean
  onDismissWelcome: () => void
  onCloseBuilding: () => void
  onOpen3D: (code: string) => void
  /** The pilot building's rooms for room-code search (#159); null while they load. */
  pilot: BuildingData | null
  pilotFailed: boolean
  onOpenRoom: (roomId: string) => void
}

export function AppShell({ children, buildings, loading, selectedTypes, onToggleType, selectedBuilding, has3D, showWelcome, onDismissWelcome, onCloseBuilding, onOpen3D, pilot, pilotFailed, onOpenRoom }: Props) {
  const [section, setSection] = useState<AppSection | 'ask' | 'help'>('explore')
  const searchRef = useRef<HTMLInputElement>(null)
  const placeholder = section === 'explore' ? null : placeholderCopy[section]
  const items = section === 'explore' ? [] : previewItems[section] ?? []

  useEffect(() => {
    if (section === 'explore') return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSection('explore')
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [section])

  const openSection = (next: AppSection | 'ask' | 'help') => {
    setSection(next)
    if (next !== 'explore') onDismissWelcome()
  }

  return (
    <main className="app-shell">
      <DesktopSidebar active={section} onSelect={openSection} />
      <header className="app-explore-header" inert={placeholder !== null}>
        <SearchBar ref={searchRef} buildings={buildings} loading={loading} onOpenMe={() => openSection('me')}
          pilot={pilot} pilotFailed={pilotFailed} onOpenRoom={onOpenRoom} />
        <FacilityTypeChips selected={selectedTypes} onToggle={onToggleType}
          onAsk={() => openSection('ask')} />
      </header>
      <div className="app-map-layer" inert={placeholder !== null}>{children}</div>
      <div className="app-selection-status" role="status" aria-atomic="true">
        {selectedBuilding ? `Selected ${selectedBuilding.name}, building ${selectedBuilding.code}` : ''}
      </div>
      {!placeholder && selectedBuilding && (
        <BuildingPanel building={selectedBuilding} has3D={has3D}
          onClose={() => { searchRef.current?.focus(); onCloseBuilding() }}
          onOpen3D={() => onOpen3D(selectedBuilding.code)} />
      )}
      {placeholder ? (
        <>
          <button type="button" className="app-placeholder-scrim" aria-label={`Close ${placeholder.title}`}
            onClick={() => setSection('explore')} />
          <section className="app-placeholder" aria-label={placeholder.title}>
            <span className="app-sheet-handle" aria-hidden="true" />
            <div className="app-placeholder-heading">
              <h1>{placeholder.title}</h1>
              <button type="button" autoFocus aria-label={`Close ${placeholder.title}`}
                onClick={() => setSection('explore')}><Icon name="close" size={22} /></button>
            </div>
            <img src={kiwiMascot} alt="" />
            <strong>Coming soon</strong>
            <p>{placeholder.description}</p>
            {items.length ? (
              <ul className="app-placeholder-items" aria-label="Planned features">
                {items.map(({ label, icon }) => (
                  <li key={label}><Icon name={icon} size={20} /><span>{label}</span><small>Soon</small></li>
                ))}
              </ul>
            ) : null}
          </section>
        </>
      ) : showWelcome && !selectedBuilding ? (
        <div className="app-welcome" role="status">
          <img src={kiwiMascot} alt="" />
          <p><strong>Nice to meet you</strong><span>Take your time and look around. Tap a building to see its details.</span></p>
          <button type="button" aria-label="Dismiss welcome message" onClick={onDismissWelcome}>
            <Icon name="close" size={20} />
          </button>
        </div>
      ) : null}
      <MobileNav active={section === 'contribute' || section === 'me' ? section : 'explore'}
        onSelect={openSection} />
    </main>
  )
}
