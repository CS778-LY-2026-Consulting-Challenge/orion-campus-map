// Shared types between the map module (map adapter, 2D and 3D map) and the app
// module (cards, saving, undo). See #119. A change here needs review by both
// developers.
//
// Map data (buildings, floors, rooms) comes from the map adapter, which
// validates it where it enters. Facilities and their states come from the app's
// backend, which validates them with `facilitySchema` where they enter.
import { z } from 'zod'
import type { Place, RoomSource } from './placeCategories'

/** [longitude, latitude] in WGS84, as in GeoJSON. */
export type LngLat = [lng: number, lat: number]

/** One or more polygons, each a list of rings (outer ring first, then holes), as in GeoJSON MultiPolygon coordinates. */
export type Shape = LngLat[][][]

export type Building = {
  /** The building number, for example '315'. */
  id: string
  /** Building number shown to students, for example '315'. */
  code: string
  name: string
  shape: Shape
  /** The floor the 3D view opens on. */
  entranceFloorId: string
}

export type Floor = {
  /** Building number and floor name, for example '315-1'. */
  id: string
  buildingId: string
  /** As signed in the building, for example '0', '1', 'B'. */
  name: string
  /** Position from the bottom, starting at 0; used to sort and stack floors. */
  order: number
  shape: Shape
}

export type RoomKind =
  | 'study'
  | 'teaching'
  | 'lab'
  | 'toilet'
  | 'food'
  | 'service'
  | 'office'
  | 'lift'
  | 'stairs'
  | 'other'

export type ToiletType = 'Female' | 'Male' | 'Unisex' | 'Accessible' | 'Gender Diverse' | 'Shower' | 'Squat'

export type Room = {
  /**
   * Floor ID and room code, for example '315-4/315-420'. Built from codes, not
   * the map source's internal IDs, so it stays the same if the source changes
   * (for example to a team-drawn floor with the same codes). Saved updates link
   * to rooms by this ID. Rooms with no code use the source's ID instead.
   */
  id: string
  floorId: string
  /** Room code such as '315-420'; null for spaces with no code, such as some stairs. */
  code: string | null
  /** The name to show: the source's name, or the subtype or kind when the source has only a generic one. */
  name: string
  /** How the room is drawn in 3D and named on routes. Lists, filters and cards use `place`. */
  kind: RoomKind
  /** Its agreed subtype and browse groups (#300, #301); null when students do not look for it. */
  place: Place | null
  /** What the source says about it, kept unchanged. */
  source: RoomSource
  /** Official map subtype; null when the source does not designate one. */
  toiletType: ToiletType | null
  /** Null when the source has only a point; the map then shows a marker (S1-AC04). */
  shape: Shape | null
  /** Where the label, marker and tap target go. */
  point: LngLat
  /** Short factual description from the source, if any. */
  details: string | null
}

/** Everything the map and the cards need about one building. Returned by the map adapter's `loadBuilding()`. */
export type BuildingData = {
  building: Building
  floors: Floor[]
  rooms: Room[]
}

const lngLatSchema = z.tuple([z.number(), z.number()])

/**
 * The types of an Added facility. Toilets and study spaces are not facility
 * types: they are rooms in the University's map data (see `RoomKind`).
 */
export const facilityTypeSchema = z.enum(['microwave', 'printer', 'vending', 'water', 'other'])
export type FacilityType = z.infer<typeof facilityTypeSchema>

