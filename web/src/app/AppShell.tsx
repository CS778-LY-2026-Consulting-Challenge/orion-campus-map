import { useEffect, useRef, useState, type ReactNode } from 'react'
import type { CampusBuilding } from '../map/adapter'
import { Icon, kiwiMascot, type IconName } from '../shared/brand'
import type { BuildingData, MapSelection } from '../shared/types'
import type { FilterChoice } from '../features/filter/filter'
import { FacilityTypeChips } from '../features/explore/FacilityTypeChips'
import { BuildingPanel } from '../features/explore/BuildingPanel'
import { SearchBar } from '../features/explore/SearchBar'
import { TeamScreen } from '../features/team/TeamScreen'
import { YourPlaces } from '../features/saved/YourPlaces'
import { ChangeAlert } from '../features/saved/ChangeAlert'
import type { SavedPlace } from '../features/saved/savedPlaces'
import type { TeamCheck } from '../features/team/useTeamCheck'
import { MeAccount } from '../features/account/AccountPanel'
import type { SignInResult } from '../features/account/signInReturn'
import { DesktopSidebar } from './DesktopSidebar'
import { MobileNav } from './MobileNav'
import type { AppSection, PlaceholderSection } from './navigation'
import './app-shell.css'

const placeholderCopy: Record<PlaceholderSection, { title: string; description: string }> = {
  contribute: { title: 'Contribute', description: 'Updates and contributions are coming soon.' },
  me: { title: 'Me', description: 'More of your personal space is coming soon.' },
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
    { label: 'Kiwi news', icon: 'star' },
  ],
}

type Props = {
  guardianHidden: boolean
  onToggleGuardian: () => void
  children: ReactNode
  buildings: CampusBuilding[]
  loading: boolean
  filter: FilterChoice
  onChangeFilter: (filter: FilterChoice) => void
  selectedBuilding: CampusBuilding | null
  has3D: boolean
  /** The API takes new facilities in the selected building. */
  canAdd: boolean
  showWelcome: boolean
  onDismissWelcome: () => void
  onCloseBuilding: () => void
  onOpen3D: (code: string) => void
  /** Opens a walking route to a building (#161). */
  onDirections: (code: string) => void
  /** The walking route panel, shown in place of the building panel while a route is open. */
  routePanel: ReactNode
  onAddFacility: (code: string) => void
  /** The pilot building's rooms for room-code search (#159); null while they load. */
  pilot: BuildingData | null
  pilotFailed: boolean
  onOpenRoom: (roomId: string) => void
  team: TeamCheck
  /** Whether the team's screen is open. The alert about new changes opens it too. */
  teamOpen: boolean
  onTeamOpen: (open: boolean) => void
  onSearchBuilding: (code: string) => void
  onBrowseFacilities: () => void
  onOpenBuildingPlace: (code: string, selection: NonNullable<MapSelection>, floorId: string, categoryKey: string) => void
  /** The campus buildings, or null while they load or after they failed to load: saved places are then not checked (#341). */
  campusBuildings: CampusBuilding[] | null
  /** Opens a saved place on the map (#341). */
  onOpenSaved: (place: SavedPlace) => void
  /** Me opens at once: the person is back from signing in (#325). */
  meOpen: boolean
  /** Why a sign-in came back without signing in, shown once under Me. */
  signInResult: SignInResult | null
  onSignInResultShown: () => void
  /** Keeps where the person is, just before the page leaves to sign in. */
  onLeaveForSignIn: () => void
}

