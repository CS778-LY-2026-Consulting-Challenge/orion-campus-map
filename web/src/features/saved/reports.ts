// One way to name a report everywhere (#296–#299): its facility and the
// facility version at which it was made.
export type ReportRef = { facilityId: string; reportVersion: number }

/** True when two records are about the same report. */
export const sameReport = (a: ReportRef) => (b: ReportRef) => a.facilityId === b.facilityId && a.reportVersion === b.reportVersion
