// "Basics known x/4" and the floor guardian on the floor screen (#179).
// The guardian can be hidden; the count stays.
import { Icon } from '../../shared/brand'
import active from '../../shared/brand/guardian/kiwi-guardian-active@2x.png'
import awake from '../../shared/brand/guardian/kiwi-guardian-awake@2x.png'
import shining from '../../shared/brand/guardian/kiwi-guardian-shining@2x.png'
import sleeping from '../../shared/brand/guardian/kiwi-guardian-sleeping@2x.png'
import { facilityTypeLabels } from '../../shared/placeLabels'
import type { Facility } from '../../shared/types'
import { BASIC_TYPES, guardianLines, guardianLook, knownTypes, type GuardianLook } from './progress'
import './progress.css'

const images: Record<GuardianLook, string> = { sleeping, awake, active, shining }

type Props = {
  facilities: Facility[]
  floorId: string
  guardianHidden: boolean
  onToggleGuardian: () => void
}

export function FloorProgress({ facilities, floorId, guardianHidden, onToggleGuardian }: Props) {
  const known = knownTypes(facilities, floorId)
  const look = guardianLook(known.length)
  const knownNames = known.map((t) => facilityTypeLabels[t]).join(', ')

  return (
    <section className={`floor-progress${guardianHidden ? ' is-compact' : ''}`} aria-label="Floor progress">
      {!guardianHidden && <img className="floor-progress-guardian" src={images[look]} alt="" width={48} height={48} />}
      <div className="floor-progress-text">
        <strong aria-live="polite">Basics known {known.length}/{BASIC_TYPES.length}</strong>
        {!guardianHidden && <small>{guardianLines[look]}</small>}
        <ul className="floor-progress-types" aria-label={known.length ? `Known: ${knownNames}` : 'No basics known yet'}>
          {BASIC_TYPES.map((t) => (
            <li key={t} className={known.includes(t) ? 'is-known' : ''} title={`${facilityTypeLabels[t]}: ${known.includes(t) ? 'known' : 'not known yet'}`}>
              <Icon name={t} size={13} />
            </li>
          ))}
        </ul>
      </div>
      <button type="button" className="floor-progress-toggle" onClick={onToggleGuardian}
        aria-label={guardianHidden ? 'Show the floor guardian' : 'Hide the floor guardian'}
        title={guardianHidden ? 'Show the floor guardian' : 'Hide the floor guardian'}>
        <Icon name={guardianHidden ? 'star' : 'close'} size={16} />
      </button>
    </section>
  )
}
