// The room categories agreed in #300 (docs/design/2026-12-15-place-category-proposal.md),
// for the first release (#301). Each room students may look for gets one
// subtype and one or more of seven browse groups. Everything else (offices,
// internal and circulation space, records with only a generic name, records
// the source does not publish, and purposes still to be checked) gets none:
// it is drawn on the map but never listed, filtered or counted.

/** The seven browse groups. There is no Accommodation group. */
export const PLACE_GROUPS = ['learning', 'toilets', 'food', 'services', 'things-to-do', 'shopping', 'parking'] as const
export type PlaceGroup = (typeof PLACE_GROUPS)[number]

export const placeGroupLabels: Record<PlaceGroup, string> = {
  learning: 'Learning spaces',
  toilets: 'Toilets and showers',
  food: 'Food and drink',
  services: 'Student services',
  'things-to-do': 'Things to do',
  shopping: 'Shopping',
  parking: 'Parking',
}

/** Each first-release subtype, with its label and the group it falls back to when the source gives none. */
const SUBTYPES = {
  study: { label: 'Study space', group: 'learning' },
  library: { label: 'Library', group: 'learning' },
  teaching: { label: 'Teaching space', group: 'learning' },
  'lecture-theatre': { label: 'Lecture theatre', group: 'learning' },
  'computer-room': { label: 'Computer room', group: 'learning' },
  'specialist-lab': { label: 'Specialist lab', group: 'learning' },
  'research-lab': { label: 'Research lab', group: 'learning' },
  'postgraduate-lab': { label: 'Postgraduate lab', group: 'learning' },
  'undergraduate-lab': { label: 'Undergraduate lab', group: 'learning' },
  music: { label: 'Music space', group: 'learning' },
  media: { label: 'Media space', group: 'learning' },
  toilet: { label: 'Toilet', group: 'toilets' },
  shower: { label: 'Shower', group: 'toilets' },
  food: { label: 'Food venue', group: 'food' },
  bar: { label: 'Bar', group: 'food' },
  'student-hub': { label: 'Student Hub', group: 'services' },
  health: { label: 'Health and counselling', group: 'services' },
  'disability-support': { label: 'Disability support', group: 'services' },
  parenting: { label: 'Parenting room', group: 'services' },
  kitchen: { label: 'Kitchen', group: 'services' },
  gym: { label: 'Gym', group: 'things-to-do' },
  community: { label: 'Community space', group: 'things-to-do' },
  grocery: { label: 'Grocery and convenience', group: 'shopping' },
  pharmacy: { label: 'Pharmacy', group: 'shopping' },
  post: { label: 'Postal service', group: 'shopping' },
  retail: { label: 'Other retail', group: 'shopping' },
  'bike-storage': { label: 'Bike storage', group: 'parking' },
  'vehicle-parking': { label: 'Vehicle parking', group: 'parking' },
} as const satisfies Record<string, { label: string; group: PlaceGroup }>
export type PlaceSubtype = keyof typeof SUBTYPES

export function placeSubtypeLabel(subtype: PlaceSubtype): string {
  return SUBTYPES[subtype].label
}

/** Where a room students may look for belongs. A room in several groups is still one room. */
export type Place = { subtype: PlaceSubtype; groups: PlaceGroup[] }

/** What the source says about a room, kept as it was (provenance). */
export type RoomSource = { name: string; type: string; categories: string[] }

