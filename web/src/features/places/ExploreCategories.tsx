import { useEffect, useEffectEvent, useId, useRef, useState, type RefObject } from 'react'
import type { Facility, Floor, MapSelection, Room } from '../../shared/types'
import { Icon } from '../../shared/brand'
import { facilityTypeLabels } from '../../shared/placeLabels'
import type { FacilityLoadStatus } from './sharedFacilities'
import { availableCategory, combinedCategory, exploreCategories, recordedCountLabel, reviewCategory, type ExploreCategory } from './exploreDestinations'
import { reportSummary } from './updateChoices'
import { listedFacilities, NO_FILTER, placeName, type FilterChoice } from '../filter/filter'
import { ALL_FILTER_OPTIONS } from '../filter/filterOptions'
import { CategoryPicker } from '../filter/CategoryPicker'
import { FloorProgress } from '../progress/FloorProgress'
import { guardianInformation } from '../progress/progress'
import { facilityReviewReason } from './facilityReview'
import { useNow } from './useNow'
import { wantsFocus, type OverviewFocusRequest } from './overviewFocus'
import './explore-categories.css'

type Props = {
  facilities: Facility[]
  rooms: Room[]
  floors: Floor[]
  scope: 'building' | 'floor'
  status: FacilityLoadStatus
  onRetry: () => void
  onResultsChange?: (showing: boolean) => void
  guardianHidden?: boolean
  onToggleGuardian?: () => void
  onAddFacility?: () => void
  resultScrollRef?: RefObject<number>
  initialCategoryKey?: string | null
  onCategoryChange?: (key: string | null) => void
  choice?: FilterChoice
  onChoiceChange?: (choice: FilterChoice) => void
  onOpen?: (selection: NonNullable<MapSelection>, floorId: string, categoryKey: string) => void
  onHighlight?: (ids: string[]) => void
  /** Set when a card closed back to these results; see OverviewSheet. */
  restoreFocusRef?: OverviewFocusRequest
  focusKey?: string
}

