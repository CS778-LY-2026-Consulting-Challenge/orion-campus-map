import { useEffect, useEffectEvent, useId, useRef, useState, type RefObject } from 'react'
import type { Facility, Floor, MapSelection, Room } from '../../shared/types'
import { Icon } from '../../shared/brand'
import type { FacilityLoadStatus } from './sharedFacilities'
import { exploreCategories, recordedCountLabel, reviewCategory, type ExploreCategory } from './exploreDestinations'
import { reportSummary } from './updateChoices'
import { placeName } from '../filter/filter'
import { FloorProgress } from '../progress/FloorProgress'
import { guardianInformation } from '../progress/progress'
import { facilityReviewReason } from './facilityReview'
import { useNow } from './useNow'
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
  onOpen?: (selection: NonNullable<MapSelection>, floorId: string, categoryKey: string) => void
  onHighlight?: (ids: string[]) => void
}

export function ExploreCategories({ facilities, rooms, floors, scope, status, onRetry, onOpen, onHighlight, initialCategoryKey = null, onCategoryChange, resultScrollRef, guardianHidden = false, onToggleGuardian, onAddFacility, onResultsChange }: Props) {
  const controlsId = useId()
  const disclosureRef = useRef<HTMLButtonElement>(null)
  const [controlsExpanded, setControlsExpanded] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [selectedKey, setSelectedKey] = useState<string | null>(initialCategoryKey)
  const categories = exploreCategories(status === 'ready' ? facilities : [], rooms)
  const now = useNow()
  const information = guardianInformation(status === 'ready' ? facilities : [], now)
  const reviewing = selectedKey === 'review:needs-check'
  const selected = reviewing ? reviewCategory(information.needsCheck, rooms) : categories.find(category => `${category.group}:${category.key}` === selectedKey)
  const reviewMembership = information.needsCheck.map(item => item.id).join(',')
  const notifyResults = useEffectEvent(() => onResultsChange?.(Boolean(selected)))
  useEffect(() => { notifyResults() }, [selectedKey, status])
  const restoreHighlights = useEffectEvent(() => { if (selected) onHighlight?.(selected.ids) })
  useEffect(() => { restoreHighlights() }, [selectedKey, status, reviewMembership])
  const orderedLocations = selected ? [...selected.locations].sort((a, b) =>
    (floors.find(floor => floor.id === a.floorId)?.order ?? 0) - (floors.find(floor => floor.id === b.floorId)?.order ?? 0)
    || (a.room?.code ?? a.key).localeCompare(b.room?.code ?? b.key, undefined, { numeric: true })) : []
  const floorName = (id: string) => floors.find(floor => floor.id === id)?.name ?? id
  const setCategory = (key: string | null) => { setControlsExpanded(false); setSelectedKey(key); onCategoryChange?.(key) }
  const choose = (category: ExploreCategory) => {
    const key = `${category.group}:${category.key}`
    if (key === selectedKey) { setCategory(null); onHighlight?.([]); return }
    setCategory(key)
    if (category.locations.length === 1 && onOpen) {
      const location = category.locations[0]
      onOpen(location.selection, location.floorId, key)
    }
  }
  useEffect(() => {
    const button = disclosureRef.current
    if (selectedKey && !controlsExpanded && button?.getClientRects().length) button.focus({ preventScroll: true })
  }, [selectedKey, controlsExpanded])
  return <div className={`explore-categories${selected && !controlsExpanded ? ' is-focused' : ''}`}>
    {status === 'loading' && <p role="status">Loading facilities…</p>}
    {status === 'failed' && <p role="alert">Facilities could not be loaded. <button type="button" onClick={onRetry}>Retry</button></p>}
    {selected && <section className="explore-results-panel" aria-label={`${selected.label} results`}>
      <div className="explore-results-heading"><div><strong>{selected.label}</strong><small>{reviewing ? `${selected.locations.length} ${selected.locations.length === 1 ? 'location' : 'locations'} to check` : recordedCountLabel(selected)}{!reviewing && selected.group === 'facility' && ` · ${selected.locations.length} ${selected.locations.length === 1 ? 'location' : 'locations'}`}</small></div><button type="button" aria-label="Clear category" onClick={() => { setCategory(null); onHighlight?.([]) }}><Icon name="close" size={18} /></button></div>
      <div className="explore-results" ref={element => { if (element && resultScrollRef) element.scrollTop = resultScrollRef.current }} onScroll={event => { if (resultScrollRef) resultScrollRef.current = event.currentTarget.scrollTop }} aria-label={`${selected.label} locations`}>
        {reviewing && orderedLocations.length === 0 && <p role="status">These records are up to date. Thanks for helping!</p>}
        {orderedLocations.map(location => <button type="button" key={location.key} disabled={!onOpen} onClick={() => onOpen?.(location.selection, location.floorId, reviewing ? 'review:needs-check' : `${selected.group}:${selected.key}`)}>
          <span><strong>Floor {floorName(location.floorId)} · {location.room?.code ?? 'Open floor area'}</strong>
            <small>{location.room ? placeName(location.room) : location.members[0].name}</small>
            {reviewing ? <small>{location.members.some(member => facilityReviewReason(member, now) === 'unknown') ? 'Needs confirmation' : 'Report needs updating'}</small> : location.members.length === 1 ? <small>{location.members[0].quantity} {location.members[0].quantity === 1 ? 'device' : 'devices'} · {reportSummary(location.members[0]).headline}</small>
              : location.members.length > 1 ? <small>{location.members.reduce((sum, member) => sum + member.quantity, 0)} devices · View reports</small> : null}
          </span><Icon name="back" size={16} className="explore-next" />
        </button>)}
      </div>
    </section>}
    {selected && <button ref={disclosureRef} type="button" className="explore-controls-disclosure" aria-label={controlsExpanded ? 'Hide categories' : 'Show categories'} aria-expanded={controlsExpanded} aria-controls={controlsId} onClick={() => setControlsExpanded(value => !value)}>
      <span className="explore-disclosure-icon"><Icon name={selected.icon} size={20} /></span>
      <span className="explore-disclosure-text"><strong>{reviewing ? 'Community check' : selected.label}</strong><small>{reviewing ? `${selected.locations.length} to check` : recordedCountLabel(selected)}</small></span><Icon name={controlsExpanded ? 'down' : 'up'} size={18} />
    </button>}
    <div id={controlsId} className="explore-controls-body">
      <span className="explore-count-label">Recorded here</span>
      <div className="explore-category-grid" role="group" aria-label={scope === 'building' ? 'Recorded in this building' : 'Recorded on this floor'}>
        {(expanded || categories.length <= 4 ? categories : categories.slice(0, 3)).map(category => <button type="button" key={`${category.group}:${category.key}`} aria-pressed={selectedKey === `${category.group}:${category.key}`} onClick={() => choose(category)}>
          <span className="explore-category-icon"><Icon name={category.icon} size={22} /></span><span className="explore-category-name">{category.label}</span><small>{recordedCountLabel(category)}</small>
        </button>)}
        {!expanded && categories.length > 4 && <button type="button" className="explore-more" onClick={() => setExpanded(true)} aria-expanded={false}><span className="explore-category-icon"><span className="explore-more-dots" aria-hidden="true">···</span></span><span className="explore-category-name">More</span></button>}
      </div>
      {expanded && <button type="button" className="explore-show-less" onClick={() => setExpanded(false)}>Show less <Icon name="up" size={14} /></button>}
      {status === 'ready' && <FloorProgress facilities={facilities} guardianHidden={guardianHidden} onToggleGuardian={onToggleGuardian} onAddFacility={onAddFacility}
        onReviewFacilities={() => { setCategory('review:needs-check'); if (resultScrollRef) resultScrollRef.current = 0 }} />}
    </div>
  </div>
}
