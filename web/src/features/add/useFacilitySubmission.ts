import { useRef, useState } from 'react'
import { ZodError } from 'zod'
import { addFacility, ApiError, canRetry, newRequestId } from '../../api/facilities'
import { MAX_QUANTITY, type BuildingData, type Facility, type NewFacility } from '../../shared/types'
import { FacilityLocationError, validateFacility } from './form'

type Options = {
  building: BuildingData
  onSaved: (facility: Facility) => void
  onLockChange: (locked: boolean) => void
}

/** Keep an uncertain submission immutable so Retry always uses its original ID. */
export function useFacilitySubmission({ building, onSaved, onLockChange }: Options) {
  const [pending, setPending] = useState<{ input: NewFacility; requestId: string } | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const submitting = useRef(false)

  const submit = async (input: NewFacility) => {
    if (submitting.current) return
    let submission = pending
    if (!submission) {
      try {
        submission = { input: validateFacility(building, input), requestId: newRequestId() }
      } catch (cause) {
        if (cause instanceof ZodError) { setError(problemWith(cause)); return }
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
      onSaved(await addFacility(submission.input, submission.requestId))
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

/** What to correct in the add card, from the first field the shared schema refused. */
function problemWith(error: ZodError): string {
  const field = error.issues[0]?.path.join('.')
  if (field === 'quantity') return `Enter how many there are: a whole number from 1 to ${MAX_QUANTITY}.`
  if (field?.startsWith('initialState')) return 'Enter how many are not working: from 1 to the total.'
  return 'Give this facility a name of 1–60 characters.'
}
