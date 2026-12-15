import { Icon } from '../../shared/brand'
import './team.css'

/** Tells an unlocked team member that new changes arrived (#306), wherever they are in the app. */
export function TeamAlert({ arrived, onReview, onDismiss }: { arrived: number; onReview: () => void; onDismiss: () => void }) {
  // The region stays in the page, so a screen reader announces what appears in it.
  return <div role="status">
    {arrived > 0 && <div className="team-alert">
      <span>{arrived === 1 ? '1 new change is' : `${arrived} new changes are`} waiting for a check.</span>
      <button type="button" className="team-alert-review" onClick={onReview}>Review</button>
      <button type="button" aria-label="Dismiss" onClick={onDismiss}><Icon name="close" size={18} /></button>
    </div>}
  </div>
}
