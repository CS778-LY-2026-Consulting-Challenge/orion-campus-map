import { Icon } from '../../shared/brand'
import active from '../../shared/brand/guardian/kiwi-guardian-active@2x.png'
import awake from '../../shared/brand/guardian/kiwi-guardian-awake@2x.png'
import shining from '../../shared/brand/guardian/kiwi-guardian-shining@2x.png'
import sleeping from '../../shared/brand/guardian/kiwi-guardian-sleeping@2x.png'
import type { Facility } from '../../shared/types'
import { useNow } from '../places/useNow'
import { guardianInformation, type GuardianLook } from './progress'
import './progress.css'

const images: Record<GuardianLook, string> = { sleeping, awake, active, shining }

type Props = {
  facilities: Facility[]
  floorId?: string
  guardianHidden: boolean
  onToggleGuardian?: () => void
  onReviewFacilities: (ids: string[]) => void
  onAddFacility?: () => void
}

export function FloorProgress({ facilities, floorId, guardianHidden, onToggleGuardian, onReviewFacilities, onAddFacility }: Props) {
  const now = useNow()
  const information = guardianInformation(floorId === undefined ? facilities : facilities.filter(facility => facility.floorId === floorId), now)
  const { state, look, message, needsCheck } = information
  const onAction = needsCheck.length > 0 ? () => onReviewFacilities(needsCheck.map(facility => facility.id)) : state === 'empty' ? onAddFacility : undefined
  const content = <>
    {!guardianHidden && <span className={`guardian-strip-portrait is-${look}`}><img src={images[look]} alt="" width={44} height={44} /></span>}
    <span className="guardian-strip-message"><strong>{message}</strong>
      <small>{state === 'current' ? 'Thanks for helping the next person.' : state === 'empty' ? 'Help share what you find.' : 'Help the next person know what to expect.'}</small></span>
    {onAction && <span className="guardian-strip-action">{state === 'empty' ? 'Add first' : 'Review'}<Icon name="back" size={14} /></span>}
  </>
  return <section className={`guardian-strip is-${state}`} aria-label="Community information check-in">
    {onAction ? <button type="button" className="guardian-strip-main" onClick={onAction}>{content}</button> : <div className="guardian-strip-main">{content}</div>}
    {onToggleGuardian && <button type="button" className="guardian-strip-toggle" onClick={onToggleGuardian}
      aria-label={guardianHidden ? 'Show the floor guardian' : 'Hide the floor guardian'}><Icon name={guardianHidden ? 'star' : 'close'} size={14} /></button>}
  </section>
}
