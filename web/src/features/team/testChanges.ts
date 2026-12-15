// Made-up test data for the team's check; not a real building or facility.
import type { BuildingData, WaitingChange } from '../../shared/types'
import type { TeamCheck } from './useTeamCheck'

export const building: BuildingData = {
  building: { id: 'T1', code: 'T1', name: 'Demo Hall', shape: [], entranceFloorId: 'T1-1' },
  floors: [
    { id: 'T1-1', buildingId: 'T1', name: '1', order: 0, shape: [] },
    { id: 'T1-2', buildingId: 'T1', name: '2', order: 1, shape: [] },
  ],
  rooms: [],
}

export const waitingChange = (extra: Partial<WaitingChange> = {}): WaitingChange => ({
  id: '7', kind: 'edited', at: '2026-12-14T01:00:00Z',
  facility: {
    id: 'f1', type: 'other', floorId: 'T1-1', roomId: null, point: [174.77, -36.85], name: 'Charger', details: 'By the door', quantity: 8, version: 3,
    state: { condition: 'working', presence: 'present', faultyCount: 0, updatedAt: null },
  },
  proposed: { quantity: 10, place: null, name: null, details: null },
  ...extra,
})

export const teamCheck = (extra: Partial<TeamCheck> = {}): TeamCheck => ({
  passphrase: 'team secret', refusal: null, waiting: { phase: 'loading' }, arrived: 0,
  unlock: () => {}, lock: () => {}, reload: async () => {}, session: () => null, forget: () => {}, clearArrived: () => {}, ...extra,
})
