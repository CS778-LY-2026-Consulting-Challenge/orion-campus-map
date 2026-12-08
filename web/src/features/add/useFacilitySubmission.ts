import { useRef, useState } from 'react'
import { ZodError } from 'zod'
import { addFacility, ApiError, newRequestId } from '../../api/facilities'
import type { BuildingData, Facility, NewFacility } from '../../shared/types'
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
        if (cause instanceof ZodError) { setError('Give this facility a name of 1–60 characters.'); return }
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
      setError('Not saved. Your type and location are kept. Please retry.')
      if (cause.status !== null && cause.status >= 400 && cause.status < 500 && cause.status !== 429) {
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
