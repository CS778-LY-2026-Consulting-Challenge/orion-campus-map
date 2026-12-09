// Shared types between the map module (map adapter, 2D and 3D map) and the app
// module (cards, saving, undo). See #119. A change here needs review by both
// developers.
//
// Map data (buildings, floors, rooms) comes from the map adapter, which
// validates it where it enters. Facilities and their states come from the app's
// backend, which validates them with `facilitySchema` where they enter.
import { z } from 'zod'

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
  name: string
  kind: RoomKind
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
  /** Can it be used. */
  condition: z.enum(['unknown', 'working', 'not-working']),
  /** Is it there. Floor progress (#177) counts present or absent as known. */
  presence: z.enum(['unknown', 'present', 'absent']),
  /** UTC time from the server, as an ISO string; null when nobody has reported, shown as Unknown with no date. */
  updatedAt: z.iso.datetime().nullable(),
  /** Reserved for Sprint 3; nothing shows these in Sprint 2. */
  confidence: z.enum(['single-report', 'confirmed', 'many', 'verified']).optional(),
  freshness: z.enum(['recent', 'needs-recheck']).optional(),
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
  state: facilityStateSchema,
})
export type Facility = z.infer<typeof facilitySchema>

// ------------------------------------------------------- saving (#104, #105)
// What the app sends to the backend and what the team's update list shows.
// The backend checks the same rules where requests enter it.

/** A new facility from the add form (#150), at the location picked on the map (#168). It starts as Unknown. */
export const newFacilitySchema = z.object({
  type: facilityTypeSchema,
  floorId: z.string(),
  roomId: z.string().nullable(),
  point: lngLatSchema,
  /** The form can prefill this from the type, for example 'Drinking water'. */
  name: z.string().trim().min(1).max(60),
  details: z.string().trim().max(200).nullable(),
})
export type NewFacility = z.infer<typeof newFacilitySchema>

const stateValuesSchema = facilityStateSchema.pick({ condition: true, presence: true })

/** A student's change to a facility's state (#146). Only the values given change. */
export const stateChangeSchema = stateValuesSchema.partial().refine(
  (change) => change.condition !== undefined || change.presence !== undefined,
  'Change the condition, the presence or both.',
)
export type StateChange = z.infer<typeof stateChangeSchema>

/** One saved update, as the team sees it in the recent-updates list (#148). */
export const facilityUpdateSchema = z.object({
  id: z.string(),
  facilityId: z.string(),
  facilityName: z.string(),
  /** An undo restores the values from before the update it undoes. */
  kind: z.enum(['added', 'state', 'moved', 'removed', 'undo']),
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
