import { Icon } from '../../shared/brand'
import active from '../../shared/brand/guardian/kiwi-guardian-active@2x.png'
import awake from '../../shared/brand/guardian/kiwi-guardian-awake@2x.png'
import shining from '../../shared/brand/guardian/kiwi-guardian-shining@2x.png'
import sleeping from '../../shared/brand/guardian/kiwi-guardian-sleeping@2x.png'
import type { Facility } from '../../shared/types'
import { useNow } from '../places/useNow'
import { floorInformation, guardianLook, type GuardianLook } from './progress'
import './progress.css'

const images: Record<GuardianLook, string> = { sleeping, awake, active, shining }

type Props = {
  facilities: Facility[]
  floorId: string
  guardianHidden: boolean
  onToggleGuardian: () => void
  onReviewFacilities: (ids: string[]) => void
  /** Left out where the API takes no new facilities. */
  onAddFacility?: () => void
}

export function FloorProgress({ facilities, floorId, guardianHidden, onToggleGuardian, onReviewFacilities, onAddFacility }: Props) {
  const now = useNow()
  const { recorded, recentlyChecked, needsCheck } = floorInformation(facilities, floorId, now)
  const empty = recorded.length === 0
  const current = !empty && needsCheck.length === 0
  const look = guardianLook(recorded.length, recentlyChecked.length)
  const title = empty ? 'Help explore this floor' : current ? 'These records look current' : 'Some records need a fresh check'
  const description = empty ? 'Share what you find here.'
    : current ? 'Thanks for keeping this floor’s information useful.' : 'Help the next person know what to expect.'

  return <section className={`floor-progress${guardianHidden ? ' is-compact' : ''}`} aria-label="Floor information check-in">
    <div className="floor-progress-intro">
      {!guardianHidden && <div className={`floor-progress-portrait is-${look}`}>
        <img className="floor-progress-guardian" src={images[look]} alt="" width={80} height={80} />
      </div>}
      <div className="floor-progress-text">
        <span className="floor-progress-eyebrow">Community check-in</span>
        <h3>{title}</h3><p>{description}</p>
      </div>
      <button type="button" className="floor-progress-toggle" onClick={onToggleGuardian}
        aria-label={guardianHidden ? 'Show the floor guardian' : 'Hide the floor guardian'}>
        <Icon name={guardianHidden ? 'star' : 'close'} size={16} />
      </button>
    </div>
    {needsCheck.length > 0 && <button type="button" className="floor-progress-action"
      onClick={() => onReviewFacilities(needsCheck.map((facility) => facility.id))}>
      <Icon name="locate" size={16} />Review facilities
      <Icon name="back" className="room-facility-chevron" size={14} />
    </button>}
    {onAddFacility && <button type="button" className="floor-progress-action" onClick={onAddFacility}>
      <Icon name="add" size={16} />Add a facility<Icon name="back" className="room-facility-chevron" size={14} />
    </button>}
  </section>
}
