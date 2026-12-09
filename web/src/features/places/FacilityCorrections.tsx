import { useState } from 'react'
import { ApiError, canRetry, newRequestId } from '../../api/facilities'
import { Icon } from '../../shared/brand'
import type { Facility } from '../../shared/types'

type Removal =
  | { phase: 'closed' } | { phase: 'menu' }
  /** The version is the one the student saw when they asked to remove it. */
  | { phase: 'asking'; version: number }
  | { phase: 'saving'; version: number; requestId: string }
  /** A removal with no clear answer keeps its request ID, so Retry sends the same one and the server saves it once. */
  | { phase: 'failed'; version: number; requestId: string; reason: string; retry: boolean }

/** Brings what just opened into view: on a phone the details sheet is short. */
const reveal = (element: HTMLElement | null) => element?.scrollIntoView({ block: 'nearest' })

/**
 * Fixing a facility recorded wrongly (#261), under More on its card: move the
 * whole group, or remove it if it was added by mistake. Both are saved for
 * everyone and the team can undo them (#148). Once removed, the facility
 * leaves the map and lists, and its card closes.
 */
export function FacilityCorrections({ facility, onMove, onRemove }: {
  facility: Facility
  onMove: () => void
  onRemove: (version: number, requestId: string) => Promise<void>
}) {
  const [removal, setRemoval] = useState<Removal>({ phase: 'closed' })
  const saving = removal.phase === 'saving'
  const { quantity } = facility
  const what = quantity > 1 ? `the whole group, ${facility.name} ×${quantity},` : `this ${facility.name.toLowerCase()}`

  const remove = async (version: number, requestId: string) => {
    setRemoval({ phase: 'saving', version, requestId })
    try {
      await onRemove(version, requestId)
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      const reason = error.kind === 'offline' ? 'Check your connection and try again.' : error.message
      setRemoval({ phase: 'failed', version, requestId, reason, retry: canRetry(error) })
    }
  }

  if (removal.phase === 'closed' || removal.phase === 'menu') {
    const open = removal.phase === 'menu'
    return (
      <section className="place-corrections" aria-label="More actions">
        <button type="button" className="place-more" aria-expanded={open}
          onClick={() => setRemoval({ phase: open ? 'closed' : 'menu' })}>
          More<Icon name={open ? 'up' : 'down'} size={16} />
        </button>
        {open && <div ref={reveal} className="place-corrections-actions">
          <button type="button" onClick={onMove}><Icon name="present" size={17} />Move</button>
          <button type="button" className="place-remove" onClick={() => setRemoval({ phase: 'asking', version: facility.version })}>
            <Icon name="absent" size={17} />Remove
          </button>
        </div>}
      </section>
    )
  }

  const failed = removal.phase === 'failed' ? removal : null
  const asked = removal.version
  return (
    <section className="place-corrections" aria-label="Remove facility">
      <div ref={reveal} className="place-remove-confirm">
        <p><strong>Remove {what} recorded here?</strong> It leaves the map and lists for everyone. If it is only broken or missing today, update its usage instead.</p>
        {/* Always in the page, so screen readers announce each change. */}
        <p role="status" className="place-remove-status">{saving && 'Removing…'}</p>
        {failed && <p role="alert" className="place-remove-failed"><strong>Not removed yet.</strong> {failed.reason}</p>}
        <div className="place-corrections-actions">
          <button type="button" disabled={saving} onClick={() => setRemoval({ phase: 'closed' })}>Keep it</button>
          <button type="button" className="place-remove" disabled={saving}
            onClick={() => void (failed?.retry ? remove(failed.version, failed.requestId)
              // After a refusal the card shows the facility as it is now, so the removal is made from that.
              : remove(failed ? facility.version : asked, newRequestId()))}>
            {failed?.retry ? 'Retry' : quantity > 1 ? 'Remove whole group' : 'Remove'}
          </button>
        </div>
      </div>
    </section>
  )
}