export const facilityStateSchema = z.object({
  /** Can it be used. For a group, not-working means some were found not working, not all. */
  condition: z.enum(['unknown', 'working', 'partial', 'not-working']),
  /** Is it there. Floor progress (#177) counts present or absent as known. */
  presence: z.enum(['unknown', 'present', 'absent']),
  /**
   * How many were found not working: 0 when all work, 1 to the quantity when
   * some do not, null when nobody counted. The rest are not known to work.
   */
  faultyCount: z.number().int().min(0).nullable(),
  /** Checked working units in a partial report. Missing on older APIs and snapshots. */
  workingCount: z.number().int().min(1).nullable().optional(),
  /** UTC time of the latest report, as an ISO string; null when nobody has reported. A move leaves it as it is. */
  updatedAt: z.iso.datetime().nullable(),
  /** Reserved for Sprint 2; nothing shows these in Sprint 1. */
  confidence: z.enum(['single-report', 'confirmed', 'many', 'verified']).optional(),
  freshness: z.enum(['recent', 'needs-recheck']).optional(),
  /** The facility version at which the shown report was made; null until someone reports (#296). Missing on older APIs. */
  reportVersion: z.number().int().min(1).nullable().optional(),
  /** How many other phones confirmed the shown report; the reporter is never counted (#296). */
  confirmations: z.number().int().min(0).optional(),
  /** Not working until 2 other phones confirm it, and not there until 3 do (#296). */
  uncertain: z.boolean().optional(),
  /** How often the shown report was seen and thanked (#297). */
  seen: z.number().int().min(0).optional(),
  thanks: z.number().int().min(0).optional(),
})
export type FacilityState = z.infer<typeof facilityStateSchema>

export const facilitySchema = z.object({
  id: z.string(),
  type: facilityTypeSchema,
  floorId: z.string(),
  /** Null when the facility is not inside a room, for example in a corridor. */
  roomId: z.string().nullable(),
  point: lngLatSchema,
  /** For example 'Drinking water', or a note such as 'Microwave (café)'. */
  name: z.string(),
  /** Short factual description. Accessibility claims only from official or team-checked data (#77). */
  details: z.string().nullable(),
  /** How many alike facilities this record holds, such as eight microwaves in one kitchen. Correctable in Edit information. */
  quantity: z.number().int().min(1),
  /**
   * Goes up with every saved change. A change sends the version it was made
   * from, so it cannot overwrite a change it has not seen; a list or answer
   * with a lower version than the one shown is older and is not shown.
   */
  version: z.number().int().min(1),
  state: facilityStateSchema,
  /** A student added it and the team has not checked it yet (#305). Missing on older APIs. */
  unconfirmed: z.boolean().optional(),
  /** How many corrections and removal requests wait for the team's check; the old values show until then. Missing on older APIs. */
  waitingChanges: z.number().int().min(0).optional(),
}).refine(({ quantity, state }) => state.condition !== 'partial' || (
  state.presence === 'present' && state.workingCount != null && state.faultyCount !== null
  && state.workingCount < quantity && state.workingCount + state.faultyCount <= quantity
), { message: 'Partial availability needs checked counts that fit the total.', path: ['state'] })
export type Facility = z.infer<typeof facilitySchema>

// ------------------------------------------------------- saving (#104, #105)
// What the app sends to the backend and what the team's update list shows.
// The backend checks the same rules where requests enter it.

export const MAX_QUANTITY = 999

/** What was found when adding: not checked, all working, or some not working. Being there does not say it works. */
export const initialStateSchema = z.discriminatedUnion('condition', [
  z.object({ condition: z.literal('unknown'), faultyCount: z.null() }),
  z.object({ condition: z.literal('working'), faultyCount: z.literal(0) }),
  z.object({ condition: z.literal('partial'), faultyCount: z.number().int().min(0), workingCount: z.number().int().min(1) }),
  z.object({ condition: z.literal('not-working'), faultyCount: z.number().int().min(1) }),
])
export type InitialState = z.infer<typeof initialStateSchema>

/**
 * A new facility, or group of alike facilities, from the add card (#150), at
 * the location picked on the map (#168). It is saved present, with what was
 * found, in one request.
 */
export const newFacilitySchema = z.object({
  type: facilityTypeSchema,
  floorId: z.string(),
  roomId: z.string().nullable(),
  point: lngLatSchema,
  /** The form can prefill this from the type, for example 'Drinking water'. */
  name: z.string().trim().min(1).max(60),
  details: z.string().trim().max(200).nullable(),
  quantity: z.number().int().min(1).max(MAX_QUANTITY),
  initialState: initialStateSchema,
}).refine((facility) => (facility.initialState.faultyCount ?? 0) + (facility.initialState.condition === 'partial' ? facility.initialState.workingCount : 0) <= facility.quantity && (facility.initialState.condition !== 'partial' || facility.initialState.workingCount < facility.quantity), {
  message: 'More cannot be not working than there are.',
  path: ['initialState', 'faultyCount'],
})
export type NewFacility = z.infer<typeof newFacilitySchema>

