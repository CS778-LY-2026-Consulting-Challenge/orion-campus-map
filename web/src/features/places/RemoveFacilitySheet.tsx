import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ApiError, canRetry, newRequestId } from '../../api/facilities'
import { Icon } from '../../shared/brand'
import type { Facility } from '../../shared/types'

type Removal =
  | { phase: 'asking' }
  | { phase: 'saving' }
  | { phase: 'failed'; version: number; requestId: string; reason: string; retry: boolean }

/**
 * A separate confirmation replaces the details; a removal always names the
 * whole group. It waits for the team's check, and the record stays until then (#305).
 */
export function RemoveFacilitySheet({ facility, onRemove, onCancel, backLabel = 'Back to details', children }: {
  facility: Facility
  onRemove: (version: number, requestId: string) => Promise<void>
  onCancel: () => void
  backLabel?: string
  children?: ReactNode
}) {
  const [removal, setRemoval] = useState<Removal>({ phase: 'asking' })
  const [seenVersion] = useState(facility.version)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [])
  const saving = removal.phase === 'saving'
  const failed = removal.phase === 'failed' ? removal : null
  const what = facility.quantity > 1 ? `${facility.name} ×${facility.quantity}` : facility.name

  const remove = async (version: number, requestId: string) => {
    setRemoval({ phase: 'saving' })
    try {
      await onRemove(version, requestId)
    } catch (error) {
      if (!(error instanceof ApiError)) throw error
      const reason = error.kind === 'offline' ? 'Check your connection and try again.' : error.message
      setRemoval({ phase: 'failed', version, requestId, reason, retry: canRetry(error) })
    }
  }

  return (
    <section className="place-sheet facility-task-sheet" aria-label="Ask to remove this record"
      onKeyDown={(event) => {
        event.stopPropagation()
        if (event.key === 'Escape') { event.preventDefault(); if (!saving) onCancel() }
      }}>
      <header className="facility-task-heading">
        <button type="button" className="facility-task-back" disabled={saving} onClick={onCancel} aria-label={backLabel}><Icon name="back" size={21} /></button>
        <div><h2 ref={heading} tabIndex={-1}>Ask to remove this record?</h2><p>{what}</p></div>
      </header>
      <div className="place-sheet-scroll facility-delete-copy">
        <p>The team checks this first, and it stays on the map until then. If they agree, {facility.quantity > 1 ? `all ${facility.quantity} leave` : 'it leaves'} the map for everyone.</p>
        <p>Only faulty or missing today? Report usage instead.</p>
        <p role="status">{saving && 'Sending your request…'}</p>
        {failed && <p role="alert" className="facility-task-error"><strong>Not sent yet.</strong> {failed.reason}</p>}
      </div>
      <footer className="facility-task-actions facility-delete-actions">
        <button type="button" disabled={saving} onClick={onCancel}>Keep record</button>
        <button type="button" className="facility-delete-button" disabled={saving}
          onClick={() => void (failed?.retry ? remove(failed.version, failed.requestId)
            : remove(failed ? facility.version : seenVersion, newRequestId()))}>
          {saving ? 'Sending…' : failed?.retry ? 'Retry sending' : 'Send request'}
        </button>
      </footer>
      {children}
    </section>
  )
}
