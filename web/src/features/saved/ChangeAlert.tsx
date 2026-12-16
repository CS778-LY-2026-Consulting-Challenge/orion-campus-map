import { useEffect, useState } from 'react'
import { Icon } from '../../shared/brand'
import { changeDetail, changeTitle, markChanges, useChanges, type FacilityChange } from './follows'
import type { SavedPlace } from './savedPlaces'
import './saved.css'

/**
 * The in-app alert for a change to a followed facility (#299). Each change
 * alerts once: it is marked as alerted as soon as it shows, in every tab. The
 * words sit in a live region, so a screen reader reads them out.
 */
export function ChangeAlert({ onOpen }: { onOpen: (place: SavedPlace) => void }) {
  const waiting = useChanges().find((change) => !change.announced)
  const [shown, setShown] = useState<FacilityChange | null>(null)
  // A new change takes the alert's place as soon as it arrives (React's "adjust state while rendering").
  if (waiting && (shown?.facilityId !== waiting.facilityId || shown.reportVersion !== waiting.reportVersion)) setShown(waiting)
  useEffect(() => {
    if (waiting) markChanges('announced', (change) => change.facilityId === waiting.facilityId && change.reportVersion === waiting.reportVersion)
  }, [waiting])

  return (
    <div className="change-alert-region" role="status" aria-live="polite" aria-atomic="true">
      {shown && <div className="change-alert">
        <Icon name="bell" size={22} />
        <p><strong>{changeTitle(shown)}</strong><span>{changeDetail(shown)}</span></p>
        <button type="button" className="change-alert-view" onClick={() => {
          markChanges('read', (change) => change.facilityId === shown.facilityId && change.reportVersion === shown.reportVersion)
          setShown(null)
          onOpen({ kind: 'facility', id: shown.facilityId, buildingCode: shown.buildingCode, name: shown.name })
        }}>View</button>
        <button type="button" className="change-alert-close" aria-label="Dismiss alert" onClick={() => setShown(null)}><Icon name="close" size={18} /></button>
      </div>}
    </div>
  )
}
