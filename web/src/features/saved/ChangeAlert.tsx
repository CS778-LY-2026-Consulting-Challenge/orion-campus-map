import { useEffect, useState } from 'react'
import { Icon } from '../../shared/brand'
import { changeDetail, changeKey, changeTitle, claimAlerts, markRead, THIS_PAGE, useChanges } from './follows'
import type { SavedPlace } from './savedPlaces'
import { sameReport } from './reports'
import './saved.css'

/**
 * The in-app alert for changes to followed facilities (#299). Each change
 * alerts once, in one tab: this page claims new changes through storage
 * before showing them. One change shows with View; several at once show as
 * one summary that opens Changes, so none is passed over. The words sit in a
 * live region, so a screen reader reads them out.
 */
export function ChangeAlert({ onOpen, onOpenChanges }: { onOpen: (place: SavedPlace) => void; onOpenChanges: () => void }) {
  const list = useChanges()
  const waiting = list.some((change) => !change.announced)
  useEffect(() => { if (waiting) claimAlerts() }, [waiting])
  const [dismissed, setDismissed] = useState<ReadonlySet<string>>(new Set())
  const mine = list.filter((change) => change.announcedIn === THIS_PAGE && !change.read && !dismissed.has(changeKey(change)))
  const dismiss = () => setDismissed(new Set([...dismissed, ...mine.map(changeKey)]))

  let alert = null
  if (mine.length === 1) {
    const [change] = mine
    alert = <>
      <p><strong>{changeTitle(change)}</strong><span>{changeDetail(change)}</span></p>
      <button type="button" className="change-alert-view" onClick={() => {
        markRead(sameReport(change))
        onOpen({ kind: 'facility', id: change.facilityId, buildingCode: change.buildingCode, name: change.name })
      }}>View</button>
    </>
  } else if (mine.length > 1) {
    alert = <>
      <p><strong>{mine.length} followed facilities changed</strong><span>{mine.map((change) => change.name).join(', ')}</span></p>
      <button type="button" className="change-alert-view" onClick={() => { dismiss(); onOpenChanges() }}>View changes</button>
    </>
  }

  return (
    <div className="change-alert-region" role="status" aria-live="polite" aria-atomic="true">
      {alert && <div className="change-alert">
        <Icon name="bell" size={22} />
        {alert}
        <button type="button" className="change-alert-close" aria-label="Dismiss alert" onClick={dismiss}><Icon name="close" size={18} /></button>
      </div>}
    </div>
  )
}