export function AppShell({ children, buildings, loading, filter, onChangeFilter, selectedBuilding, has3D, canAdd, showWelcome, onDismissWelcome, onCloseBuilding, onOpen3D, onDirections, routePanel, onAddFacility, pilot, pilotFailed, onOpenRoom, team, teamOpen, onTeamOpen, onSearchBuilding, onBrowseFacilities, onOpenBuildingPlace, campusBuildings, onOpenSaved, guardianHidden, onToggleGuardian, meOpen, signInResult, onSignInResultShown, onLeaveForSignIn }: Props) {
  const [chosenSection, setSection] = useState<AppSection | 'ask' | 'help'>(meOpen ? 'me' : 'explore')
  const section = teamOpen ? 'team' : chosenSection
  const [choosingBuilding, setChoosingBuilding] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)
  const shellRef = useRef<HTMLElement>(null)
  const headerRef = useRef<HTMLElement>(null)
  const overlay = section !== 'explore'
  const placeholder = section === 'explore' || section === 'team' ? null : placeholderCopy[section]
  const buildingFocused = selectedBuilding !== null && section === 'explore'

  // Keep the building panel below the search and single-row category strip.
  useEffect(() => {
    const shell = shellRef.current
    const header = headerRef.current
    if (!shell || !header) return
    const observer = new ResizeObserver(() => {
      shell.style.setProperty('--explore-header-bottom', `${header.offsetTop + header.offsetHeight}px`)
    })
    observer.observe(header)
    return () => observer.disconnect()
  }, [])
  const items = section === 'explore' || section === 'team' ? [] : previewItems[section] ?? []

  useEffect(() => {
    if (section === 'explore') return
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      onTeamOpen(false)
      setSection('explore')
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [section, onTeamOpen])

  const openSection = (next: AppSection | 'ask' | 'help') => {
    onTeamOpen(false)
    setSection(next)
    if (next !== 'explore') onDismissWelcome()
  }

  return (
    <main ref={shellRef} className={`app-shell${selectedBuilding ? ' has-place-information' : ''}${buildingFocused ? ' is-building-focused' : ''}`}>
      <DesktopSidebar active={section === 'team' ? 'me' : section} onSelect={openSection} />
      <header ref={headerRef} className="app-explore-header" inert={overlay}>
        <SearchBar ref={searchRef} buildings={buildings} loading={loading} onOpenMe={() => openSection('me')}
          pilot={pilot} pilotFailed={pilotFailed} onOpenRoom={onOpenRoom} onOpenBuilding={onSearchBuilding} />
        <div id="campus-filter-tags">
        <FacilityTypeChips filter={filter} onChange={onChangeFilter}
          onAsk={() => openSection('ask')} />
        </div>
      </header>
      <div className="app-map-layer" inert={overlay}>{children}</div>
      <ChangeAlert onOpen={(place) => { onTeamOpen(false); setSection('explore'); onOpenSaved(place) }}
        onOpenChanges={() => { onTeamOpen(false); setSection('me') }} />
      <div className="app-selection-status" role="status" aria-atomic="true">
        {selectedBuilding ? `Selected ${selectedBuilding.name}, building ${selectedBuilding.code}` : ''}
      </div>
      {!overlay && routePanel}
      {!overlay && !routePanel && selectedBuilding && (
        <BuildingPanel guardianHidden={guardianHidden} onToggleGuardian={onToggleGuardian} key={selectedBuilding.code} building={selectedBuilding} has3D={has3D}
          choice={filter} onChoiceChange={onChangeFilter}
          buildingData={pilot?.building.code === selectedBuilding.code ? pilot : null}
          onClose={() => { searchRef.current?.focus({ preventScroll: true }); onCloseBuilding() }}
          onOpenPlace={(selection, floorId, categoryKey) => onOpenBuildingPlace(selectedBuilding.code, selection, floorId, categoryKey)}
          onAddFacility={canAdd ? () => { setChoosingBuilding(false); onAddFacility(selectedBuilding.code) } : undefined}
          onOpen3D={() => { setChoosingBuilding(false); onOpen3D(selectedBuilding.code) }}
          onDirections={() => { setChoosingBuilding(false); onDirections(selectedBuilding.code) }} />
      )}
      {section === 'team' ? (
        <>
          <button className="app-placeholder-scrim" type="button" aria-label="Close team check" onClick={() => onTeamOpen(false)} />
          <TeamScreen building={pilot} buildingFailed={pilotFailed} team={team} onClose={() => onTeamOpen(false)} />
        </>
      ) : section === 'contribute' ? (
        <>
          <button className="app-placeholder-scrim" type="button" aria-label="Close Contribute" onClick={() => setSection('explore')} />
          <section className="app-placeholder app-contribute" aria-label="Contribute">
            <div className="app-placeholder-heading"><h1>Contribute</h1><button type="button" aria-label="Close Contribute" onClick={() => setSection('explore')}><Icon name="close" size={22} /></button></div>
            <p>Small updates help everyone find what they need.</p>
            <div className="contribute-options">
              <button type="button" onClick={() => { setSection('explore'); onBrowseFacilities() }}><Icon name="working" size={24} /><span><strong>Confirm or update a facility</strong><small>Check what’s there and whether it works</small></span><Icon name="back" className="room-facility-chevron" size={18} /></button>
              <button type="button" onClick={() => { setSection('explore'); setChoosingBuilding(true) }}><Icon name="add" size={24} /><span><strong>Add a facility</strong><small>Put something missing on the map</small></span><Icon name="back" className="room-facility-chevron" size={18} /></button>
              {previewItems.contribute!.slice(2).map(({ label, icon }) => <div className="contribute-soon" key={label}><Icon name={icon} size={20} /><span>{label}</span><small>Coming soon</small></div>)}
            </div>
          </section>
        </>
      ) : placeholder ? (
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
            {section === 'me' && <MeAccount returned={signInResult} onReturnedShown={onSignInResultShown} onLeave={onLeaveForSignIn} />}
            {section === 'me' && <YourPlaces buildings={campusBuildings} onOpen={(place) => { setSection('explore'); onOpenSaved(place) }} />}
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
            {section === 'me' && <p className="app-install-hint">Open Orion in one tap: on iPhone, tap Share then Add to Home Screen; on Android, tap ⋮ then Add to Home screen.</p>}
            {section === 'me' && <button type="button" className="app-team-entry" onClick={() => onTeamOpen(true)}>For the Orion team: {team.waiting.phase === 'ready' && team.waiting.changes.length > 0 ? `${team.waiting.changes.length} waiting for a check` : 'check changes and undo'}</button>}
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
      {!overlay && choosingBuilding && !selectedBuilding && <div className="app-building-prompt" role="status"><Icon name="building" size={22} /><span>Select a building on the map, then choose a floor to add a facility.</span><button type="button" aria-label="Cancel adding" onClick={() => setChoosingBuilding(false)}><Icon name="close" size={18} /></button></div>}
      <MobileNav active={section === 'contribute' || section === 'me' ? section : section === 'team' ? 'me' : 'explore'}
        collapsed={buildingFocused}
        onSelect={openSection} />
    </main>
  )
}
