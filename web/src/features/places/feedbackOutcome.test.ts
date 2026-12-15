import { expect, it } from 'vitest'
import { ApiError } from '../../api/facilities'
import { confirmOutcome, thanksOutcome } from './feedbackOutcome'

const refused = (status: number, code: string | null = null) => new ApiError('rejected', 'Refused.', status, code)
const offline = new ApiError('offline', 'Could not reach the server.')

it('marks a report as this browser\'s own only for 409 own-report', () => {
  expect(confirmOutcome(refused(409, 'own-report'))).toEqual({ kind: 'own' })
})

it('loads the newest report for any other 409, such as a report the team cleared', () => {
  expect(confirmOutcome(refused(409, 'conflict'))).toEqual({ kind: 'replaced' })
  expect(thanksOutcome(refused(409, 'conflict'))).toEqual({ kind: 'replaced' })
})

it('loads the newest report when a newer one replaced the shown one (412)', () => {
  expect(confirmOutcome(refused(412, 'version-conflict'))).toEqual({ kind: 'replaced' })
  expect(thanksOutcome(refused(412, 'version-conflict'))).toEqual({ kind: 'replaced' })
})

it('offers Retry for a confirmation that got no answer, since confirming twice counts once', () => {
  expect(confirmOutcome(offline)).toEqual({ kind: 'failed', reason: 'Check your connection and try again.', retry: true })
  expect(confirmOutcome(refused(500))).toMatchObject({ kind: 'failed', retry: true })
})

it('keeps a thanks that got no answer as sent, so it is never counted twice', () => {
  expect(thanksOutcome(offline)).toEqual({ kind: 'unknown' })
  expect(thanksOutcome(refused(503))).toEqual({ kind: 'unknown' })
})

it('lets a thanks the server certainly refused be sent again', () => {
  expect(thanksOutcome(refused(429))).toMatchObject({ kind: 'failed', retry: true })
  expect(thanksOutcome(refused(404))).toMatchObject({ kind: 'failed', retry: false })
})
