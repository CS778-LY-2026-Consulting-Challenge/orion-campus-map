import type { ComponentProps } from 'react'
import { FacilityList } from './FacilityList'
import type { Facility } from '../../shared/types'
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
}

export function FacilityCollection({ status, onRetry, ...list }: Props) {
  if (status === 'loading') return <p role="status">Loading recorded facilities…</p>
  return <>
    {status === 'failed' && <div className="facility-load-error" role="alert">
      <p>Facility information could not be loaded.</p>
      <button type="button" className="facility-load-retry" onClick={onRetry}>Retry</button>
    </div>}
    {status === 'ready' && <FacilityList {...list} />}
  </>
}