export function ExploreCategories({ facilities, rooms, floors, scope, status, onRetry, onOpen, onHighlight, initialCategoryKey = null, onCategoryChange, choice, onChoiceChange, resultScrollRef, guardianHidden = false, onToggleGuardian, onAddFacility, onResultsChange, restoreFocusRef, focusKey }: Props) {
  const controlsId = useId()
  const disclosureRef = useRef<HTMLButtonElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const combinationEntryRef = useRef<HTMLButtonElement>(null)
  const [controlsExpanded, setControlsExpanded] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [combining, setCombining] = useState(false)
  const [reviewing, setReviewing] = useState(initialCategoryKey === 'review:needs-check')
  const [localChoice, setLocalChoice] = useState(() => ALL_FILTER_OPTIONS.find(option => option.id === initialCategoryKey)?.toggle(NO_FILTER) ?? NO_FILTER)
  const activeChoice = choice ?? localChoice
  const options = ALL_FILTER_OPTIONS.filter(option => option.chosen(activeChoice))
  const combined = options.length > 1
  const selectedKey = reviewing ? 'review:needs-check' : combined ? 'filter:combined' : options[0]?.id ?? null
  const readyFacilities = status === 'ready' ? facilities : []
  // The same places as a combined search: none in restricted rooms or on hidden floors.
  const categories = exploreCategories(listedFacilities({ floors, rooms }, readyFacilities), rooms)
  const now = useNow()
  const information = guardianInformation(readyFacilities, now)
  const base = reviewing ? reviewCategory(information.needsCheck, rooms)
    : combined ? combinedCategory(readyFacilities, rooms, floors, activeChoice)
    : categories.find(category => `${category.group}:${category.key}` === selectedKey)
      ?? (options[0] ? { key: selectedKey!.split(':')[1], group: activeChoice.facilityTypes.length ? 'facility' as const : 'room' as const, label: options[0].label, icon: options[0].icon, ids: [], members: [], count: 0, summary: '', locations: [] } : undefined)
  const selected = base && !reviewing && !combined && base.group === 'facility' && activeChoice.onlyWorking ? availableCategory(base, rooms) : base
  const selectedIds = selected?.ids.join(',') ?? ''
  const notifyResults = useEffectEvent(() => onResultsChange?.(Boolean(selected)))
  useEffect(() => { notifyResults() }, [selectedKey, combining, status])
  const restoreHighlights = useEffectEvent(() => onHighlight?.(selected?.ids ?? []))
  useEffect(() => { restoreHighlights() }, [selectedKey, selectedIds, status, activeChoice.onlyWorking])
  const orderedLocations = selected ? [...selected.locations].sort((a, b) =>
    Number(b.hasAll ?? false) - Number(a.hasAll ?? false)
    || (floors.find(floor => floor.id === a.floorId)?.order ?? 0) - (floors.find(floor => floor.id === b.floorId)?.order ?? 0)
    || (a.room?.code ?? a.key).localeCompare(b.room?.code ?? b.key, undefined, { numeric: true })) : []
  const floorName = (id: string) => floors.find(floor => floor.id === id)?.name ?? id
  // Set when the student changes the results here, so the results may take focus.
  // A sheet that opens with a choice already made, such as the next floor's,
  // leaves focus on the map, which keeps its arrow keys.
  const focusResults = useRef(false)
  const changeChoice = (next: FilterChoice) => {
    setLocalChoice(next)
    onChoiceChange?.(next)
    setReviewing(false)
    setControlsExpanded(false)
    if (resultScrollRef) resultScrollRef.current = 0
    const chosen = ALL_FILTER_OPTIONS.filter(option => option.chosen(next))
    const nextKey = chosen.length > 1 ? 'filter:combined' : chosen[0]?.id ?? null
    if (nextKey !== selectedKey) focusResults.current = true
    onCategoryChange?.(nextKey)
  }
  const clear = () => { changeChoice(NO_FILTER); onHighlight?.([]) }
  const choose = (category: ExploreCategory) => {
    const key = `${category.group}:${category.key}`
    if (key === selectedKey) { clear(); return }
    const option = ALL_FILTER_OPTIONS.find(option => option.id === key)!
    // In a combined search a pressed category leaves the search; the rest stay.
    if (combined && option.chosen(activeChoice)) { changeChoice(option.toggle(activeChoice)); return }
    changeChoice(option.toggle(NO_FILTER))
    if (category.locations.length === 1 && onOpen) {
      const location = category.locations[0]
      onOpen(location.selection, location.floorId, key)
    }
  }
  const openCombination = () => { setCombining(true); setControlsExpanded(false) }
  const closeCombination = () => {
    setCombining(false)
    if (selected) focusResults.current = true
    else requestAnimationFrame(() => combinationEntryRef.current?.focus({ preventScroll: true }))
  }
  const resultsLabel = selected ? reviewing ? `${selected.locations.length} ${selected.locations.length === 1 ? 'location' : 'locations'} to check`
    : combined || activeChoice.onlyWorking ? `${selected.locations.length} ${selected.locations.length === 1 ? 'location' : 'locations'}`
    : `${recordedCountLabel(selected)}${selected.group === 'facility' ? ` · ${selected.locations.length} ${selected.locations.length === 1 ? 'location' : 'locations'}` : ''}` : ''
  useEffect(() => {
    const changedHere = focusResults.current
    focusResults.current = false
    // Back from a place's card: focus went with the card, so the results take it.
    const returning = wantsFocus(restoreFocusRef, focusKey)
    if (!selectedKey || controlsExpanded || combining) return
    // On a phone the disclosure stands for the results; wider, the results heading does.
    const button = disclosureRef.current
    if (button?.getClientRects().length) button.focus({ preventScroll: true })
    else if (changedHere || returning) headingRef.current?.focus({ preventScroll: true })
  }, [selectedKey, controlsExpanded, combining, restoreFocusRef, focusKey])
  const availability = !reviewing && activeChoice.facilityTypes.length > 0
  return <div className={`explore-categories${(selected || combining) && !controlsExpanded ? ' is-focused' : ''}`}>
    {status === 'loading' && <p role="status">Loading facilities…</p>}
    {status === 'failed' && <p role="alert">Facilities could not be loaded. <button type="button" onClick={onRetry}>Retry</button></p>}
    {(selected || combining) && <section className="explore-results-panel" aria-label={combining ? 'Combined search' : `${selected!.label} results`}
      onKeyDown={event => {
        // Only Escape belongs to the results; other keys, such as the arrows that change floors, reach the map.
        if (event.key !== 'Escape') return
        event.stopPropagation()
        event.preventDefault()
        if (combining) closeCombination()
        else clear()
      }}>
      {combining ? <CategoryPicker floors={floors} rooms={rooms} facilities={readyFacilities} choice={activeChoice}
        onCancel={closeCombination} onApply={next => { changeChoice(next); setCombining(false) }} /> : selected && <>
        <div className="explore-results-heading"><div><h3 ref={headingRef} tabIndex={-1}>{selected.label}</h3><small aria-live="polite">{resultsLabel}</small></div><button type="button" aria-label="Clear category" onClick={clear}><Icon name="close" size={18} /></button></div>
        {combined && <div className="explore-selected-categories" aria-label="Selected categories">{options.map(option => <span key={option.id}><Icon name={option.icon} size={14} />{option.label}</span>)}</div>}
        {!reviewing && <div className="explore-result-tools">
          {availability && <div className="explore-availability" role="group" aria-label="Device availability">
            <button type="button" aria-pressed={!activeChoice.onlyWorking} onClick={() => changeChoice({ ...activeChoice, onlyWorking: false })}>All</button>
            <button type="button" aria-pressed={activeChoice.onlyWorking} onClick={() => changeChoice({ ...activeChoice, onlyWorking: true })}>Has working units</button>
          </div>}
          <button type="button" className="explore-combine-entry" onClick={openCombination}><Icon name="filter" size={14} />{combined ? 'Edit search' : 'Combined search'}</button>
        </div>}
        {combined && activeChoice.onlyWorking && activeChoice.roomCategories.length > 0 && <p className="explore-availability-note">Rooms stay visible; availability applies to devices.</p>}
        <div className="explore-results" ref={element => { if (element && resultScrollRef) element.scrollTop = resultScrollRef.current }} onScroll={event => { if (resultScrollRef) resultScrollRef.current = event.currentTarget.scrollTop }} role="group" aria-label={`${selected.label} locations`}>
          {orderedLocations.length === 0 && <p role="status">{reviewing ? 'These records are up to date. Thanks for helping!' : activeChoice.onlyWorking ? 'No devices here have been confirmed working yet.' : 'No matching locations here.'}</p>}
          {orderedLocations.map(location => <button type="button" key={location.key} disabled={!onOpen} onClick={() => onOpen?.(location.selection, location.floorId, selectedKey!)}>
            <span><strong>Floor {floorName(location.floorId)} · {location.room?.code ?? 'Open floor area'}</strong>
              <small>{location.room ? placeName(location.room) : location.members[0].name}</small>
              {combined && location.hasAll && <small className="explore-has-all">Has all selected categories</small>}
              {reviewing ? <small>{location.members.some(member => facilityReviewReason(member, now) === 'unknown') ? 'Needs confirmation' : 'Report needs updating'}</small> : location.members.length === 1 ? <small>{combined ? `${facilityTypeLabels[location.members[0].type]} ×${location.members[0].quantity}` : `${location.members[0].quantity} ${location.members[0].quantity === 1 ? 'device' : 'devices'}`} · {reportSummary(location.members[0]).headline}</small>
                : location.members.length > 1 ? <small>{combined ? [...new Set(location.members.map(member => facilityTypeLabels[member.type]))].join(' · ') : `${location.members.reduce((sum, member) => sum + member.quantity, 0)} devices`} · View reports</small> : null}
              {location.members.some(member => member.unconfirmed) && <small className="facility-unconfirmed">{location.members.length > 1 ? 'Some unconfirmed' : 'Unconfirmed'}</small>}
            </span><Icon name="back" size={16} className="explore-next" />
          </button>)}
        </div>
      </>}
    </section>}
    {(selected || combining) && <button ref={disclosureRef} type="button" className="explore-controls-disclosure" aria-label={controlsExpanded ? 'Hide categories' : 'Show categories'} aria-expanded={controlsExpanded} aria-controls={controlsId} onClick={() => { setCombining(false); setControlsExpanded(value => !value) }}>
      <span className="explore-disclosure-icon"><Icon name={combining ? 'filter' : selected!.icon} size={20} /></span>
      <span className="explore-disclosure-text"><strong>{combining ? 'Combined search' : reviewing ? 'Community check' : selected!.label}</strong><small>{combining ? 'Choose what to show' : combined ? `${options.length} categories` : reviewing ? `${selected!.locations.length} to check` : recordedCountLabel(base!)}</small></span><Icon name={controlsExpanded ? 'down' : 'up'} size={18} />
    </button>}
    <div id={controlsId} className="explore-controls-body">
      <div className="explore-category-toolbar"><span className="explore-count-label">Recorded here</span><button type="button" ref={combinationEntryRef} className="explore-combine-entry" onClick={openCombination}><Icon name="filter" size={14} />Combined search</button></div>
      <div className="explore-category-grid" role="group" aria-label={scope === 'building' ? 'Recorded in this building' : 'Recorded on this floor'}>
        {(expanded || categories.length <= 4 ? categories : categories.slice(0, 3)).map(category => <button type="button" key={`${category.group}:${category.key}`} aria-pressed={!reviewing && options.some(option => option.id === `${category.group}:${category.key}`)} onClick={() => choose(category)}>
          <span className="explore-category-icon"><Icon name={category.icon} size={22} /></span><span className="explore-category-name">{category.label}</span><small>{recordedCountLabel(category)}</small>
        </button>)}
        {!expanded && categories.length > 4 && <button type="button" className="explore-more" onClick={() => setExpanded(true)} aria-expanded={false}><span className="explore-category-icon"><span className="explore-more-dots" aria-hidden="true">···</span></span><span className="explore-category-name">More</span></button>}
      </div>
      {expanded && <button type="button" className="explore-show-less" onClick={() => setExpanded(false)}>Show less <Icon name="up" size={14} /></button>}
      {status === 'ready' && <FloorProgress facilities={facilities} guardianHidden={guardianHidden} onToggleGuardian={onToggleGuardian} onAddFacility={onAddFacility}
        onReviewFacilities={() => { changeChoice(NO_FILTER); setReviewing(true); focusResults.current = true; onCategoryChange?.('review:needs-check') }} />}
    </div>
  </div>
}
