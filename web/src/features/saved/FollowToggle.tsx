import { useState } from 'react'
import { Icon } from '../../shared/brand'
import type { Facility } from '../../shared/types'
import { MAX_FOLLOWS, toggleFollow, useFollows } from './follows'
import './saved.css'

/**
 * Follow a facility to be told in the app when someone reports a change
 * (#299). A screen reader hears whether it is followed.
 */
export function FollowToggle({ facility, buildingCode }: { facility: Facility; buildingCode: string }) {
  const followed = useFollows().some((follow) => follow.facilityId === facility.id)
  const [full, setFull] = useState(false)
  return (<>
    <button type="button" className={`follow-toggle${followed ? ' is-following' : ''}`} aria-pressed={followed}
      title={followed ? `Following ${facility.name}. Tap to stop` : `Follow ${facility.name} to hear when it changes`}
      onClick={() => setFull(toggleFollow(facility, buildingCode) === 'full')}>
      <Icon name="bell" size={18} /><span>{followed ? 'Following' : 'Follow'}</span>
    </button>
    {full && !followed && <span className="follow-full" role="status">You can follow up to {MAX_FOLLOWS} facilities. Stop following one under Me first.</span>}
  </>)
}
