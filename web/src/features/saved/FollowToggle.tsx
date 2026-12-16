import { Icon } from '../../shared/brand'
import type { Facility } from '../../shared/types'
import { toggleFollow, useFollows } from './follows'
import './saved.css'

/**
 * Follow a facility to be told in the app when someone reports a change
 * (#299). A screen reader hears whether it is followed.
 */
export function FollowToggle({ facility, buildingCode }: { facility: Facility; buildingCode: string }) {
  const followed = useFollows().some((follow) => follow.facilityId === facility.id)
  return (
    <button type="button" className={`follow-toggle${followed ? ' is-following' : ''}`} aria-pressed={followed}
      title={followed ? `Following ${facility.name}. Tap to stop` : `Follow ${facility.name} to hear when it changes`}
      onClick={() => toggleFollow(facility, buildingCode)}>
      <Icon name="bell" size={18} /><span>{followed ? 'Following' : 'Follow'}</span>
    </button>
  )
}
