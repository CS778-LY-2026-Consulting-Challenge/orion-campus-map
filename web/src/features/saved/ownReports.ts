// Everything a browser keeps about a report it just made (#296–#299), in one
// place, so no way of saving a report can forget part of it.
import type { Facility } from '../../shared/types'
import { feedbackLog } from '../places/feedbackLog'
import { forgetEveryBuilding } from './everyBuilding'
import { knowOwnReport } from './follows'
import { rememberUpdate } from './yourUpdates'

/**
 * Records this browser's own report: a followed facility moves to it so it
 * never alerts (#299), it is marked as its own so the browser cannot confirm
 * or thank it (#296), and it is listed under My updates (#298).
 */
export async function recordOwnReport(saved: Facility, buildingCode: string) {
  const reportVersion = saved.state.reportVersion
  if (reportVersion == null) return
  knowOwnReport(saved)
  await feedbackLog().mark(saved.id, reportVersion, 'own')
  rememberUpdate(saved, buildingCode)
  // Following and the checks ask again instead of showing the list from before this report.
  forgetEveryBuilding('facilities')
}