// The source's types for each subtype. Types not here have no subtype:
// offices, internal and circulation space, lifts and stairs (wayfinding, not
// destinations), Information Serv and Emergency (purpose still to be
// checked), and any type the source adds later.
const BY_TYPE: Partial<Record<string, PlaceSubtype>> = {
  'Study spaces': 'study', Library: 'library',
  'Teaching spaces': 'teaching', 'Lecture theatres': 'lecture-theatre', 'Computer labs': 'computer-room',
  Laboratories: 'specialist-lab', 'Lab-Research': 'research-lab', 'Lab-Postgrad': 'postgraduate-lab',
  'Lab-Undergrad': 'undergraduate-lab', 'Lab-Music': 'music', 'Lab-Media': 'media',
  Female: 'toilet', Male: 'toilet', Unisex: 'toilet', Accessible: 'toilet', 'Gender Diverse': 'toilet', Squat: 'toilet', Shower: 'shower',
  'Cafes and Restaurants': 'food', Bars: 'bar',
  'Student hubs': 'student-hub', 'Health and counselling': 'health', 'Disability services': 'disability-support',
  'Parent Space': 'parenting', Kitchen: 'kitchen',
  Gyms: 'gym', 'Student spaces': 'community',
  Groceries: 'grocery', Pharmacy: 'pharmacy', Post: 'post',
  'Bike Store': 'bike-storage', 'Parking For Vehicles': 'vehicle-parking',
}

// The source's categories as browse groups. Accommodation is not a group,
// and Drinking Fountains are points, not rooms.
const BY_CATEGORY: Partial<Record<string, PlaceGroup>> = {
  'Learning spaces': 'learning', 'Toilets and Showers': 'toilets', 'Food and Drink': 'food',
  'Student Services': 'services', 'Things to do': 'things-to-do', Shopping: 'shopping', Parking: 'parking',
}

/** The source's names for records with no real name. Compared trimmed and in any case. */
const GENERIC_NAMES = new Set(['nonasgn rentable', 'unclassified facilities', 'non usable area', 'general facility', 'ancillary area'])

export function isGenericName(name: string): boolean {
  return GENERIC_NAMES.has(name.trim().toLowerCase())
}

/** The source publishes a record on its own map with status 3; status 1 records are not shown there. */
const PUBLISHED = 3

// Purposes that replace a Learning spaces membership: they are never study
// spaces, mixed use included.
const PROTECTED: readonly PlaceSubtype[] = ['community', 'disability-support']

/**
 * The subtype and groups of one room from the source, or null when students
 * do not look for it. A category alone never makes a record a destination,
 * and a name is never used to choose a subtype.
 */
export function classifyRoom(source: RoomSource, status: number): Place | null {
  if (status !== PUBLISHED) return null
  const subtype = subtypeOf(source)
  if (!subtype || isPendingCheck(source, subtype)) return null
  let groups = [...new Set(source.categories.flatMap((c) => BY_CATEGORY[c] ?? []))]
  if (PROTECTED.includes(subtype)) groups = groups.filter((g) => g !== 'learning')
  // Libraries show with learning, not with things to do.
  if (subtype === 'library') groups = [...new Set(['learning' as const, ...groups.filter((g) => g !== 'things-to-do')])]
  if (groups.length === 0) groups = [SUBTYPES[subtype].group]
  return { subtype, groups: PLACE_GROUPS.filter((g) => groups.includes(g)) }
}

function subtypeOf(source: RoomSource): PlaceSubtype | null {
  const subtype = BY_TYPE[source.type]
  if (subtype) return subtype
  // A General Facility is a shop or a food venue only when the source puts it
  // there and it has a real name.
  if (source.type === 'General Facility' && !isGenericName(source.name)) {
    if (source.categories.includes('Shopping')) return 'retail'
    if (source.categories.includes('Food and Drink')) return 'food'
  }
  return null
}

/**
 * Records whose name and category disagree with their type, held until
 * someone checks their purpose (#300, rule 6): a study space called a lobby,
 * a Student Hub called a study area, a gym the source also files as a toilet.
 */
function isPendingCheck(source: RoomSource, subtype: PlaceSubtype): boolean {
  if (subtype === 'study') return /\blobby\b/i.test(source.name)
  if (subtype === 'student-hub') return /\bstudy\b/i.test(source.name)
  if (subtype === 'gym') return source.categories.includes('Toilets and Showers')
  return false
}
