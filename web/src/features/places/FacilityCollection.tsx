import type { ComponentProps } from 'react'
import { FacilityList, MapRoomList } from './FacilityList'
import type { Facility, Room } from '../../shared/types'
import './place-details.css'
import type { FacilityLoadStatus } from './sharedFacilities'

export type FacilityCollectionData = {
  facilities: Facility[]
  status: FacilityLoadStatus
  retry: () => void
}

type Props = ComponentProps<typeof FacilityList> & {
  status: FacilityLoadStatus
  onRetry: () => void
  /** Rooms from the map data, listed after the facilities. They show whatever the facility API does (#246). */
  mapRooms?: Room[]
}

export function FacilityCollection({ status, onRetry, mapRooms = [], ...list }: Props) {
  return <>
    {status === 'loading' && <p role="status">Loading recorded facilities…</p>}
    {status === 'failed' && <div className="facility-load-error" role="alert">
      <p>Facility information could not be loaded.</p>
      <button type="button" className="facility-load-retry" onClick={onRetry}>Retry</button>
    </div>}
    {status === 'ready' && <FacilityList {...list} />}
    {list.onHighlight && <MapRoomList rooms={mapRooms} highlightedIds={list.highlightedIds} onHighlight={list.onHighlight} />}
  </>
}