/**
 * A student's report on a facility (#146): all working, some not working, or
 * none there. It replaces the latest report; counts are not added up.
 */
export const stateChangeSchema = z.discriminatedUnion('condition', [
  z.object({ condition: z.literal('working'), presence: z.literal('present'), faultyCount: z.literal(0) }),
  z.object({ condition: z.literal('partial'), presence: z.literal('present'), faultyCount: z.number().int().min(0), workingCount: z.number().int().min(1) }),
  z.object({ condition: z.literal('not-working'), presence: z.literal('present'), faultyCount: z.number().int().min(1) }),
  z.object({ condition: z.literal('unknown'), presence: z.literal('absent'), faultyCount: z.null() }),
])
export type StateChange = z.infer<typeof stateChangeSchema>

/**
 * A correction from Edit information (#261), sent as one change for the team to
 * check (#305). The name changes only for an Other facility; empty details
 * clear them. An approved new total needs a fresh report.
 */
export const facilityEditSchema = z.object({
  quantity: newFacilitySchema.shape.quantity, floorId: z.string(), roomId: z.string().nullable(), point: lngLatSchema,
  name: newFacilitySchema.shape.name, details: z.string().trim().max(200),
})
export type FacilityEdit = z.infer<typeof facilityEditSchema>

/** What a lasting change does: a new facility, a correction, or a removal (#305). */
const lastingChangeKindSchema = z.enum(['added', 'edited', 'removed'])

/** A lasting change waiting for the team's check (#306), with the facility as everyone sees it now. */
export const waitingChangeSchema = z.object({
  id: z.string(),
  kind: lastingChangeKindSchema,
  /** UTC time the student sent it, as an ISO string. */
  at: z.iso.datetime(),
  facility: facilitySchema,
  /** What a correction would change; null in it means that value stays. Null for an addition or a removal. */
  proposed: z.object({
    quantity: z.number().int().min(1).nullable(),
    place: z.object({ floorId: z.string(), roomId: z.string().nullable(), point: lngLatSchema }).nullable(),
    name: z.string().nullable(),
    /** Empty clears the details. */
    details: z.string().nullable(),
  }).nullable(),
})
export type WaitingChange = z.infer<typeof waitingChangeSchema>

const stateValuesSchema = facilityStateSchema.pick({ condition: true, presence: true, faultyCount: true, workingCount: true })

/** One saved update, as the team sees it in the recent-updates list (#148). */
export const facilityUpdateSchema = z.object({
  id: z.string(),
  facilityId: z.string(),
  facilityName: z.string(),
  /**
   * An undo restores the values from before the update it undoes. Approved and
   * rejected are the team's decisions on a lasting change (#306); moved, edited
   * and removed were saved before such changes waited for a check.
   */
  kind: z.enum(['added', 'state', 'moved', 'edited', 'removed', 'undo', 'approved', 'rejected']),
  /** What the decided change does; null for other updates. Missing on older APIs. */
  change: lastingChangeKindSchema.nullable().optional(),
  /** Null for a newly added facility. */
  previous: stateValuesSchema.nullable(),
  /** Null when a facility is removed, or its addition undone, which takes it off the map for everyone. */
  next: stateValuesSchema.nullable(),
  by: z.enum(['student', 'team']),
  /** UTC time from the server, as an ISO string. */
  at: z.iso.datetime(),
})
export type FacilityUpdate = z.infer<typeof facilityUpdateSchema>

// ---------------------------------------------------------------- map events

/** A room or facility was selected on the map; null when the selection was cleared. */
export type MapSelection = { kind: 'room' | 'facility'; id: string } | null

/** A location was picked on a floor, used when adding a facility (#168, #150). */
export type PickedLocation = { floorId: string; roomId: string | null; point: LngLat }

/** What the app passes to the map component, and the two events it gets back. */
export type CampusMapProps = {
  building: BuildingData
  facilities: Facility[]
  onSelect: (selection: MapSelection) => void
  /** The app turns picking on while its add form is open. */
  pickingLocation: boolean
  /** Null when the pick is dropped, for example when the student leaves its floor. */
  onPickLocation: (location: PickedLocation | null) => void
  /** Facilities to highlight, for the type filter (#160). */
  highlightedFacilityIds: string[]
}
