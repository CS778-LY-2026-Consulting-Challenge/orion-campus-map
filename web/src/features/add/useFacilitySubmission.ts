import { useRef, useState } from 'react'
import { ZodError } from 'zod'
import { addFacility, ApiError, canRetry, newRequestId } from '../../api/facilities'
import type { BuildingData, Facility, NewFacility } from '../../shared/types'
import { facilityProblem, FacilityLocationError, validateFacility } from './form'
import { feedbackLog } from '../places/feedbackLog'
import { reportKey } from '../places/reportKey'
import { rememberUpdate } from '../saved/yourUpdates'

type Options = {
  building: BuildingData
  onSaved: (facility: Facility) => void
  onLockChange: (locked: boolean) => void
}

/** Keep an uncertain submission immutable so Retry always uses its original ID. */
export function useFacilitySubmission({ building, onSaved, onLockChange }: Options) {
  const [pending, setPending] = useState<{ input: NewFacility; requestId: string; id: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submitting = useRef(false)

  const submit = async (input: NewFacility) => {
    if (submitting.current) return
    let submission = pending
    if (!submission) {
      try {
        // The app chooses the ID, so this phone's key for the first report can go with it (#296).
        submission = { input: validateFacility(building, input), requestId: newRequestId(), id: newRequestId() }
      } catch (cause) {
        if (cause instanceof ZodError) { setError(facilityProblem(cause, input.initialState)); return }
        if (cause instanceof FacilityLocationError) { setError(cause.message); return }
        throw cause
      }
      setPending(submission)
    }
    submitting.current = true
    setSaving(true)
    onLockChange(true)
    setError(null)
    try {
      const checked = submission.input.initialState.condition !== 'unknown'
      const saved = await addFacility(submission.input, submission.requestId, checked ? { id: submission.id, reportKey: reportKey(submission.id, 1) } : undefined)
      if (saved.state.reportVersion != null) await feedbackLog().mark(saved.id, saved.state.reportVersion, 'own')
      rememberUpdate(saved, building.building.code)
      onSaved(saved)
    } catch (cause) {
      if (!(cause instanceof ApiError)) {
        setError('Could not confirm the save. Retry uses the same submission to avoid a duplicate.')
        onLockChange(false)
        throw cause
      }
      if (canRetry(cause)) {
        setError('Not saved. What you entered is kept. Please retry.')
      } else {
        // Refused, so nothing was saved: the student can correct it.
        setPending(null)
        onLockChange(false)
        setError(cause.message)
      }
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }

  return { pending, saving, error, setError, submit }
}
