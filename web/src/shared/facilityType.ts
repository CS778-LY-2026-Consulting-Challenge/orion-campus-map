import type { FacilityType } from './types'

/** Match the API's canonical types for names previously entered as Other. */
export function canonicalFacilityType(type: FacilityType, name: string): FacilityType {
  if (type !== 'other') return type
  switch (name.trim().toLowerCase()) {
    case 'printer': return 'printer'
    case 'vending machine': return 'vending'
    default: return 'other'
  }
}
