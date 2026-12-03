import { useEffect, useMemo, useRef, useState } from "react";
import OrionFloorStack from "./OrionFloorStack";

type BuildingId = "orion" | "wren" | "kestrel" | "fantail";
type FloorId = "G" | "1" | "2" | "3" | "4" | "5" | "6";
type Condition = "Working" | "Not working" | "Unknown" | "Uncertain";
type CategoryId = "water" | "microwave" | "study" | "toilet" | "printer";
type CampusTab = "explore" | "contribute" | "me";
type DesktopItem =
  | "ask"
  | "campus"
  | "study"
  | "facilities"
  | "update"
  | "busy"
  | "tags"
  | "ratings"
  | "news"
  | "contributions"
  | "saved"
  | "aboutKiwi"
  | "data"
  | "help"
  | "aboutOrion";

const desktopItemLabels: Record<DesktopItem, string> = {
  ask: "Ask Map",
  campus: "Campus map",
  study: "Study spaces",
  facilities: "Facilities",
  update: "Update a facility",
  busy: "Busy now",
  tags: "Add tags",
  ratings: "Rate a place",
  news: "Kiwi news",
  contributions: "Your contributions",
  saved: "Saved",
  aboutKiwi: "About Kiwi",
  data: "Your data in Orion",
  help: "Help & feedback",
  aboutOrion: "About Orion",
};

type Facility = {
  id: string;
  name: string;
  type: string;
  room: string;
  condition: Condition;
  updated?: string;
  detail: string;
  x: number;
  y: number;
  buildingId?: BuildingId;
  floor?: FloorId;
  category?: CategoryId;
  photo?: string;
};

type Room = {
  id: string;
  name: string;
  code: string;
  use: string;
  detail: string;
  x: number;
  y: number;
  w: number;
  h: number;
};

type Building = {
  id: BuildingId;
  name: string;
  code: string;
  description: string;
  floors: FloorId[];
  progress: string;
  facilities: number;
  working: number;
  notWorking: number;
  unknown: number;
  x: number;
  y: number;
  rotate: number;
  shape: string;
};

const buildings: Building[] = [
  {
    id: "orion",
    name: "Orion Hall",
    code: "ORI",
    description: "Study commons, teaching rooms and shared facilities across seven levels.",
    floors: ["G", "1", "2", "3", "4", "5", "6"],
    progress: "Basics known 3/4",
    facilities: 43,
    working: 29,
    notWorking: 6,
    unknown: 8,
    x: 67,
    y: 27,
    rotate: 0,
    shape: "M0 0h96v62H0z",
  },
  {
    id: "wren",
    name: "Wren Library",
    code: "WRE",
    description: "Library collections, quiet rooms and research support.",
    floors: ["G", "1", "2"],
    progress: "Basics known 4/4",
    facilities: 14,
    working: 10,
    notWorking: 1,
    unknown: 3,
    x: 21,
    y: 19,
    rotate: 0,
    shape: "M0 0h96v62H0z",
  },
  {
    id: "kestrel",
    name: "Kestrel Science Hall",
    code: "KES",
    description: "Teaching laboratories and shared science facilities.",
    floors: ["G", "1", "2", "3"],
    progress: "Basics known 2/4",
    facilities: 18,
    working: 12,
    notWorking: 2,
    unknown: 4,
    x: 74,
    y: 52,
    rotate: 0,
    shape: "M0 0h96v62H0z",
  },
  {
    id: "fantail",
    name: "Fantail Engineering",
    code: "FAN",
    description: "Workshops, project rooms and engineering studios.",
    floors: ["G", "1", "2"],
    progress: "Basics known 3/4",
    facilities: 9,
    working: 5,
    notWorking: 0,
    unknown: 4,
    x: 79,
    y: 70,
    rotate: 0,
    shape: "M0 0h96v62H0z",
  },
];

const categoryOptions: Array<{
  id: CategoryId;
  label: string;
  countLabel: string;
  color: string;
  icon: string;
}> = [
  { id: "water", label: "Water", countLabel: "water", color: "#D2F3E0", icon: "water" },
  {
    id: "microwave",
    label: "Microwave",
    countLabel: "microwaves",
    color: "#FFE1C7",
    icon: "microwave",
  },
  {
    id: "study",
    label: "Study space",
    countLabel: "study spaces",
    color: "#D7ECFF",
    icon: "study",
  },
  { id: "toilet", label: "Toilet", countLabel: "toilets", color: "#E8E4F8", icon: "toilet" },
  {
    id: "printer",
    label: "Printer",
    countLabel: "printers",
    color: "#FEF0BF",
    icon: "printer",
  },
];

const facilityPresets: Record<
  CategoryId,
  {
    typeLabel: string;
    types: string[];
    detailLabel: string;
    details: string[];
  }
> = {
  water: {
    typeLabel: "Water facility",
    types: ["Bottle refill", "Drinking fountain"],
    detailLabel: "Current status",
    details: ["Working", "Not working", "Not sure"],
  },
  microwave: {
    typeLabel: "Microwave type",
    types: ["Kitchen microwave", "Countertop microwave"],
    detailLabel: "Current status",
    details: ["Working", "Not working", "Not sure"],
  },
  study: {
    typeLabel: "Study space type",
    types: ["Quiet study", "Group study", "Study booth"],
    detailLabel: "Access",
    details: ["Open seating", "Bookable", "Restricted access"],
  },
  toilet: {
    typeLabel: "Toilet type",
    types: ["Standard toilet", "Accessible toilet", "All-gender toilet"],
    detailLabel: "Access",
    details: ["Public access", "Restricted access", "Not sure"],
  },
  printer: {
    typeLabel: "Printer type",
    types: ["Mono printer", "Colour printer"],
    detailLabel: "Current status",
    details: ["Working", "Not working", "Not sure"],
  },
};

type AddFacilitySubmission = {
  category: CategoryId;
  buildingId: BuildingId;
  floor: FloorId;
  x: number;
  y: number;
  name: string;
  detailChoice: string;
  photo: string | null;
};

type FollowUpNotification = {
  id: string;
  kind: "confirmed" | "corrected";
  facilityName: string;
  location: string;
  facilityId?: string;
};

const followUpStorageKey = "orion-follow-up-notifications";

function readFollowUpNotifications(): FollowUpNotification[] {
  try {
    const stored = window.localStorage.getItem(followUpStorageKey);
    return stored ? (JSON.parse(stored) as FollowUpNotification[]) : [];
  } catch {
    return [];
  }
}

function queueFollowUpNotification(notification: FollowUpNotification) {
  try {
    const pending = readFollowUpNotifications();
    window.localStorage.setItem(followUpStorageKey, JSON.stringify([...pending, notification]));
  } catch {
    // Storage may be unavailable in private browsing; immediate Echo still works.
  }
}

const buildingCategoryCounts: Record<BuildingId, Record<CategoryId, number>> = {
  orion: { water: 2, microwave: 1, study: 5, toilet: 3, printer: 2 },
  wren: { water: 1, microwave: 0, study: 8, toilet: 2, printer: 3 },
  kestrel: { water: 0, microwave: 2, study: 2, toilet: 2, printer: 1 },
  fantail: { water: 2, microwave: 1, study: 0, toilet: 1, printer: 0 },
};

type FloorStackSummary = {
  facilities: number;
  working: number;
  notWorking: number;
  unknown: number;
  categories: Partial<Record<CategoryId, number>>;
};

const overviewFloorData: Partial<Record<BuildingId, Partial<Record<FloorId, FloorStackSummary>>>> =
  {
    wren: {
      G: {
        facilities: 5,
        working: 4,
        notWorking: 0,
        unknown: 1,
        categories: { water: 1, study: 3, toilet: 1 },
      },
      "1": {
        facilities: 6,
        working: 4,
        notWorking: 1,
        unknown: 1,
        categories: { study: 4, toilet: 1, printer: 2 },
      },
    },
    kestrel: {
      G: {
        facilities: 4,
        working: 3,
        notWorking: 0,
        unknown: 1,
        categories: { microwave: 1, toilet: 1, printer: 1 },
      },
      "1": {
        facilities: 5,
        working: 3,
        notWorking: 1,
        unknown: 1,
        categories: { microwave: 1, study: 1, toilet: 1 },
      },
      "2": {
        facilities: 5,
        working: 4,
        notWorking: 1,
        unknown: 0,
        categories: { study: 1, toilet: 1 },
      },
    },
    fantail: {
      G: {
        facilities: 3,
        working: 2,
        notWorking: 0,
        unknown: 1,
        categories: { water: 1, microwave: 1 },
      },
      "1": {
        facilities: 3,
        working: 2,
        notWorking: 0,
        unknown: 1,
        categories: { water: 1, toilet: 1 },
      },
    },
  };

type ContributionCard = {
  id: string;
  category: CategoryId;
  type: "status" | "rating" | "missing";
  place: string;
  location: string;
  context: string;
  thanks: string;
  facilityId?: string;
  floor?: FloorId;
  question?: string;
  answers?: string[];
  kind?: string;
  desktopOnly?: boolean;
};

const initialContributionCards: ContributionCard[] = [
  {
    id: "water-check",
    category: "water",
    type: "status",
    place: "Bottle refill",
    location: "Orion Hall · Floor 2",
    context: "Last checked 12 days ago",
    thanks: "This helps 23 students on Floor 2",
    facilityId: "water-2",
    floor: "2",
  },
  {
    id: "wren-rating",
    category: "study",
    type: "rating",
    place: "Wren Library",
    location: "Quiet rooms",
    context: "You visited recently",
    thanks: "This helps students choose a quiet place",
  },
  {
    id: "microwave-check",
    category: "microwave",
    type: "status",
    place: "Kitchen microwave",
    location: "Orion Hall · Floor 1",
    context: "Condition may have changed",
    thanks: "This helps 18 students on Floor 1",
    facilityId: "microwave-1",
    floor: "1",
  },
  {
    id: "toilet-check",
    category: "toilet",
    type: "status",
    place: "Accessible toilet",
    location: "Kestrel Science Hall · Ground floor",
    context: "No recent condition check",
    thanks: "This helps visitors to Kestrel Science Hall",
  },
  {
    id: "printer-check",
    category: "printer",
    type: "status",
    place: "Colour printer",
    location: "Orion Hall · Floor 1",
    context: "Last checked 8 days ago",
    thanks: "This helps 31 students on Floor 1",
    facilityId: "printer-1",
    floor: "1",
  },
  {
    id: "desktop-water-missing",
    category: "water",
    type: "missing",
    place: "Water refill",
    location: "Kestrel Science Hall · Floor 2",
    context: "No one has added this yet",
    thanks: "You helped fill a gap on this floor",
    question: "Is there a water refill on this floor?",
    answers: ["Yes", "No", "Not sure"],
    kind: "Missing info",
    desktopOnly: true,
  },
  {
    id: "desktop-microwave-missing",
    category: "microwave",
    type: "missing",
    place: "Kitchen microwave",
    location: "Orion Hall · Floor 1",
    context: "Condition not checked yet",
    thanks: "The microwave record is up to date",
    facilityId: "microwave-1",
    floor: "1",
    question: "Is it working right now?",
    answers: ["Working", "Not working", "Not sure"],
    kind: "Missing info",
    desktopOnly: true,
  },
  {
    id: "desktop-wren-rating",
    category: "study",
    type: "rating",
    place: "Wren Library",
    location: "Wren Library",
    context: "You visited recently",
    thanks: "Your rating makes this place easier to understand",
    question: "How would you rate this building?",
    kind: "Rate a building",
    desktopOnly: true,
  },
  {
    id: "desktop-toilet-missing",
    category: "toilet",
    type: "missing",
    place: "Accessible toilet",
    location: "Kestrel Science Hall · Ground",
    context: "Is it still here?",
    thanks: "The accessible toilet record is clearer now",
    question: "Can you see it now?",
    answers: ["It's here", "Not here", "Not sure"],
    kind: "Missing info",
    desktopOnly: true,
  },
  {
    id: "desktop-study-rating",
    category: "study",
    type: "rating",
    place: "Study commons",
    location: "Orion Hall · Floor 1",
    context: "You saved this place",
    thanks: "Your rating helps describe this study place",
    question: "How would you rate this place?",
    kind: "Rate a place",
    desktopOnly: true,
  },
];

const initialFacilities: Record<FloorId, Facility[]> = {
  G: [
    {
      id: "lift-g",
      name: "East lift",
      type: "Lift",
      room: "East lobby",
      condition: "Working",
      updated: "Updated 18 Jun",
      detail: "Step-free access between the ground and third floors.",
      x: 31,
      y: 38,
    },
    {
      id: "water-g",
      name: "Bottle refill",
      type: "Water",
      room: "Central corridor",
      condition: "Unknown",
      detail: "A facility record exists, but its current condition has not been checked.",
      x: 63,
      y: 57,
    },
  ],
  "1": [
    {
      id: "printer-1",
      name: "Colour printer",
      type: "Printing",
      room: "Learning commons",
      condition: "Working",
      updated: "Updated 20 Jun",
      detail: "A3 and A4 printing. Campus card release is beside the device.",
      x: 34,
      y: 41,
    },
    {
      id: "lift-1",
      name: "East lift",
      type: "Lift",
      room: "East lobby",
      condition: "Not working",
      updated: "Updated 21 Jun",
      detail: "Reported out of service. Use the west lift near the main stairs.",
      x: 70,
      y: 32,
    },
    {
      id: "microwave-1",
      name: "Kitchen microwave",
      type: "Kitchen",
      room: "Student kitchen",
      condition: "Unknown",
      detail: "A facility record exists, but its current condition has not been checked.",
      x: 66,
      y: 67,
    },
    {
      id: "water-1",
      name: "Bottle refill",
      type: "Water",
      room: "Study commons",
      condition: "Working",
      updated: "Updated 20 Jun",
      detail: "A cold-water refill point beside the study commons.",
      x: 47,
      y: 31,
    },
    {
      id: "printer-b-1",
      name: "Mono printer",
      type: "Printing",
      room: "Group rooms",
      condition: "Working",
      updated: "Updated 19 Jun",
      detail: "A4 printing for the group-room corridor.",
      x: 49,
      y: 59,
    },
    {
      id: "lift-west-1",
      name: "West lift",
      type: "Lift",
      room: "West lobby",
      condition: "Working",
      updated: "Updated 18 Jun",
      detail: "Step-free access between all seven Orion Hall levels.",
      x: 79,
      y: 48,
    },
  ],
  "2": [
    {
      id: "water-2",
      name: "Bottle refill",
      type: "Water",
      room: "North corridor",
      condition: "Working",
      updated: "Updated 19 Jun",
      detail: "Cold water refill point beside the accessible bathroom.",
      x: 45,
      y: 28,
    },
    {
      id: "printer-2",
      name: "Mono printer",
      type: "Printing",
      room: "Open study",
      condition: "Uncertain",
      updated: "Checked 12 Jun",
      detail: "One recent report says the printer may be unreliable.",
      x: 74,
      y: 55,
    },
  ],
  "3": [
    {
      id: "lift-3",
      name: "East lift",
      type: "Lift",
      room: "East lobby",
      condition: "Working",
      updated: "Updated 18 Jun",
      detail: "Step-free access to all Orion Hall floors.",
      x: 69,
      y: 35,
    },
    {
      id: "shower-3",
      name: "Accessible shower",
      type: "Shower",
      room: "Wellbeing suite",
      condition: "Working",
      updated: "Updated 16 Jun",
      detail: "An accessible shower and changing space.",
      x: 35,
      y: 61,
    },
  ],
  "4": [
    {
      id: "water-4",
      name: "Bottle refill",
      type: "Water",
      room: "Science labs corridor",
      condition: "Working",
      updated: "Updated 18 Jun",
      detail: "A cold-water refill point outside the teaching labs.",
      x: 38,
      y: 39,
    },
  ],
  "5": [
    {
      id: "printer-5",
      name: "Mono printer",
      type: "Printing",
      room: "Quiet study",
      condition: "Working",
      updated: "Updated 17 Jun",
      detail: "A4 printing for the quiet study and office level.",
      x: 64,
      y: 46,
    },
  ],
  "6": [
    {
      id: "lift-6",
      name: "East lift",
      type: "Lift",
      room: "Terrace lobby",
      condition: "Unknown",
      detail: "The lift is recorded here, but its current condition has not been checked.",
      x: 68,
      y: 36,
    },
  ],
};

const rooms: Record<FloorId, Room[]> = {
  G: [
    {
      id: "g01",
      name: "Welcome centre",
      code: "G.01",
      use: "Student support",
      detail: "A shared reception and student support room.",
      x: 15,
      y: 24,
      w: 27,
      h: 23,
    },
    {
      id: "g08",
      name: "Quiet room",
      code: "G.08",
      use: "Quiet room",
      detail: "A low-stimulation room for short, quiet breaks.",
      x: 59,
      y: 52,
      w: 24,
      h: 20,
    },
  ],
  "1": [
    {
      id: "101",
      name: "Study commons",
      code: "OH 101",
      use: "Study commons",
      detail: "A shared study commons shown in the supplied Orion floor view.",
      x: 13,
      y: 25,
      w: 31,
      h: 26,
    },
    {
      id: "109",
      name: "Group room A",
      code: "OH 109",
      use: "Meeting room",
      detail: "A group meeting room shown in the supplied Orion floor view.",
      x: 8,
      y: 52,
      w: 22,
      h: 18,
    },
    {
      id: "111",
      name: "Group room C",
      code: "OH 111",
      use: "Meeting room",
      detail: "A group meeting room shown in the supplied Orion floor view.",
      x: 39,
      y: 63,
      w: 23,
      h: 17,
    },
    {
      id: "114",
      name: "Study booths",
      code: "OH 114",
      use: "Individual study",
      detail: "A row of individual study booths shown in the supplied Orion floor view.",
      x: 61,
      y: 28,
      w: 21,
      h: 19,
    },
    {
      id: "115",
      name: "Seminar room",
      code: "OH 115",
      use: "Teaching",
      detail: "A seminar room shown in the supplied Orion floor view.",
      x: 69,
      y: 57,
      w: 24,
      h: 20,
    },
  ],
  "2": [
    {
      id: "201",
      name: "Project room",
      code: "2.01",
      use: "Group project work",
      detail: "A bookable project room used for small-group work.",
      x: 16,
      y: 27,
      w: 29,
      h: 24,
    },
    {
      id: "207",
      name: "Resource room",
      code: "2.07",
      use: "Restricted resource room",
      detail: "Access is limited to approved programme participants.",
      x: 59,
      y: 52,
      w: 25,
      h: 20,
    },
  ],
  "3": [
    {
      id: "301",
      name: "Seminar room",
      code: "3.01",
      use: "Teaching",
      detail: "A general seminar and discussion room.",
      x: 16,
      y: 26,
      w: 31,
      h: 24,
    },
    {
      id: "306",
      name: "Wellbeing suite",
      code: "3.06",
      use: "Wellbeing support",
      detail: "A private suite used by campus wellbeing services.",
      x: 58,
      y: 52,
      w: 27,
      h: 21,
    },
  ],
  "4": [
    {
      id: "401",
      name: "Teaching lab",
      code: "OH 401",
      use: "Science teaching",
      detail: "A teaching laboratory represented in the supplied floor summary.",
      x: 15,
      y: 25,
      w: 31,
      h: 26,
    },
    {
      id: "408",
      name: "Preparation room",
      code: "OH 408",
      use: "Restricted resource room",
      detail: "A restricted preparation room supporting the teaching laboratories.",
      x: 58,
      y: 53,
      w: 27,
      h: 21,
    },
  ],
  "5": [
    {
      id: "501",
      name: "Quiet study",
      code: "OH 501",
      use: "Quiet study",
      detail: "A quiet study area represented in the supplied floor summary.",
      x: 15,
      y: 25,
      w: 31,
      h: 26,
    },
    {
      id: "508",
      name: "Staff office",
      code: "OH 508",
      use: "Office",
      detail: "An office on the quiet study and offices level.",
      x: 58,
      y: 53,
      w: 27,
      h: 21,
    },
  ],
  "6": [
    {
      id: "601",
      name: "Meeting room",
      code: "OH 601",
      use: "Meeting room",
      detail: "A meeting room on the top level near the terrace.",
      x: 15,
      y: 25,
      w: 31,
      h: 26,
    },
    {
      id: "606",
      name: "Terrace",
      code: "OH 606",
      use: "Outdoor terrace",
      detail: "An outdoor terrace represented in the supplied floor summary.",
      x: 58,
      y: 53,
      w: 27,
      h: 21,
    },
  ],
};

function Icon({ name, size = 20 }: { name: string; size?: number }) {
  const common = {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  };
  const paths: Record<string, React.ReactNode> = {
    search: (
      <>
        <circle cx="11" cy="11" r="7" />
        <path d="m20 20-3.4-3.4" />
      </>
    ),
    close: (
      <>
        <path d="M6 6l12 12M18 6 6 18" />
      </>
    ),
    back: (
      <>
        <path d="m15 18-6-6 6-6" />
      </>
    ),
    layers: (
      <>
        <path d="m12 2 9 5-9 5-9-5 9-5Z" />
        <path d="m3 12 9 5 9-5M3 17l9 5 9-5" />
      </>
    ),
    locate: (
      <>
        <circle cx="12" cy="12" r="3" />
        <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
      </>
    ),
    plus: (
      <>
        <path d="M12 5v14M5 12h14" />
      </>
    ),
    plusCircle: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v8M8 12h8" />
      </>
    ),
    lock: (
      <>
        <rect x="5" y="10" width="14" height="11" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      </>
    ),
    bell: (
      <>
        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
        <path d="M10 21h4" />
      </>
    ),
    bookmark: <path d="M6 3h12v18l-6-4-6 4V3Z" />,
    download: (
      <>
        <path d="M12 3v12M7 10l5 5 5-5" />
        <path d="M5 21h14" />
      </>
    ),
    star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9L12 3Z" />,
    minus: <path d="M5 12h14" />,
    cube: (
      <>
        <path d="m12 2 8 4.5v10L12 22l-8-5.5v-10L12 2Z" />
        <path d="m4 6.5 8 5 8-5M12 11.5V22" />
      </>
    ),
    chevron: <path d="m9 18 6-6-6-6" />,
    info: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 11v5M12 8h.01" />
      </>
    ),
    sidebar: (
      <>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M9 4v16M13 8h5M13 12h5M13 16h3" />
      </>
    ),
    menu: (
      <>
        <path d="M4 6h16M4 12h16M4 18h16" />
      </>
    ),
    question: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M9.8 9a2.4 2.4 0 1 1 3.7 2c-1 .6-1.5 1.1-1.5 2M12 17h.01" />
      </>
    ),
    camera: (
      <>
        <path d="M4 8h4l1.5-2h5L16 8h4v11H4V8Z" />
        <circle cx="12" cy="13" r="3" />
      </>
    ),
    map: (
      <>
        <path d="m3 6 5-3 8 3 5-3v15l-5 3-8-3-5 3V6Z" />
        <path d="M8 3v15M16 6v15" />
      </>
    ),
    person: (
      <>
        <circle cx="12" cy="8" r="3.5" />
        <path d="M5.5 20c.7-4 3-6 6.5-6s5.8 2 6.5 6" />
      </>
    ),
    sparkle: (
      <>
        <path d="m12 2 1.5 4.5L18 8l-4.5 1.5L12 14l-1.5-4.5L6 8l4.5-1.5L12 2Z" />
        <path d="m19 14 .8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8L19 14Z" />
      </>
    ),
    water: <path d="M12 3s-5 5.5-5 10a5 5 0 0 0 10 0c0-4.5-5-10-5-10Z" />,
    microwave: (
      <>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <path d="M6 9h9v6H6zM18 9h.01M18 13h.01" />
      </>
    ),
    study: (
      <>
        <path d="M4 6h16v10H4zM8 16v3M16 16v3" />
        <path d="M7 10h10" />
      </>
    ),
    toilet: (
      <>
        <circle cx="8" cy="5" r="2" />
        <circle cx="16" cy="5" r="2" />
        <path d="M8 9v11M5 12h6M16 9v11M13 12h6" />
      </>
    ),
    printer: (
      <>
        <path d="M7 8V3h10v5M7 17v4h10v-4" />
        <rect x="3" y="8" width="18" height="10" rx="2" />
        <path d="M7 13h10" />
      </>
    ),
    building: (
      <>
        <path d="M4 21V5l8-3 8 3v16M8 9h1M15 9h1M8 13h1M15 13h1M10 21v-4h4v4" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    alert: (
      <>
        <path d="M12 8v5M12 17h.01" />
        <path d="M10 3h4l8 16H2L10 3Z" />
      </>
    ),
    unknown: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M9.8 9a2.4 2.4 0 1 1 3.2 2.3c-.8.3-1 1-1 1.7M12 17h.01" />
      </>
    ),
  };
  return <svg {...common}>{paths[name]}</svg>;
}

function Logo() {
  return (
    <div className="logo" aria-label="Orion">
      <img src="/kiwi.png" alt="" />
      <span>Orion</span>
    </div>
  );
}

function CampusMap({
  selected,
  category,
  savedFacilities,
  cameraFocused,
  onSelect,
  onSavedSelect,
}: {
  selected: BuildingId | null;
  category: CategoryId | null;
  savedFacilities: Facility[];
  cameraFocused: boolean;
  onSelect: (id: BuildingId) => void;
  onSavedSelect: (facility: Facility) => void;
}) {
  const focusedBuilding = buildings.find((item) => item.id === selected);
  const categoryCount = (buildingId: BuildingId, categoryId: CategoryId) =>
    buildingCategoryCounts[buildingId][categoryId] +
    savedFacilities.filter(
      (facility) => facility.buildingId === buildingId && facility.category === categoryId,
    ).length;
  return (
    <div
      className={`campus-map ${cameraFocused ? "camera-focused" : ""}`}
      style={
        {
          "--focus-x": `${focusedBuilding?.x ?? 50}%`,
          "--focus-y": `${focusedBuilding?.y ?? 50}%`,
        } as React.CSSProperties
      }
      aria-label="Illustrated Orion campus map"
    >
      <div className="map-content-box">
        <svg
          className="map-art"
          viewBox="0 0 390 844"
          preserveAspectRatio="xMidYMid slice"
          role="img"
          aria-label="Campus buildings and paths"
        >
          <rect width="390" height="844" fill="#EEEAE1" />
          <rect x="20" y="324" width="118" height="156" rx="18" fill="#CDE8B5" />
          <ellipse cx="78" cy="414" rx="34" ry="18" fill="#ABD3DF" />
          {[
            ["44", "354"],
            ["112", "360"],
            ["48", "444"],
          ].map(([cx, cy]) => (
            <circle
              key={`${cx}-${cy}`}
              cx={cx}
              cy={cy}
              r="10"
              fill="#A8D08B"
              stroke="#79A361"
              strokeWidth="2"
            />
          ))}
          <text
            x="38"
            y="388"
            fill="#3A2A2A"
            fontFamily="Nunito"
            fontSize="11"
            fontWeight="700"
            fontStyle="italic"
          >
            Willow Quad
          </text>
          <path
            d="M0 304L390 250M0 622L390 582M138 0L184 844"
            stroke="#FEFDF8"
            strokeWidth="20"
            strokeLinecap="round"
          />
          <path d="M0 304L390 250" stroke="#FEE3B6" strokeWidth="13" strokeLinecap="round" />
          <path d="M0 622L390 582" stroke="#FEE3B6" strokeWidth="11" strokeLinecap="round" />
          <path d="M138 0L184 844" stroke="#FEE3B6" strokeWidth="13" strokeLinecap="round" />
          <text
            x="155"
            y="458"
            fill="#6B5B5B"
            fontFamily="Nunito"
            fontSize="10"
            fontWeight="700"
            transform="rotate(87 155 458)"
          >
            Symonds Walk
          </text>
          <text
            x="32"
            y="295"
            fill="#6B5B5B"
            fontFamily="Nunito"
            fontSize="10"
            fontWeight="700"
            transform="rotate(-8 32 295)"
          >
            Kauri Lane
          </text>
          {buildings.map((building) => {
            const isSelected = selected === building.id;
            const buildingCount = category ? categoryCount(building.id, category) : null;
            const widths: Record<BuildingId, number> = {
              orion: 144,
              wren: 110,
              kestrel: 136,
              fantail: 102,
            };
            const heights: Record<BuildingId, number> = {
              orion: 114,
              wren: 72,
              kestrel: 108,
              fantail: 88,
            };
            const width = widths[building.id];
            const height = heights[building.id];
            const x = (building.x / 100) * 390 - width / 2;
            const y = (building.y / 100) * 844 - height / 2;
            return (
              <g
                key={building.id}
                className={`building-shape ${isSelected ? "is-selected" : ""} ${
                  (cameraFocused && selected && !isSelected) || (category && buildingCount === 0)
                    ? "is-dimmed"
                    : ""
                }`}
                role="button"
                tabIndex={0}
                aria-label={`Select ${building.name}`}
                onClick={() => onSelect(building.id)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onSelect(building.id)}
              >
                <rect
                  x={x}
                  y={y}
                  width={width}
                  height={height}
                  rx="8"
                  fill={isSelected ? "#F2E8FF" : "#EBE4F6"}
                  stroke={isSelected ? "#351942" : "#D7CEE9"}
                  strokeWidth={isSelected ? "3" : "2"}
                  strokeDasharray={isSelected ? "7 5" : undefined}
                />
                <rect x={x} y={y + height - 6} width={width} height="9" rx="2" fill="#D7CEE9" />
              </g>
            );
          })}
        </svg>
        {buildings.map((building) => (
          <button
            key={building.id}
            className={`map-label ${selected === building.id ? "is-selected" : ""} ${
              (cameraFocused && selected && selected !== building.id) ||
              (category && categoryCount(building.id, category) === 0)
                ? "is-dimmed"
                : ""
            }`}
            style={{
              left: `${building.x}%`,
              top: `${building.y}%`,
            }}
            onClick={() => onSelect(building.id)}
          >
            <strong>{building.name}</strong>
            <small>{building.floors.length} levels</small>
            {category && (
              <span className="map-count">
                {categoryCount(building.id, category)}{" "}
                {categoryOptions.find((item) => item.id === category)?.countLabel}
              </span>
            )}
          </button>
        ))}
        {savedFacilities.map((facility) => {
          const savedBuilding = buildings.find((item) => item.id === facility.buildingId);
          if (!savedBuilding) return null;
          return (
            <button
              key={facility.id}
              className="campus-saved-pin"
              style={{
                left: `${savedBuilding.x + (facility.x - 50) * 0.08}%`,
                top: `${savedBuilding.y + (facility.y - 50) * 0.04}%`,
              }}
              onClick={() => onSavedSelect(facility)}
              aria-label={`View ${facility.name}`}
            >
              <span>{facility.name}</span>
              <i>
                <Icon
                  name={
                    categoryOptions.find((item) => item.id === facility.category)?.icon ?? "plus"
                  }
                  size={16}
                />
              </i>
            </button>
          );
        })}
      </div>
      <div className="map-caption">
        <Icon name="map" size={16} /> Orion Campus
      </div>
    </div>
  );
}

function Search({ onSelect, onMe }: { onSelect: (id: BuildingId) => void; onMe: () => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const results = buildings.filter((b) => b.name.toLowerCase().includes(query.toLowerCase()));
  return (
    <div className={`search-wrap ${open ? "is-open" : ""}`}>
      <div className="search-field">
        <img className="search-kiwi" src="/kiwi.png" alt="" />
        <input
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="Search the campus"
          aria-label="Search the campus"
        />
        {query || open ? (
          <button
            className="search-clear"
            aria-label="Close search"
            onClick={() => {
              setQuery("");
              setOpen(false);
            }}
          >
            <Icon name="close" size={18} />
          </button>
        ) : (
          <button className="search-avatar" onClick={onMe} aria-label="Open Me">
            <Icon name="person" size={18} />
          </button>
        )}
      </div>
      {open && (
        <div className="search-results">
          <div className="result-label">{query ? "Matching buildings" : "Campus buildings"}</div>
          {results.map((building) => (
            <button
              key={building.id}
              onClick={() => {
                onSelect(building.id);
                setOpen(false);
                setQuery("");
              }}
            >
              <span className="result-icon">
                <Icon name="building" size={18} />
              </span>
              <span>
                <strong>{building.name}</strong>
                <small>
                  {building.code} · {building.floors.length} floors
                </small>
              </span>
              <Icon name="chevron" size={18} />
            </button>
          ))}
          {!results.length && <p className="empty-result">No campus building matches that name.</p>}
        </div>
      )}
    </div>
  );
}

function CampusActions({
  selected,
  onSelect,
  onAsk,
}: {
  selected: CategoryId | null;
  onSelect: (category: CategoryId | null) => void;
  onAsk: () => void;
}) {
  return (
    <div className="campus-actions no-scrollbar" aria-label="Map actions and facility categories">
      <button className="ask-map-button" onClick={onAsk}>
        <Icon name="sparkle" size={17} />
        Ask Map
      </button>
      {categoryOptions.map((category) => (
        <button
          key={category.id}
          data-category={category.id}
          className={selected === category.id ? "active" : ""}
          style={{ "--filter-color": category.color } as React.CSSProperties}
          onClick={() => onSelect(selected === category.id ? null : category.id)}
          aria-pressed={selected === category.id}
        >
          <Icon name={category.icon} size={16} />
          {category.label}
        </button>
      ))}
    </div>
  );
}

function DesktopExploreContent({
  category,
  savedFacilities,
  onSelect,
  onClearCategory,
  onOpenPlace,
}: {
  category: CategoryId | null;
  savedFacilities: Facility[];
  onSelect: (id: BuildingId) => void;
  onClearCategory: () => void;
  onOpenPlace: (target: RecentPlaceTarget) => void;
}) {
  const categoryOption = categoryOptions.find((item) => item.id === category);
  const savedResults = category
    ? savedFacilities
        .filter((facility) => facility.category === category)
        .map((facility) => {
          const resultBuilding = buildings.find((item) => item.id === facility.buildingId)!;
          return {
            id: facility.id,
            name: facility.name,
            building: resultBuilding.name,
            buildingId: facility.buildingId!,
            floor: facility.floor!,
            facilityId: facility.id,
            state: facility.condition,
            age: "Added just now",
          };
        })
    : [];
  const results = category
    ? [
        ...savedResults,
        {
          id: `${category}-orion`,
          name:
            category === "water"
              ? "Bottle refill"
              : category === "microwave"
                ? "Kitchen microwave"
                : category === "study"
                  ? "Study commons"
                  : category === "toilet"
                    ? "Accessible toilet"
                    : "Colour printer",
          building: "Orion Hall",
          buildingId: "orion" as BuildingId,
          floor: "1" as FloorId,
          facilityId:
            category === "water"
              ? "water-1"
              : category === "microwave"
                ? "microwave-1"
                : category === "printer"
                  ? "printer-1"
                  : undefined,
          state:
            category === "study" ? "Few seats" : category === "microwave" ? "Unknown" : "Working",
          age:
            category === "study"
              ? "Busy now · 10 minutes ago"
              : category === "microwave"
                ? "Not checked yet"
                : "Confirmed by 2 students",
        },
        {
          id: `${category}-wren`,
          name:
            category === "study"
              ? "Quiet rooms"
              : category === "printer"
                ? "Library printer"
                : category === "toilet"
                  ? "Ground floor toilets"
                  : category === "microwave"
                    ? "Student kitchen microwave"
                    : "Bottle refill",
          building: "Wren Library",
          buildingId: "wren" as BuildingId,
          floor: "G" as FloorId,
          state:
            category === "study" ? "Many seats" : category === "water" ? "Uncertain" : "Working",
          age:
            category === "study"
              ? "Busy now · 10 minutes ago"
              : category === "water"
                ? "3 minutes ago, someone marked it as not working"
                : "Confirmed by 2 students",
        },
        {
          id: `${category}-kestrel`,
          name:
            category === "study"
              ? "Science study hub"
              : category === "water"
                ? "Water refill"
                : category === "microwave"
                  ? "Level 2 microwave"
                  : category === "toilet"
                    ? "Accessible toilet"
                    : "Lab printer",
          building: "Kestrel Science Hall",
          buildingId: "kestrel" as BuildingId,
          floor: "2" as FloorId,
          state: category === "study" ? "Full" : category === "toilet" ? "Not working" : "Unknown",
          age:
            category === "study"
              ? "Busy now · 10 minutes ago"
              : category === "toilet"
                ? "3 minutes ago, someone marked it as not working"
                : "Not checked yet",
        },
      ]
    : [];

  return (
    <div className="desktop-explore-content">
      {!category ? (
        <>
          <p className="desktop-explore-guidance">
            Pick a category on the map to filter it, or choose a building.
          </p>
          <div className="desktop-building-list" aria-label="Campus buildings">
            {buildings.map((building) => (
              <button key={building.id} onClick={() => onSelect(building.id)}>
                <span className="result-icon">
                  <Icon name="building" size={18} />
                </span>
                <span>
                  <strong>{building.name}</strong>
                  <small>
                    {building.code} · {building.floors.length} floors
                  </small>
                  <em>
                    {building.working} working · {building.notWorking} not working
                  </em>
                </span>
                <Icon name="chevron" size={18} />
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <div className="desktop-results-heading">
            <span style={{ "--filter-color": categoryOption?.color } as React.CSSProperties}>
              <i />
              {categoryOption?.label}
            </span>
            <strong>{results.length} results</strong>
          </div>
          <div className="desktop-facility-results">
            {results.map((result) => (
              <button
                key={result.id}
                onClick={() =>
                  result.facilityId
                    ? onOpenPlace({
                        buildingId: result.buildingId,
                        floor: result.floor,
                        selection: { type: "facility", id: result.facilityId },
                      })
                    : onSelect(result.buildingId)
                }
              >
                <span className="result-icon" style={{ background: categoryOption?.color }}>
                  <Icon name={categoryOption?.icon ?? "building"} size={19} />
                </span>
                <span className="desktop-result-copy">
                  <strong>{result.name}</strong>
                  <small>
                    {result.building} · {result.floor === "G" ? "Ground" : `Floor ${result.floor}`}
                  </small>
                  <em>{result.age}</em>
                </span>
                <span
                  className={`desktop-state-chip state-${result.state
                    .toLowerCase()
                    .replaceAll(" ", "-")}`}
                >
                  {result.state}
                </span>
              </button>
            ))}
          </div>
          <button className="desktop-clear-filter" onClick={onClearCategory}>
            Clear filter
          </button>
        </>
      )}
    </div>
  );
}

function AskMapSheet({ onClose }: { onClose: () => void }) {
  return (
    <section className="ask-map-sheet" aria-label="Ask Map">
      <div>
        <span className="placeholder-icon">
          <Icon name="sparkle" size={20} />
        </span>
        <div>
          <h2>Ask Map</h2>
          <p>Ask anything about campus facilities — coming soon.</p>
        </div>
      </div>
      <button className="icon-button" onClick={onClose} aria-label="Close Ask Map">
        <Icon name="close" />
      </button>
    </section>
  );
}

function ContributeSheet({
  snap,
  cards,
  points,
  thankedId,
  onSnap,
  onClose,
  onOpenMe,
  onAddFacility,
  onAnswer,
  onSkip,
  onMore,
  desktopFilterRequest,
}: {
  snap: "peek" | "half" | "full";
  cards: ContributionCard[];
  points: number;
  thankedId: string | null;
  onSnap: (snap: "peek" | "half" | "full") => void;
  onClose: () => void;
  onOpenMe: () => void;
  onAddFacility: () => void;
  onAnswer: (card: ContributionCard, condition?: Condition) => void;
  onSkip: (id: string) => void;
  onMore: () => void;
  desktopFilterRequest?: "all" | "rating";
}) {
  const dragStart = useRef<number | null>(null);
  const [dragY, setDragY] = useState(0);
  const feedRef = useRef<HTMLDivElement>(null);
  const [desktopFilter, setDesktopFilter] = useState<"all" | "missing" | "rating">("all");
  const remaining = Math.max(0, 15 - points);
  const progress = Math.min(100, 35 + points * 4);
  const desktopCards = cards.filter(
    (card) =>
      card.desktopOnly &&
      (desktopFilter === "all" ||
        (desktopFilter === "missing" && card.type === "missing") ||
        (desktopFilter === "rating" && card.type === "rating")),
  );

  useEffect(() => {
    if (desktopFilterRequest) setDesktopFilter(desktopFilterRequest);
  }, [desktopFilterRequest]);

  const finishDrag = (clientY: number) => {
    if (dragStart.current === null) return;
    const delta = clientY - dragStart.current;
    dragStart.current = null;
    setDragY(0);
    if (delta < -55) {
      onSnap(snap === "peek" ? "half" : "full");
    } else if (delta > 55) {
      if (snap === "full") onSnap("half");
      else if (snap === "half") onSnap("peek");
      else onClose();
    }
  };

  const scrollToCard = (type: ContributionCard["type"]) => {
    onSnap("full");
    requestAnimationFrame(() => {
      feedRef.current
        ?.querySelector<HTMLElement>(`[data-card-type="${type}"]`)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const quickActions = [
    { label: "Update status", icon: "check", action: () => scrollToCard("status") },
    { label: "Add facility", icon: "plusCircle", action: onAddFacility, locked: true },
    { label: "Rate a space", icon: "sparkle", action: () => scrollToCard("rating") },
    { label: "Add photo", icon: "building", action: onMore },
    { label: "Report issue", icon: "alert", action: onMore },
  ];

  return (
    <>
      <button className="contribute-scrim" onClick={onClose} aria-label="Close Contribute" />
      <section
        className={`contribute-sheet snap-${snap}`}
        style={{ transform: `translateY(${Math.max(0, dragY)}px)` }}
        aria-label="Contribute"
      >
        <div
          className="contribute-drag-zone"
          onPointerDown={(event) => {
            dragStart.current = event.clientY;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (dragStart.current !== null) setDragY(event.clientY - dragStart.current);
          }}
          onPointerUp={(event) => finishDrag(event.clientY)}
          onPointerCancel={() => {
            dragStart.current = null;
            setDragY(0);
          }}
        >
          <span className="contribute-handle" />
          <div className="contribute-title-row">
            <h1>Contribute</h1>
            <button className="icon-button subtle" onClick={onClose} aria-label="Close Contribute">
              <Icon name="close" />
            </button>
          </div>
        </div>

        <div className="contribute-scroll" ref={feedRef}>
          <p className="desktop-contribute-intro">
            Quick updates — no sign-in needed. They fade with time.
          </p>
          <button className="profile-card" onClick={onOpenMe}>
            <img src="/kiwi.png" alt="" />
            <span>
              <strong>Campus Explorer</strong>
              <small>Helper Level 1</small>
            </span>
            <Icon name="chevron" />
          </button>
          <div className="progress-copy">
            <span>{remaining ? `${remaining} points to Level 2` : "Level 2 reached"}</span>
            <strong>{35 + points}%</strong>
          </div>
          <div className="progress-track">
            <span style={{ width: `${progress}%` }} />
          </div>

          <div
            className="desktop-contribute-filters"
            role="tablist"
            aria-label="Suggestion filters"
          >
            {[
              ["all", "All"],
              ["missing", "Missing info"],
              ["rating", "Ratings"],
            ].map(([value, label]) => (
              <button
                key={value}
                role="tab"
                aria-selected={desktopFilter === value}
                className={desktopFilter === value ? "active" : ""}
                onClick={() => setDesktopFilter(value as typeof desktopFilter)}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="quick-actions no-scrollbar" aria-label="Contribution quick actions">
            {quickActions.map((action) => (
              <button key={action.label} onClick={action.action}>
                <span className="quick-icon">
                  <Icon name={action.icon} size={22} />
                  {action.locked && (
                    <i>
                      <Icon name="lock" size={10} />
                    </i>
                  )}
                </span>
                <small>{action.label}</small>
              </button>
            ))}
          </div>

          <p className="suggestion-caption">Based on buildings near you and missing info</p>
          <div className="suggestion-feed">
            {cards.map((card) => {
              const option = categoryOptions.find((item) => item.id === card.category)!;
              const isThanked = thankedId === card.id;
              const isGuestStatus = card.id === "water-check";
              const filterHidden =
                (card.desktopOnly &&
                  desktopFilter !== "all" &&
                  !(
                    (desktopFilter === "missing" && card.type === "missing") ||
                    (desktopFilter === "rating" && card.type === "rating")
                  )) ||
                (isGuestStatus && desktopFilter === "rating");
              return (
                <article
                  className={`suggestion-card ${
                    card.desktopOnly ? "desktop-only-card" : "desktop-legacy-card"
                  } ${isGuestStatus ? "desktop-guest-status-card" : ""} ${
                    filterHidden ? "desktop-filter-hidden" : ""
                  } ${isThanked ? "is-thanked" : ""}`}
                  key={card.id}
                  data-card-type={card.type}
                >
                  {isThanked ? (
                    <div className="thank-you-state">
                      <img className="echo-kiwi" src="/kiwi.png" alt="" />
                      <div>
                        <strong>Update saved</strong>
                        <p>Your updates have helped 3 people.</p>
                        <small>{card.location}</small>
                        <em>Floor completeness · 65%</em>
                      </div>
                    </div>
                  ) : (
                    <>
                      {card.kind && <span className="desktop-card-kind">{card.kind}</span>}
                      <div className="place-row">
                        <span className="place-tile" style={{ background: option.color }}>
                          <Icon name={option.icon} size={21} />
                        </span>
                        <span className="place-copy">
                          <strong>{card.place}</strong>
                          <small>{card.location}</small>
                          <em>{card.context}</em>
                        </span>
                        <button onClick={onMore} aria-label={`More options for ${card.place}`}>
                          ···
                        </button>
                      </div>
                      <div
                        className="task-card"
                        style={{ "--task-tint": option.color } as React.CSSProperties}
                      >
                        {card.type === "missing" ? (
                          <>
                            <h2>{card.question}</h2>
                            <div className="status-options">
                              {card.answers?.map((answer) => (
                                <button
                                  key={answer}
                                  onClick={() =>
                                    onAnswer(
                                      card,
                                      answer === "Working"
                                        ? "Working"
                                        : answer === "Not working"
                                          ? "Not working"
                                          : answer === "Not sure"
                                            ? "Unknown"
                                            : undefined,
                                    )
                                  }
                                >
                                  {answer}
                                </button>
                              ))}
                            </div>
                          </>
                        ) : card.type === "status" ? (
                          <>
                            <div className="mobile-status-task">
                              <h2>Is it working right now?</h2>
                              <div className="status-options">
                                <button onClick={() => onAnswer(card, "Working")}>Working</button>
                                <button onClick={() => onAnswer(card, "Not working")}>
                                  Not working
                                </button>
                                <button onClick={() => onAnswer(card, "Unknown")}>Not sure</button>
                              </div>
                            </div>
                            <div className="desktop-status-task">
                              <p>
                                <strong>Uncertain:</strong> 3 minutes ago, someone marked it as not
                                working.
                              </p>
                              <div className="desktop-uncertain-actions">
                                <button
                                  className="still-same"
                                  onClick={() => onAnswer(card, "Not working")}
                                >
                                  Still the same
                                </button>
                                <button
                                  className="working-now"
                                  onClick={() => onAnswer(card, "Working")}
                                >
                                  It's working
                                </button>
                                <button className="say-thanks" onClick={onMore}>
                                  Say thanks
                                </button>
                              </div>
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="rating-heading">
                              <h2>{card.question ?? "Rate this place"}</h2>
                              <button onClick={() => onSkip(card.id)}>Skip</button>
                            </div>
                            <div className="stars" aria-label={`Rate ${card.place}`}>
                              {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                  key={star}
                                  onClick={() => onAnswer(card)}
                                  aria-label={`${star} star${star === 1 ? "" : "s"}`}
                                >
                                  ★
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                      </div>
                    </>
                  )}
                </article>
              );
            })}
            {!cards.length && (
              <div className="all-done">
                <img src="/kiwi.png" alt="" />
                <h2>You're all caught up</h2>
                <p>Thanks for helping keep Orion useful.</p>
              </div>
            )}
            {!desktopCards.length && (
              <div className="all-done desktop-all-done">
                <img src="/kiwi.png" alt="" />
                <h2>You're all caught up</h2>
                <p>Thanks for helping keep Orion useful.</p>
              </div>
            )}
          </div>
          <button className="desktop-wrong-button" onClick={onMore}>
            This looks wrong
          </button>
        </div>
      </section>
    </>
  );
}

type RecentPlaceTarget = {
  buildingId: BuildingId;
  floor?: FloorId;
  selection?: { type: "facility" | "room"; id: string };
};

type DesktopMeFilter = "all" | "update" | "rating" | "photo";

type DesktopMeContribution = {
  id: string;
  type: Exclude<DesktopMeFilter, "all">;
  kind: string;
  name: string;
  summary: string;
  category: CategoryId;
  details: Array<[string, React.ReactNode]>;
  timeline?: Array<{ label: string; time: string; state: Condition }>;
  taps?: string;
  score?: number;
  photoStatus?: "Waiting for team check" | "Accepted";
};

function DesktopMePanel({
  kiwiMessages,
  onOpenPlace,
  focusedUpdate,
  updatesRequest = 0,
}: {
  kiwiMessages: boolean;
  onOpenPlace: (target: RecentPlaceTarget) => void;
  focusedUpdate?: FollowUpNotification | null;
  updatesRequest?: number;
}) {
  const [filter, setFilter] = useState<DesktopMeFilter>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [scores, setScores] = useState<Record<string, number>>({
    "wren-rating": 4,
    "commons-rating": 5,
  });
  const [updatedScores, setUpdatedScores] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!updatesRequest) return;
    setFilter("update");
  }, [updatesRequest]);

  const recentlyViewed = [
    {
      id: "commons",
      name: "Study commons",
      color: "#D7ECFF",
      target: {
        buildingId: "orion",
        floor: "1",
        selection: { type: "room", id: "101" },
      } as RecentPlaceTarget,
    },
    {
      id: "microwave",
      name: "Kitchen microwave",
      color: "#FFE1C7",
      target: {
        buildingId: "orion",
        floor: "1",
        selection: { type: "facility", id: "microwave-1" },
      } as RecentPlaceTarget,
    },
    {
      id: "orion",
      name: "Orion Hall",
      color: "#EBE4F6",
      target: { buildingId: "orion" } as RecentPlaceTarget,
    },
    {
      id: "water",
      name: "Bottle refill",
      color: "#D2F3E0",
      target: {
        buildingId: "orion",
        floor: "2",
        selection: { type: "facility", id: "water-2" },
      } as RecentPlaceTarget,
    },
  ];

  const contributions: DesktopMeContribution[] = [
    {
      id: "microwave-update",
      type: "update",
      kind: "Update",
      name: "Kitchen microwave",
      summary: "Not working · 2 Dec, 3:40 pm",
      category: "microwave",
      details: [
        ["Facility", "Kitchen microwave · Orion Hall · Floor 1"],
        ["You said", "Not working"],
        ["When", "2 Dec, 3:40 pm"],
        ["Now", <span className="desktop-state-chip state-not-working">Not working</span>],
      ],
      timeline: [
        {
          label: "You marked it not working → card shows Uncertain",
          time: "2 Dec, 3:40 pm",
          state: "Uncertain",
        },
        {
          label: "Someone tapped Still the same → Not working",
          time: "2 Dec, 4:12 pm",
          state: "Not working",
        },
        { label: "Someone said thanks", time: "2 Dec, 5:01 pm", state: "Working" },
      ],
      taps: "1 agreed · 1 said thanks",
    },
    {
      id: "water-update",
      type: "update",
      kind: "Update",
      name: "Bottle refill",
      summary: "Working · 30 Nov",
      category: "water",
      details: [
        ["Facility", "Bottle refill · Orion Hall · Floor 2"],
        ["You said", "Working"],
        ["When", "30 Nov, 11:20 am"],
        ["Now", <span className="desktop-state-chip state-working">Working</span>],
      ],
      timeline: [
        {
          label: "You marked it working → Uncertain",
          time: "30 Nov, 11:20 am",
          state: "Uncertain",
        },
        {
          label: "Someone confirmed working → Working",
          time: "30 Nov, 12:04 pm",
          state: "Working",
        },
        {
          label: "Still the same — 3-day timer restarted",
          time: "2 Dec, 9:10 am",
          state: "Working",
        },
      ],
      taps: "2 agreed",
    },
    {
      id: "printer-update",
      type: "update",
      kind: "Update",
      name: "Mono printer",
      summary: "Uncertain · 29 Nov",
      category: "printer",
      details: [
        ["Facility", "Mono printer · Orion Hall · Floor 2"],
        ["You said", "Working"],
        ["When", "29 Nov, 2:15 pm"],
        ["Now", <span className="desktop-state-chip state-uncertain">Uncertain</span>],
      ],
      timeline: [
        { label: "You marked it working", time: "29 Nov, 2:15 pm", state: "Working" },
        {
          label: "Someone marked it not working → Uncertain",
          time: "29 Nov, 4:02 pm",
          state: "Not working",
        },
      ],
      taps: "Others disagreed — no news from Kiwi",
    },
    {
      id: "wren-rating",
      type: "rating",
      kind: "Rating · building",
      name: "Wren Library",
      summary: `${scores["wren-rating"]} of 5 stars · 28 Nov`,
      category: "study",
      score: scores["wren-rating"],
      details: [
        ["Rated", "Wren Library · 3 floors"],
        ["When", "28 Nov"],
      ],
    },
    {
      id: "commons-rating",
      type: "rating",
      kind: "Rating · place",
      name: "Study commons",
      summary: `${scores["commons-rating"]} of 5 stars · 25 Nov`,
      category: "study",
      score: scores["commons-rating"],
      details: [
        ["Rated", "Study commons · Orion Hall · Floor 1"],
        ["When", "25 Nov"],
      ],
    },
    {
      id: "water-photo",
      type: "photo",
      kind: "Photo",
      name: "Bottle refill",
      summary: "Waiting for team check · 30 Nov",
      category: "water",
      photoStatus: "Waiting for team check",
      details: [
        ["Facility", "Bottle refill · Orion Hall · Floor 2"],
        ["Added", "30 Nov"],
      ],
    },
    {
      id: "booths-photo",
      type: "photo",
      kind: "Photo",
      name: "Study booths",
      summary: "Accepted · 27 Nov",
      category: "study",
      photoStatus: "Accepted",
      details: [
        ["Facility", "Study booths · Orion Hall · Floor 1 · OH 114"],
        ["Added", "27 Nov"],
      ],
    },
  ];

  const setSelectedFilter = (next: DesktopMeFilter) => {
    setFilter((current) => (current === next && next !== "all" ? "all" : next));
    setExpandedId(null);
  };
  const visibleContributions = contributions.filter(
    (contribution) => filter === "all" || contribution.type === filter,
  );

  return (
    <div className="desktop-me-panel no-scrollbar">
      {kiwiMessages && (
        <article className="desktop-kiwi-message">
          <img src="/kiwi.png" alt="" />
          <p>Your updates have helped 3 people.</p>
        </article>
      )}

      {focusedUpdate && updatesRequest > 0 && (
        <article className="focused-update-card desktop-focused-update">
          <span className="place-tile">
            <Icon name={focusedUpdate.kind === "confirmed" ? "check" : "alert"} />
          </span>
          <span>
            <strong>{focusedUpdate.facilityName}</strong>
            <small>{focusedUpdate.location}</small>
            <em>
              {focusedUpdate.kind === "confirmed"
                ? "Someone confirmed your update"
                : "Someone corrected your update"}
            </em>
          </span>
        </article>
      )}

      <div className="desktop-me-counts" aria-label="Contribution counts">
        {[
          ["update", "3", "Updates"],
          ["rating", "5", "Ratings"],
          ["photo", "2", "Photos"],
        ].map(([value, count, label]) => (
          <button
            key={value}
            aria-pressed={filter === value}
            className={filter === value ? "active" : ""}
            onClick={() => setSelectedFilter(value as DesktopMeFilter)}
          >
            <strong>{count}</strong>
            <span>{label}</span>
          </button>
        ))}
      </div>

      <section className="desktop-recently-viewed">
        <div className="desktop-me-section-heading">
          <div>
            <h2>Recently viewed</h2>
            <p>Only on this device</p>
          </div>
        </div>
        <div className="desktop-recent-row no-scrollbar">
          {recentlyViewed.map((place) => (
            <button key={place.id} onClick={() => onOpenPlace(place.target)}>
              <span style={{ background: place.color }}>
                <Icon name="building" size={20} />
              </span>
              <strong>{place.name}</strong>
              <small>Orion F1 · 5 min ago</small>
            </button>
          ))}
        </div>
      </section>

      <section className="desktop-me-contributions">
        <div className="desktop-me-section-heading">
          <h2>Your contributions</h2>
          <button className="desktop-sort-pill">Newest ▾</button>
        </div>
        <div className="desktop-me-filters" role="tablist" aria-label="Contribution type">
          {[
            ["all", "All"],
            ["update", "Updates"],
            ["rating", "Ratings"],
            ["photo", "Photos"],
          ].map(([value, label]) => (
            <button
              key={value}
              role="tab"
              aria-selected={filter === value}
              className={filter === value ? "active" : ""}
              onClick={() => setSelectedFilter(value as DesktopMeFilter)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="desktop-me-card-list">
          {visibleContributions.map((contribution) => {
            const open = expandedId === contribution.id;
            const option = categoryOptions.find((item) => item.id === contribution.category)!;
            const icon =
              contribution.type === "update"
                ? "check"
                : contribution.type === "rating"
                  ? "star"
                  : "camera";
            return (
              <article key={contribution.id} className={`desktop-me-card ${open ? "is-open" : ""}`}>
                <button
                  className="desktop-me-card-header"
                  aria-expanded={open}
                  onClick={() => setExpandedId(open ? null : contribution.id)}
                >
                  <span className="desktop-me-card-icon" style={{ background: option.color }}>
                    <Icon name={icon} size={20} />
                  </span>
                  <span className="desktop-me-card-title">
                    <small>{contribution.kind}</small>
                    <strong>{contribution.name}</strong>
                    <em>{contribution.summary}</em>
                  </span>
                  <Icon name="chevron" size={18} />
                </button>
                {open && (
                  <div className="desktop-me-card-details">
                    {contribution.type === "photo" && (
                      <div
                        className="desktop-photo-placeholder"
                        style={{ "--photo-color": option.color } as React.CSSProperties}
                        role="img"
                        aria-label={`Your photo of ${contribution.name}`}
                      >
                        [ Your photo ]
                      </div>
                    )}
                    <dl>
                      {contribution.details.map(([label, value]) => (
                        <div key={label}>
                          <dt>{label}</dt>
                          <dd>{value}</dd>
                        </div>
                      ))}
                      {contribution.photoStatus && (
                        <div>
                          <dt>Status</dt>
                          <dd>
                            <span
                              className={`desktop-state-chip ${
                                contribution.photoStatus === "Accepted"
                                  ? "state-working"
                                  : "state-unknown"
                              }`}
                            >
                              {contribution.photoStatus}
                            </span>
                          </dd>
                        </div>
                      )}
                    </dl>
                    {contribution.type === "update" && (
                      <>
                        <h3>What happened after</h3>
                        <ol className="desktop-update-timeline">
                          {contribution.timeline?.map((step) => (
                            <li key={`${step.label}-${step.time}`} data-state={step.state}>
                              <strong>{step.label}</strong>
                              <time>{step.time}</time>
                            </li>
                          ))}
                        </ol>
                        <p className="desktop-real-taps">{contribution.taps}</p>
                      </>
                    )}
                    {contribution.type === "rating" && contribution.score && (
                      <div className="desktop-rating-editor">
                        <div>
                          <strong>Your score · {contribution.score} of 5</strong>
                          {updatedScores[contribution.id] && <span>Updated just now</span>}
                        </div>
                        <div className="desktop-rating-stars">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              className={star <= contribution.score! ? "filled" : ""}
                              onClick={() => {
                                setScores((current) => ({ ...current, [contribution.id]: star }));
                                setUpdatedScores((current) => ({
                                  ...current,
                                  [contribution.id]: true,
                                }));
                              }}
                              aria-label={`Change to ${star} stars`}
                            >
                              ★
                            </button>
                          ))}
                        </div>
                        <p>Tap a star to change your score.</p>
                      </div>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>

      <section className="me-section saves-section desktop-me-saves">
        <div className="section-heading">
          <h2>Your saves</h2>
          <button>+ New list</button>
        </div>
        <div className="save-lists">
          <SaveListCard title="All saved places" detail="Private" visual="stack" />
          <SaveListCard title="Saved for offline" detail="3 places" icon="download" />
          <SaveListCard title="Starred places" detail="Private list · 0 places" icon="star" />
        </div>
      </section>

      <footer className="me-footer desktop-me-footer">
        <button>About Orion</button>
        <button>Help &amp; feedback</button>
        <button>Settings</button>
      </footer>
    </div>
  );
}

function MeSheet({
  snap,
  onSnap,
  onClose,
  onOpenPlace,
  kiwiMessages = true,
  desktopSection,
  onSignIn,
  focusedUpdate,
  updatesRequest = 0,
}: {
  snap: "peek" | "half" | "full";
  onSnap: (snap: "peek" | "half" | "full") => void;
  onClose: () => void;
  onOpenPlace: (target: RecentPlaceTarget) => void;
  kiwiMessages?: boolean;
  desktopSection?: "news" | "contributions" | "saved" | "help" | "about";
  onSignIn?: () => void;
  focusedUpdate?: FollowUpNotification | null;
  updatesRequest?: number;
}) {
  const dragStart = useRef<number | null>(null);
  const [dragY, setDragY] = useState(0);
  const [panel, setPanel] = useState<
    "echoes" | "contributions" | "about" | "help" | "settings" | null
  >(null);
  const [unread, setUnread] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [savedOnly, setSavedOnly] = useState(false);
  const [buildingFilter, setBuildingFilter] = useState<BuildingId | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<CategoryId | null>(null);
  const [historyOnly, setHistoryOnly] = useState(false);
  const [openFilter, setOpenFilter] = useState<"building" | "category" | null>(null);
  const [saved, setSaved] = useState<Record<string, boolean>>({
    commons: true,
    orion: true,
    microwave: false,
    wren: false,
  });
  const [customList, setCustomList] = useState(false);

  useEffect(() => {
    if (!desktopSection) return;
    if (desktopSection === "news") {
      setUnread(false);
      setPanel("echoes");
    } else if (desktopSection === "contributions") {
      setPanel("contributions");
    } else if (desktopSection === "help") {
      setPanel("help");
    } else if (desktopSection === "about") {
      setPanel("about");
    } else {
      setPanel(null);
      setSavedOnly(true);
    }
  }, [desktopSection]);

  useEffect(() => {
    if (!updatesRequest) return;
    setPanel("contributions");
    onSnap("full");
  }, [onSnap, updatesRequest]);

  const places = [
    {
      id: "commons",
      title: "Study commons",
      type: "Study space",
      meta: "Orion Hall F1 · Viewed 5m",
      buildingId: "orion" as BuildingId,
      category: "study" as CategoryId,
      icon: "study",
      color: "#D7ECFF",
      target: {
        buildingId: "orion",
        floor: "1",
        selection: { type: "room", id: "101" },
      } as RecentPlaceTarget,
    },
    {
      id: "orion",
      title: "Orion Hall",
      type: "Building",
      meta: "7 levels · Viewed 1h",
      buildingId: "orion" as BuildingId,
      category: null,
      icon: "building",
      color: "#EBE4F6",
      target: { buildingId: "orion" } as RecentPlaceTarget,
    },
    {
      id: "microwave",
      title: "Kitchen microwave",
      type: "Microwave",
      meta: 'Orion Hall F1 · You reported "Working" · 2d',
      buildingId: "orion" as BuildingId,
      category: "microwave" as CategoryId,
      icon: "microwave",
      color: "#FFE1C7",
      target: {
        buildingId: "orion",
        floor: "1",
        selection: { type: "facility", id: "microwave-1" },
      } as RecentPlaceTarget,
    },
    {
      id: "wren",
      title: "Wren Library quiet rooms",
      type: "Study space",
      meta: "Wren Library G · Rated ★★★★ · 3d",
      buildingId: "wren" as BuildingId,
      category: "study" as CategoryId,
      icon: "study",
      color: "#D7ECFF",
      target: {
        buildingId: "wren",
        floor: "G",
        selection: { type: "room", id: "g08" },
      } as RecentPlaceTarget,
    },
  ];

  const filteredPlaces = places.filter(
    (place) =>
      (!query ||
        `${place.title} ${place.type} ${place.meta}`.toLowerCase().includes(query.toLowerCase())) &&
      (!savedOnly || saved[place.id]) &&
      (!buildingFilter || place.buildingId === buildingFilter) &&
      (!categoryFilter || place.category === categoryFilter) &&
      (!historyOnly ||
        place.meta.includes("Viewed") ||
        place.meta.includes("· 2d") ||
        place.meta.includes("· 3d")),
  );

  const finishDrag = (clientY: number) => {
    if (dragStart.current === null) return;
    const delta = clientY - dragStart.current;
    dragStart.current = null;
    setDragY(0);
    if (delta < -55) onSnap(snap === "peek" ? "half" : "full");
    else if (delta > 55) {
      if (snap === "full") onSnap("half");
      else if (snap === "half") onSnap("peek");
      else onClose();
    }
  };

  const echoes = ["Your updates have helped 3 people."];
  const contributions = [
    ["Bottle refill", "Orion Hall · Floor 2", "Reported Working", "Today"],
    ["Kitchen microwave", "Orion Hall · Floor 1", "Reported Working", "2 days ago"],
    ["Wren Library quiet rooms", "Wren Library · Ground", "Rated 4 stars", "3 days ago"],
  ];

  return (
    <>
      <button className="contribute-scrim" onClick={onClose} aria-label="Close Me" />
      <section
        className={`contribute-sheet me-sheet snap-${snap}`}
        style={{ transform: `translateY(${Math.max(0, dragY)}px)` }}
        aria-label="Me"
      >
        <div
          className="contribute-drag-zone"
          onPointerDown={(event) => {
            dragStart.current = event.clientY;
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (dragStart.current !== null) setDragY(event.clientY - dragStart.current);
          }}
          onPointerUp={(event) => finishDrag(event.clientY)}
          onPointerCancel={() => {
            dragStart.current = null;
            setDragY(0);
          }}
        >
          <span className="contribute-handle" />
          <div className="contribute-title-row">
            <h1>Me</h1>
            <button
              className="notification-button"
              onClick={() => {
                setUnread(false);
                setPanel("echoes");
                onSnap("full");
              }}
              aria-label="Contribution echoes"
            >
              <Icon name="bell" size={20} />
              {unread && <i />}
            </button>
          </div>
        </div>

        <div className="contribute-scroll me-scroll">
          {kiwiMessages && (
            <article className="desktop-kiwi-message">
              <img src="/kiwi.png" alt="" />
              <p>Your updates have helped 3 people.</p>
            </article>
          )}
          <button
            className="my-contribution-card"
            onClick={() => {
              setPanel("contributions");
              onSnap("full");
            }}
          >
            <div className="my-profile-row">
              <img src="/kiwi.png" alt="" />
              <span>
                <strong>Campus Explorer</strong>
                <small>Helper Level 1</small>
              </span>
              <Icon name="chevron" />
            </div>
            <div className="progress-copy">
              <span>15 points to Level 2</span>
              <strong>35%</strong>
            </div>
            <div className="progress-track">
              <span style={{ width: "35%" }} />
            </div>
            <div className="profile-stats">
              {[
                ["12", "updates"],
                ["5", "ratings"],
                ["2", "photos"],
                ["86", "students helped"],
              ].map(([value, label]) => (
                <span
                  key={label}
                  className={label === "students helped" ? "desktop-hidden-stat" : ""}
                >
                  <strong>{value}</strong>
                  <small>{label}</small>
                </span>
              ))}
            </div>
            <div className="floor-impact">
              <span>You helped light up 2 floors</span>
              <i>Orion F1</i>
              <i>Wren G</i>
            </div>
          </button>

          <section className="me-section">
            <div className="section-heading">
              <div>
                <h2>Your recent places</h2>
                <p>From your visits and saves</p>
              </div>
            </div>
            <div className="recent-filters no-scrollbar">
              <button
                className={searchOpen ? "active icon-filter" : "icon-filter"}
                onClick={() => setSearchOpen((current) => !current)}
                aria-label="Search recent places"
              >
                <Icon name="search" size={17} />
              </button>
              <button
                className={savedOnly ? "active" : ""}
                onClick={() => setSavedOnly((current) => !current)}
              >
                Saved ▾
              </button>
              <button
                className={buildingFilter ? "active" : ""}
                onClick={() => setOpenFilter(openFilter === "building" ? null : "building")}
              >
                {buildingFilter
                  ? buildings.find((item) => item.id === buildingFilter)?.name
                  : "Building"}{" "}
                ▾
              </button>
              <button
                className={categoryFilter ? "active" : ""}
                onClick={() => setOpenFilter(openFilter === "category" ? null : "category")}
              >
                {categoryFilter
                  ? categoryOptions.find((item) => item.id === categoryFilter)?.label
                  : "Category"}{" "}
                ▾
              </button>
              <button
                className={historyOnly ? "active" : ""}
                onClick={() => setHistoryOnly((current) => !current)}
              >
                History
              </button>
            </div>
            {searchOpen && (
              <div className="recent-search">
                <Icon name="search" size={16} />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search your places"
                />
              </div>
            )}
            {openFilter && (
              <div className="filter-options no-scrollbar">
                <button
                  className={
                    (openFilter === "building" ? !buildingFilter : !categoryFilter) ? "active" : ""
                  }
                  onClick={() => {
                    if (openFilter === "building") setBuildingFilter(null);
                    else setCategoryFilter(null);
                    setOpenFilter(null);
                  }}
                >
                  All
                </button>
                {openFilter === "building"
                  ? buildings.map((item) => (
                      <button
                        key={item.id}
                        className={buildingFilter === item.id ? "active" : ""}
                        onClick={() => {
                          setBuildingFilter(item.id);
                          setOpenFilter(null);
                        }}
                      >
                        {item.name}
                      </button>
                    ))
                  : categoryOptions.map((item) => (
                      <button
                        key={item.id}
                        className={categoryFilter === item.id ? "active" : ""}
                        onClick={() => {
                          setCategoryFilter(item.id);
                          setOpenFilter(null);
                        }}
                      >
                        {item.label}
                      </button>
                    ))}
              </div>
            )}
            <div className="recent-place-list">
              {filteredPlaces.map((place) => (
                <div
                  className="recent-place-row"
                  key={place.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onOpenPlace(place.target)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") onOpenPlace(place.target);
                  }}
                >
                  <span className="recent-place-icon" style={{ background: place.color }}>
                    <Icon name={place.icon} size={22} />
                  </span>
                  <span className="recent-place-copy">
                    <strong>{place.title}</strong>
                    <small>{place.type}</small>
                    <em>{place.meta}</em>
                  </span>
                  <span className="recent-place-actions">
                    <button
                      className={saved[place.id] ? "is-saved" : ""}
                      onClick={(event) => {
                        event.stopPropagation();
                        setSaved((current) => ({ ...current, [place.id]: !current[place.id] }));
                      }}
                      aria-label={`${saved[place.id] ? "Unsave" : "Save"} ${place.title}`}
                    >
                      <Icon name="bookmark" size={16} />
                    </button>
                    <button
                      onClick={(event) => event.stopPropagation()}
                      aria-label={`More options for ${place.title}`}
                    >
                      ···
                    </button>
                  </span>
                </div>
              ))}
              {!filteredPlaces.length && (
                <p className="empty-places">No places match these filters.</p>
              )}
            </div>
            <button
              className="see-all-button"
              onClick={() => {
                setQuery("");
                setSearchOpen(false);
                setSavedOnly(false);
                setBuildingFilter(null);
                setCategoryFilter(null);
                setHistoryOnly(false);
                setOpenFilter(null);
              }}
            >
              See all ›
            </button>
          </section>

          <section className="me-section saves-section">
            <div className="section-heading">
              <h2>Your saves</h2>
              <button onClick={() => setCustomList(true)}>+ New list</button>
            </div>
            <div className="save-lists">
              <SaveListCard title="All saved places" detail="Private" visual="stack" />
              <SaveListCard title="Saved for offline" detail="3 places" icon="download" />
              <SaveListCard title="Starred places" detail="Private list · 0 places" icon="star" />
              {customList && (
                <SaveListCard
                  title="My study spots"
                  detail="Private list · 0 places"
                  icon="study"
                />
              )}
            </div>
          </section>
          <section className="desktop-badges-card">
            <span className="placeholder-icon">
              <Icon name="star" size={20} />
            </span>
            <div>
              <strong>Badges</strong>
              <p>Sign in to keep a badge for your updates.</p>
            </div>
            <button className="primary-button" onClick={onSignIn}>
              Sign in
            </button>
          </section>

          <footer className="me-footer">
            <button onClick={() => setPanel("about")}>About Orion</button>
            <button onClick={() => setPanel("help")}>Help &amp; feedback</button>
            <button onClick={() => setPanel("settings")}>Settings</button>
          </footer>
        </div>

        {panel && (
          <section className="me-inner-sheet" aria-label={panel}>
            <div className="inner-sheet-heading">
              <button onClick={() => setPanel(null)} aria-label="Back to Me">
                <Icon name="back" />
              </button>
              <h2>
                {panel === "echoes"
                  ? "Contribution echoes"
                  : panel === "contributions"
                    ? "My contributions"
                    : panel === "about"
                      ? "About Orion"
                      : panel === "help"
                        ? "Help & feedback"
                        : "Settings"}
              </h2>
            </div>
            {panel === "echoes" && (
              <div className="echo-list">
                <div className="mobile-echo-list">
                  {echoes.map((echo) => (
                    <div key={echo}>
                      <img src="/kiwi.png" alt="" />
                      <p>{echo}</p>
                    </div>
                  ))}
                </div>
                {kiwiMessages && (
                  <div className="desktop-echo-list">
                    <img src="/kiwi.png" alt="" />
                    <p>Your updates have helped 3 people.</p>
                  </div>
                )}
              </div>
            )}
            {panel === "contributions" && (
              <div className="contribution-history">
                {focusedUpdate && (
                  <article className="focused-update-card">
                    <span className="place-tile">
                      <Icon name={focusedUpdate.kind === "confirmed" ? "check" : "alert"} />
                    </span>
                    <span>
                      <strong>{focusedUpdate.facilityName}</strong>
                      <small>{focusedUpdate.location}</small>
                      <em>
                        {focusedUpdate.kind === "confirmed"
                          ? "Someone confirmed your update"
                          : "Someone corrected your update"}
                      </em>
                    </span>
                  </article>
                )}
                <div className="mobile-contribution-history">
                  {contributions.map(([name, location, update, date]) => (
                    <div className="history-row" key={name}>
                      <span className="place-tile">
                        <Icon name="check" />
                      </span>
                      <span>
                        <strong>{name}</strong>
                        <small>{location}</small>
                        <em>{update}</em>
                      </span>
                      <time>{date}</time>
                    </div>
                  ))}
                </div>
                <div className="desktop-update-history">
                  <h3>Your updates on this device</h3>
                  {[
                    [
                      "Bottle refill",
                      "Orion Hall · Floor 2",
                      "You said: Working",
                      "1 agreed · 1 thanks",
                    ],
                    ["Kitchen microwave", "Orion Hall · Floor 1", "You said: Working", "Waiting"],
                    [
                      "Wren Library quiet rooms",
                      "Wren Library · Ground",
                      "You said: Few seats",
                      "1 agreed",
                    ],
                  ].map(([name, location, update, taps]) => (
                    <div className="history-row" key={name}>
                      <span className="place-tile">
                        <Icon name="check" />
                      </span>
                      <span>
                        <strong>{name}</strong>
                        <small>{location}</small>
                        <em>{update}</em>
                      </span>
                      <time>{taps}</time>
                    </div>
                  ))}
                  <p className="desktop-device-note">
                    Kept only on this device, and cleared when each update expires.
                  </p>
                </div>
              </div>
            )}
            {panel === "about" && (
              <div className="about-orion">
                <img src="/kiwi.png" alt="" />
                <p>
                  Orion helps students explore campus buildings, rooms and shared facilities. The
                  records in this prototype are demonstration data for design review.
                </p>
              </div>
            )}
            {(panel === "help" || panel === "settings") && (
              <div className="simple-panel-copy">
                <span className="placeholder-icon">
                  <Icon name={panel === "help" ? "info" : "person"} />
                </span>
                <p>
                  {panel === "help"
                    ? "Help and feedback tools are coming soon."
                    : "Profile and notification settings are coming soon."}
                </p>
              </div>
            )}
          </section>
        )}
      </section>
    </>
  );
}

function SaveListCard({
  title,
  detail,
  icon,
  visual,
}: {
  title: string;
  detail: string;
  icon?: string;
  visual?: "stack";
}) {
  return (
    <article className="save-list-card">
      {visual === "stack" ? (
        <span className="mini-stack" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      ) : (
        <span className={`save-list-icon icon-${icon}`}>
          <Icon name={icon ?? "bookmark"} size={20} />
        </span>
      )}
      <span>
        <strong>{title}</strong>
        <small>{detail}</small>
      </span>
      <button aria-label={`More options for ${title}`}>···</button>
    </article>
  );
}

function SignInSheet({
  intent = "generic",
  onClose,
  onSignIn,
}: {
  intent?: "generic" | "add-facility";
  onClose: () => void;
  onSignIn: () => void;
}) {
  const addFacility = intent === "add-facility";
  return (
    <>
      <button className="sign-in-scrim" onClick={onClose} aria-label="Close sign in" />
      <section
        className="sign-in-sheet"
        role="dialog"
        aria-modal="true"
        aria-label="Sign in required"
      >
        <button className="sign-in-close" onClick={onClose} aria-label="Close sign in">
          <Icon name="close" size={18} />
        </button>
        <div className="sign-in-copy">
          <span className="placeholder-icon">
            <Icon name="person" size={20} />
          </span>
          <div>
            <h2>{addFacility ? "Sign in to add a facility" : "Sign in to Orion"}</h2>
            <p>
              {addFacility
                ? "You’ll pick up where you left off."
                : "Keep your lasting contributions with your profile."}
            </p>
          </div>
        </div>
        <button className="primary-button" onClick={onSignIn}>
          Sign in
        </button>
        <button className="text-button" onClick={onClose}>
          {addFacility ? "Keep browsing" : "Not now"}
        </button>
      </section>
    </>
  );
}

function AddFacilityFlow({
  initialContext,
  existingFacilities,
  onClose,
  onSubmit,
  onViewFacility,
}: {
  initialContext: { buildingId: BuildingId; floor?: FloorId } | null;
  existingFacilities: Facility[];
  onClose: () => void;
  onSubmit: (submission: AddFacilitySubmission) => {
    facility: Facility;
    beforeCount: number;
    afterCount: number;
  } | null;
  onViewFacility: (facility: Facility) => void;
}) {
  const [step, setStep] = useState<"category" | "location" | "details" | "photo" | "success">(
    "category",
  );
  const [selectedCategory, setSelectedCategory] = useState<CategoryId | null>(null);
  const [buildingId, setBuildingId] = useState<BuildingId | null>(
    initialContext?.buildingId ?? null,
  );
  const [selectedFloor, setSelectedFloor] = useState<FloorId | null>(initialContext?.floor ?? null);
  const [point, setPoint] = useState<{ x: number; y: number } | null>(null);
  const [openLocationPicker, setOpenLocationPicker] = useState<"building" | "floor" | null>(null);
  const [typeChoice, setTypeChoice] = useState<string | null>(null);
  const [detailChoice, setDetailChoice] = useState<string | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [photoName, setPhotoName] = useState<string | null>(null);
  const [savedResult, setSavedResult] = useState<{
    facility: Facility;
    beforeCount: number;
    afterCount: number;
  } | null>(null);
  const [completenessAnimated, setCompletenessAnimated] = useState(false);
  const cameraInput = useRef<HTMLInputElement>(null);
  const uploadInput = useRef<HTMLInputElement>(null);
  const submitting = useRef(false);

  useEffect(() => {
    if (step !== "success" || !savedResult) return;
    setCompletenessAnimated(false);
    const frame = window.requestAnimationFrame(() => setCompletenessAnimated(true));
    return () => window.cancelAnimationFrame(frame);
  }, [savedResult, step]);

  const categoryOption = categoryOptions.find((option) => option.id === selectedCategory);
  const preset = selectedCategory ? facilityPresets[selectedCategory] : null;
  const selectedBuildingOption = buildings.find((item) => item.id === buildingId);
  const locationReady = !!buildingId && !!selectedFloor && !!point;
  const detailsReady = !!typeChoice && !!detailChoice;
  const floorLabel = selectedFloor === "G" ? "Ground floor" : `Floor ${selectedFloor}`;
  const back = () => {
    if (step === "location") setStep("category");
    if (step === "details") setStep("location");
    if (step === "photo") setStep("details");
  };

  const attachPhoto = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      setPhoto(reader.result);
      setPhotoName(file.name || "Facility photo");
    };
    reader.readAsDataURL(file);
  };

  const submit = () => {
    if (
      submitting.current ||
      !selectedCategory ||
      !buildingId ||
      !selectedFloor ||
      !point ||
      !typeChoice ||
      !detailChoice
    )
      return;
    submitting.current = true;
    const result = onSubmit({
      category: selectedCategory,
      buildingId,
      floor: selectedFloor,
      x: point.x,
      y: point.y,
      name: typeChoice,
      detailChoice,
      photo,
    });
    if (!result) return;
    setSavedResult(result);
    setStep("success");
  };

  const title =
    step === "category"
      ? "Choose a category"
      : step === "location"
        ? "Set the location"
        : step === "details"
          ? "Choose details"
          : step === "photo"
            ? "Add a photo"
            : "Facility added";

  return (
    <>
      <button
        className={`add-facility-scrim add-facility-scrim-${step}`}
        onClick={onClose}
        aria-label="Close Add facility"
      />
      <section
        className={`add-facility-sheet add-facility-step-${step}`}
        role="dialog"
        aria-modal="true"
        aria-label="Add facility"
      >
        <header>
          <div>
            <span>Add facility</span>
            <h2>
              {title}
              {step === "photo" && <small>Optional</small>}
            </h2>
          </div>
          <button onClick={onClose} aria-label="Close Add facility">
            <Icon name="close" size={18} />
          </button>
        </header>
        {step === "category" && (
          <div className="add-facility-categories">
            {categoryOptions.map((option) => (
              <button
                key={option.id}
                style={{ "--filter-color": option.color } as React.CSSProperties}
                onClick={() => {
                  setSelectedCategory(option.id);
                  setTypeChoice(null);
                  setDetailChoice(null);
                  setStep("location");
                }}
              >
                <span>
                  <Icon name={option.icon} size={20} />
                </span>
                {option.label}
              </button>
            ))}
          </div>
        )}

        {step === "location" && (
          <div className="add-facility-step-body">
            {buildingId && selectedFloor ? (
              <div
                className="add-facility-floor-map"
                role="button"
                tabIndex={0}
                aria-label={`Place pin on ${selectedBuildingOption?.name}, ${floorLabel}`}
                onClick={(event) => {
                  const rect = event.currentTarget.getBoundingClientRect();
                  setPoint({
                    x: Math.max(18, Math.min(82, ((event.clientX - rect.left) / rect.width) * 100)),
                    y: Math.max(18, Math.min(82, ((event.clientY - rect.top) / rect.height) * 100)),
                  });
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setPoint({ x: 66, y: 42 });
                  }
                }}
              >
                <span className="add-map-path path-one" />
                <span className="add-map-path path-two" />
                <i className="add-location-building-shape" />
                <strong className="add-location-building-name">
                  {selectedBuildingOption?.name}
                </strong>
                {existingFacilities
                  .filter(
                    (facility) =>
                      (facility.buildingId ?? "orion") === buildingId &&
                      facility.floor === selectedFloor,
                  )
                  .map((facility) => (
                    <b
                      key={facility.id}
                      className="existing-map-pin"
                      style={{ left: `${facility.x}%`, top: `${facility.y}%` }}
                    />
                  ))}
                {point && (
                  <span className="new-map-pin" style={{ left: `${point.x}%`, top: `${point.y}%` }}>
                    <Icon name={categoryOption?.icon ?? "plus"} size={14} />
                  </span>
                )}
              </div>
            ) : (
              <p className="add-facility-empty-map">Choose a building and floor to show its map.</p>
            )}
            <div className="add-facility-location-fields">
              <div className="add-facility-location-picker">
                <button
                  className="add-facility-location-row"
                  aria-expanded={openLocationPicker === "building"}
                  onClick={() =>
                    setOpenLocationPicker((current) => (current === "building" ? null : "building"))
                  }
                >
                  <Icon name="building" size={18} />
                  <span>Building</span>
                  <strong>{selectedBuildingOption?.name ?? "Choose a building"}</strong>
                  <Icon name="chevron" size={16} />
                </button>
                {openLocationPicker === "building" && (
                  <div
                    className="add-facility-location-options"
                    role="radiogroup"
                    aria-label="Choose a building"
                  >
                    {buildings.map((item) => (
                      <button
                        key={item.id}
                        className={buildingId === item.id ? "selected" : ""}
                        role="radio"
                        aria-checked={buildingId === item.id}
                        onClick={() => {
                          if (buildingId !== item.id) {
                            setBuildingId(item.id);
                            setSelectedFloor(null);
                            setPoint(null);
                          }
                          setOpenLocationPicker(null);
                        }}
                      >
                        <span>{item.name}</span>
                        {buildingId === item.id && <Icon name="check" size={14} />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="add-facility-location-picker">
                <button
                  className="add-facility-location-row"
                  aria-expanded={openLocationPicker === "floor"}
                  disabled={!selectedBuildingOption}
                  onClick={() =>
                    setOpenLocationPicker((current) => (current === "floor" ? null : "floor"))
                  }
                >
                  <Icon name="layers" size={18} />
                  <span>Floor</span>
                  <strong>{selectedFloor ? floorLabel : "Choose a floor"}</strong>
                  <Icon name="chevron" size={16} />
                </button>
                {openLocationPicker === "floor" && selectedBuildingOption && (
                  <div
                    className="add-facility-location-options"
                    role="radiogroup"
                    aria-label="Choose a floor"
                  >
                    {selectedBuildingOption.floors.map((item) => (
                      <button
                        key={item}
                        className={selectedFloor === item ? "selected" : ""}
                        role="radio"
                        aria-checked={selectedFloor === item}
                        onClick={() => {
                          if (selectedFloor !== item) {
                            setSelectedFloor(item);
                            setPoint(null);
                          }
                          setOpenLocationPicker(null);
                        }}
                      >
                        <span>{item === "G" ? "Ground floor" : `Floor ${item}`}</span>
                        {selectedFloor === item && <Icon name="check" size={14} />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="add-facility-point-row">
                <Icon name="map" size={18} />
                <span>Point</span>
                <strong>{point ? "Pin placed" : "Tap the map to place a pin"}</strong>
                <Icon name="chevron" size={16} />
              </div>
            </div>
            <div className="add-facility-actions">
              <button className="text-button" onClick={back}>
                Back
              </button>
              <button
                className="primary-button"
                disabled={!locationReady}
                onClick={() => setStep("details")}
              >
                Continue
              </button>
            </div>
          </div>
        )}

        {step === "details" && preset && (
          <div className="add-facility-step-body">
            <div className="add-facility-detail-context">
              <span style={{ "--filter-color": categoryOption?.color } as React.CSSProperties}>
                <Icon name={categoryOption?.icon ?? "building"} size={19} />
              </span>
              <strong>{categoryOption?.label}</strong>
              <small>
                {selectedBuildingOption?.name} · {floorLabel}
              </small>
            </div>
            <fieldset className="add-facility-options">
              <legend>{preset.typeLabel}</legend>
              <div>
                {preset.types.map((item) => (
                  <button
                    key={item}
                    className={typeChoice === item ? "active" : ""}
                    aria-pressed={typeChoice === item}
                    onClick={() => setTypeChoice(item)}
                  >
                    <Icon name={categoryOption?.icon ?? "building"} size={19} />
                    <span>{item}</span>
                    <i>{typeChoice === item && <Icon name="check" size={13} />}</i>
                  </button>
                ))}
              </div>
            </fieldset>
            <fieldset className="add-facility-options">
              <legend>{preset.detailLabel}</legend>
              <div>
                {preset.details.map((item) => (
                  <button
                    key={item}
                    className={detailChoice === item ? "active" : ""}
                    aria-pressed={detailChoice === item}
                    onClick={() => setDetailChoice(item)}
                  >
                    <Icon
                      name={
                        item === "Working" ? "check" : item === "Not working" ? "close" : "question"
                      }
                      size={19}
                    />
                    <span>{item}</span>
                    <i>{detailChoice === item && <Icon name="check" size={13} />}</i>
                  </button>
                ))}
              </div>
            </fieldset>
            <div className="add-facility-actions">
              <button className="text-button" onClick={back}>
                Back
              </button>
              <button
                className="primary-button"
                disabled={!detailsReady}
                onClick={() => setStep("photo")}
              >
                Continue
              </button>
            </div>
          </div>
        )}

        {step === "photo" && selectedCategory && (
          <div className="add-facility-step-body">
            {!photo ? (
              <div className="add-facility-photo-actions">
                <button onClick={() => cameraInput.current?.click()}>
                  <Icon name="camera" size={20} />
                  Take photo
                </button>
                <button onClick={() => uploadInput.current?.click()}>
                  <Icon name="building" size={20} />
                  Upload photo
                </button>
              </div>
            ) : (
              <div className="add-facility-photo-preview">
                <img src={photo} alt="Facility preview" />
                <span>{photoName}</span>
                <button
                  onClick={() => {
                    setPhoto(null);
                    setPhotoName(null);
                  }}
                >
                  Remove
                </button>
              </div>
            )}
            <input
              ref={cameraInput}
              className="visually-hidden"
              type="file"
              accept="image/*"
              capture="environment"
              aria-label="Take facility photo"
              onChange={(event) => attachPhoto(event.target.files?.[0])}
            />
            <input
              ref={uploadInput}
              className="visually-hidden"
              type="file"
              accept="image/*"
              aria-label="Upload facility photo"
              onChange={(event) => attachPhoto(event.target.files?.[0])}
            />
            <dl className="add-facility-summary">
              <h3>Submission</h3>
              <div>
                <dt style={{ "--filter-color": categoryOption?.color } as React.CSSProperties}>
                  <Icon name={categoryOption?.icon ?? "building"} size={18} />
                </dt>
                <dd>
                  <strong>{typeChoice}</strong>
                  <span>
                    {selectedBuildingOption?.name} · {floorLabel}
                  </span>
                </dd>
                <em>{detailChoice}</em>
              </div>
            </dl>
            <div className="add-facility-actions">
              <button className="text-button" onClick={back}>
                Back
              </button>
              <button className="primary-button" disabled={!detailsReady} onClick={submit}>
                Submit facility
              </button>
            </div>
          </div>
        )}

        {step === "success" && savedResult && (
          <div className="add-facility-success" role="status">
            <img src="/kiwi.png" alt="" />
            <strong>Facility added</strong>
            <p>Your updates have helped 3 people.</p>
            <small>
              {selectedBuildingOption?.name} · {floorLabel}
            </small>
            <div>
              <span>{floorLabel} completeness</span>
              <b>{Math.min(95, 50 + savedResult.beforeCount * 5)}%</b>
              <Icon name="chevron" size={16} />
              <b>{Math.min(100, 50 + savedResult.afterCount * 5)}%</b>
              <i>
                <span
                  style={{
                    width: `${
                      completenessAnimated
                        ? Math.min(100, 50 + savedResult.afterCount * 5)
                        : Math.min(95, 50 + savedResult.beforeCount * 5)
                    }%`,
                  }}
                />
              </i>
            </div>
            <button className="primary-button" onClick={() => onViewFacility(savedResult.facility)}>
              View facility
            </button>
            <button className="text-button" onClick={onClose}>
              Back to Contribute
            </button>
          </div>
        )}
      </section>
    </>
  );
}

function BuildingPanel({
  building,
  category,
  snap,
  isFloorOpen,
  onSnap,
  onCategory,
  onClose,
}: {
  building: Building;
  category: CategoryId | null;
  snap: "peek" | "full";
  isFloorOpen: boolean;
  onSnap: (snap: "peek" | "full") => void;
  onCategory: (category: CategoryId | null) => void;
  onClose: () => void;
}) {
  const dragStart = useRef<number | null>(null);
  const [dragY, setDragY] = useState(0);

  const finishDrag = (clientY: number) => {
    if (dragStart.current === null) return;
    const delta = clientY - dragStart.current;
    dragStart.current = null;
    setDragY(0);
    if (delta < -45) onSnap("full");
    else if (delta > 45) onSnap("peek");
  };

  return (
    <section
      className={`detail-panel building-panel building-snap-${snap} ${
        isFloorOpen ? "is-floor-open" : ""
      }`}
      style={{ transform: `translateY(${Math.max(0, dragY)}px)` }}
      aria-label={`${building.name} details`}
    >
      <div
        className="building-panel-drag"
        onPointerDown={(event) => {
          dragStart.current = event.clientY;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          if (dragStart.current !== null) setDragY(event.clientY - dragStart.current);
        }}
        onPointerUp={(event) => finishDrag(event.clientY)}
        onPointerCancel={() => {
          dragStart.current = null;
          setDragY(0);
        }}
      >
        <div className="sheet-handle" />
        <div className="panel-heading">
          <div>
            <span className="eyebrow">Building · {building.code}</span>
            <h1>{building.name}</h1>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close building details">
            <Icon name="close" />
          </button>
        </div>
      </div>
      <p className="description">{building.description}</p>
      <div className="facts-row">
        <span>
          <strong>{building.facilities}</strong> recorded
        </span>
        <span className="fact-working">
          <strong>{building.working}</strong> working
        </span>
        <span className="fact-not-working">
          <strong>{building.notWorking}</strong> not working
        </span>
        <span className="fact-unknown">
          <strong>{building.unknown}</strong> unknown
        </span>
      </div>
      <div
        className="building-category-counts no-scrollbar"
        aria-label="Filter building facilities"
      >
        {categoryOptions.map((item) => (
          <button
            key={item.id}
            className={category === item.id ? "active" : ""}
            style={{ "--filter-color": item.color } as React.CSSProperties}
            onClick={() => onCategory(category === item.id ? null : item.id)}
          >
            <Icon name={item.icon} size={15} />
            <span>{item.label}</span>
            <strong>{buildingCategoryCounts[building.id][item.id]}</strong>
          </button>
        ))}
      </div>
    </section>
  );
}

function getFacilityCategory(facility: Facility): CategoryId | null {
  if (facility.category) return facility.category;
  const text = `${facility.id} ${facility.name} ${facility.type}`.toLowerCase();
  if (text.includes("water") || text.includes("refill")) return "water";
  if (text.includes("microwave")) return "microwave";
  if (text.includes("toilet")) return "toilet";
  if (text.includes("printer") || text.includes("printing")) return "printer";
  return null;
}

function getFloorStackSummary(
  buildingId: BuildingId,
  floor: FloorId,
  facilities: Record<FloorId, Facility[]>,
): FloorStackSummary | null {
  if (buildingId !== "orion") return overviewFloorData[buildingId]?.[floor] ?? null;
  const floorFacilities = facilities[floor];
  const categories: Partial<Record<CategoryId, number>> = {};
  floorFacilities.forEach((facility) => {
    const category = getFacilityCategory(facility);
    if (category) categories[category] = (categories[category] ?? 0) + 1;
  });
  const studyCount = rooms[floor].filter((room) =>
    `${room.name} ${room.use}`.toLowerCase().match(/study|quiet|group|meeting|project/),
  ).length;
  if (studyCount) categories.study = studyCount;
  return {
    facilities: floorFacilities.length,
    working: floorFacilities.filter((item) => item.condition === "Working").length,
    notWorking: floorFacilities.filter((item) => item.condition === "Not working").length,
    unknown: floorFacilities.filter(
      (item) => item.condition === "Unknown" || item.condition === "Uncertain",
    ).length,
    categories,
  };
}

function ExplodedStack({
  building,
  category,
  facilities,
  rotation,
  zoom,
  onFloor,
}: {
  building: Building;
  category: CategoryId | null;
  facilities: Record<FloorId, Facility[]>;
  rotation: number;
  zoom: number;
  onFloor: (floor: FloorId) => void;
}) {
  return (
    <div className={`floor-stage stack-stage ${rotation ? "is-turned" : ""}`}>
      <div className="scene-sky">
        <span />
        <span />
        <span />
      </div>
      <div
        className="exploded-stack"
        style={
          {
            "--stack-zoom": zoom,
            "--stack-rotation": `${rotation - 8}deg`,
            "--floor-count": building.floors.length,
          } as React.CSSProperties
        }
        aria-label={`${building.name} exploded floor stack`}
      >
        <div className="stack-shadow" />
        <div className="stack-shell-face shell-front" aria-hidden="true">
          {Array.from({ length: 28 }).map((_, index) => (
            <i key={index} />
          ))}
        </div>
        <div className="stack-shell-face shell-side" aria-hidden="true">
          {Array.from({ length: 16 }).map((_, index) => (
            <i key={index} />
          ))}
        </div>
        {building.floors.map((item, index) => {
          const summary = getFloorStackSummary(building.id, item, facilities);
          const categoryCount = category ? (summary?.categories[category] ?? 0) : 0;
          const isDimmed = !!category && categoryCount === 0;
          const categoryOption = categoryOptions.find((option) => option.id === category);
          return (
            <button
              className={`stack-floor ${summary ? "" : "no-info"} ${
                categoryCount ? "category-match" : ""
              } ${isDimmed ? "category-dimmed" : ""}`}
              style={
                {
                  "--stack-index": index,
                  "--category-color": categoryOption?.color ?? "transparent",
                } as React.CSSProperties
              }
              key={item}
              onClick={() => onFloor(item)}
              aria-label={`${item === "G" ? "Ground floor" : `Floor ${item}`}${
                summary ? `, ${summary.facilities} facilities` : ", no information yet"
              }`}
            >
              <span className="stack-floor-surface">
                <i />
                <i />
                <i />
              </span>
            </button>
          );
        })}
      </div>
      <div className="orientation-label">
        <Icon name="cube" size={18} /> Exploded floor stack
      </div>
    </div>
  );
}

function EmptyFloorScene({
  building,
  floor,
  floorFacilities,
  selection,
  onContribute,
  onFacility,
}: {
  building: Building;
  floor: FloorId;
  floorFacilities: Facility[];
  selection: { type: "facility" | "room"; id: string } | null;
  onContribute: () => void;
  onFacility: (facility: Facility) => void;
}) {
  const selectedFloorIndex = building.floors.indexOf(floor);
  return (
    <div className="floor-stage empty-floor-stage">
      <div className="empty-ghost-stack" aria-hidden="true">
        {building.floors.map((item, index) => {
          if (item === floor) return null;
          const relativeIndex = index - selectedFloorIndex;
          return (
            <span
              className={relativeIndex > 0 ? "is-above" : "is-below"}
              key={item}
              style={
                {
                  "--ghost-distance": Math.abs(relativeIndex),
                  "--ghost-x": `${Math.abs(relativeIndex) * 3}px`,
                  "--ghost-y":
                    relativeIndex > 0
                      ? `${-(32 + (relativeIndex - 1) * 14)}px`
                      : `${Math.abs(relativeIndex) * 18}px`,
                  "--ghost-opacity": relativeIndex > 0 ? 0.18 : 0.78,
                } as React.CSSProperties
              }
            />
          );
        })}
      </div>
      <div className="empty-floor-slab">
        <div className="floor-slab" />
        {floorFacilities.map((facility) => (
          <FacilityPin
            key={facility.id}
            facility={facility}
            selected={selection?.type === "facility" && selection.id === facility.id}
            onSelect={() => onFacility(facility)}
          />
        ))}
        {floorFacilities.length ? (
          <span className="empty-floor-copy saved-floor-copy">
            <Icon name="check" size={22} />
            <strong>{floorFacilities.length} facility recorded</strong>
            <small>
              {building.name} · {floor === "G" ? "Ground floor" : `Floor ${floor}`}
            </small>
          </span>
        ) : (
          <span className="empty-floor-copy">
            <Icon name="sparkle" size={22} />
            <strong>No info yet — help fill this floor</strong>
            <small>
              {building.name} · {floor === "G" ? "Ground floor" : `Floor ${floor}`}
            </small>
            <button onClick={onContribute}>Contribute floor info</button>
          </span>
        )}
      </div>
    </div>
  );
}

function FacilityPin({
  facility,
  selected,
  onSelect,
}: {
  facility: Facility;
  selected: boolean;
  onSelect: () => void;
}) {
  const stateClass = facility.condition.toLowerCase().replace(" ", "-");
  const glyph =
    facility.condition === "Working"
      ? "check"
      : facility.condition === "Not working"
        ? "close"
        : "unknown";
  return (
    <button
      className={`facility-pin ${stateClass} ${selected ? "is-selected" : ""}`}
      style={{ left: `${facility.x}%`, top: `${facility.y}%` }}
      onClick={onSelect}
      aria-label={`${facility.name}, ${facility.condition}`}
    >
      <span className="facility-light">
        <Icon name={glyph} size={12} />
      </span>
    </button>
  );
}

function getRoomStyleClass(room: Room) {
  const text = `${room.name} ${room.use}`.toLowerCase();
  if (text.includes("booth")) return "room-booths";
  if (text.includes("seminar") || text.includes("teaching")) return "room-seminar";
  if (text.includes("kitchen")) return "room-kitchen";
  if (text.includes("toilet") || text.includes("wc")) return "room-toilet";
  if (text.includes("lift") || text.includes("stair")) return "room-core";
  if (text.includes("study") || text.includes("quiet")) return "room-study";
  return "room-meeting";
}

function FloorScene({
  building,
  floor,
  floorFacilities,
  category,
  selection,
  rotation,
  zoom,
  onFacility,
  onRoom,
}: {
  building: Building;
  floor: FloorId;
  floorFacilities: Facility[];
  category: CategoryId | null;
  selection: { type: "facility" | "room"; id: string } | null;
  rotation: number;
  zoom: number;
  onFacility: (facility: Facility) => void;
  onRoom: (room: Room) => void;
}) {
  const selectedFloorIndex = building.floors.indexOf(floor);
  const visibleRooms = category && category !== "study" ? [] : rooms[floor];
  const visibleFacilities = category
    ? floorFacilities.filter((facility) => getFacilityCategory(facility) === category)
    : floorFacilities;
  return (
    <div className={`floor-stage ${rotation ? "is-turned" : ""}`}>
      <div className="scene-sky">
        <span />
        <span />
        <span />
      </div>
      <div
        className="floor-object"
        style={
          {
            transform: `translate(-50%, -55%) scale(${zoom}) rotateX(55deg) rotateZ(${rotation - 28}deg)`,
            "--label-rotation": `${28 - rotation}deg`,
          } as React.CSSProperties
        }
        aria-label={`${building.name} floor ${floor} cutaway`}
      >
        <div className="floor-shadow" />
        <div className="ghost-floor-stack" aria-hidden="true">
          {building.floors.map((item, index) => {
            if (item === floor) return null;
            const relativeIndex = index - selectedFloorIndex;
            return (
              <div
                className={`ghost-stack-floor ${relativeIndex > 0 ? "is-above" : "is-below"}`}
                key={item}
                style={
                  {
                    "--ghost-distance": Math.abs(relativeIndex),
                    "--ghost-x": `${Math.abs(relativeIndex) * 3}px`,
                    "--ghost-y":
                      relativeIndex > 0
                        ? `${-(32 + (relativeIndex - 1) * 14)}px`
                        : `${Math.abs(relativeIndex) * 18}px`,
                    "--ghost-z": `${relativeIndex * 12}px`,
                    "--ghost-opacity": relativeIndex > 0 ? 0.18 : 0.78,
                  } as React.CSSProperties
                }
              >
                <span />
                <span />
                <span />
                <span />
              </div>
            );
          })}
        </div>
        <div className="floor-slab" />
        <div className="building-facade facade-front" aria-hidden="true">
          {Array.from({ length: 12 }).map((_, index) => (
            <i key={index} />
          ))}
        </div>
        <div className="building-facade facade-side" aria-hidden="true">
          {Array.from({ length: 6 }).map((_, index) => (
            <i key={index} />
          ))}
        </div>
        <div className="room-walls wall-one" />
        <div className="room-walls wall-two" />
        <div className="room-walls wall-three" />
        <div className="corridor-line line-one" />
        <div className="corridor-line line-two" />
        {visibleRooms.map((room) => (
          <button
            key={room.id}
            className={`room-footprint room-${room.id} ${getRoomStyleClass(room)} ${
              selection?.type === "room" && selection.id === room.id ? "is-selected" : ""
            }`}
            style={{
              left: `${room.x}%`,
              top: `${room.y}%`,
              width: `${room.w}%`,
              height: `${room.h}%`,
            }}
            onClick={() => onRoom(room)}
            aria-label={`${room.name}, ${room.code}`}
          >
            {room.w * room.h >= 450 && (
              <span className="room-label">
                <strong>{room.name}</strong>
                <small>{room.code}</small>
              </span>
            )}
          </button>
        ))}
        {visibleFacilities.map((facility) => (
          <FacilityPin
            key={facility.id}
            facility={facility}
            selected={selection?.type === "facility" && selection.id === facility.id}
            onSelect={() => onFacility(facility)}
          />
        ))}
      </div>
      <div className="orientation-label">
        <Icon name="cube" size={18} />{" "}
        {rotation ? "Turned 30° · reset to face north" : "Floors above lift away"}
      </div>
    </div>
  );
}

function FloorControls({
  building,
  floor,
  floors,
  stackMode,
  onFloor,
  onStack,
  onZoomIn,
  onZoomOut,
  onRotate,
}: {
  building: Building;
  floor: FloorId;
  floors: FloorId[];
  stackMode: boolean;
  onFloor: (floor: FloorId) => void;
  onStack: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onRotate: () => void;
}) {
  return (
    <>
      <div className="floor-indicator">
        <span>{building.name}</span>
        {!stackMode && <strong>{floor === "G" ? "Ground floor" : `Floor ${floor}`}</strong>}
      </div>
      <div className="floor-switcher" aria-label="Floor selector">
        <span>Floors</span>
        {[...floors].reverse().map((item) => (
          <button
            key={item}
            className={!stackMode && item === floor ? "active" : ""}
            onClick={() => (!stackMode && item === floor ? onStack() : onFloor(item))}
          >
            {item}
          </button>
        ))}
      </div>
      <div className="view-controls">
        <button className={stackMode ? "active" : ""} aria-label="Floors" onClick={onStack}>
          <Icon name="layers" />
          <span>Floors</span>
        </button>
        <button aria-label="Zoom in" onClick={onZoomIn}>
          <Icon name="plus" />
        </button>
        <button aria-label="Zoom out" onClick={onZoomOut}>
          <Icon name="minus" />
        </button>
        <button aria-label="Turn or reset cutaway view" onClick={onRotate}>
          <Icon name="cube" />
        </button>
      </div>
    </>
  );
}

function ItemPanel({
  item,
  building,
  floor,
  expanded,
  onExpand,
  onClose,
  onMessage,
}: {
  item: Facility | Room;
  building: Building;
  floor: FloorId;
  expanded: boolean;
  onExpand: () => void;
  onClose: () => void;
  onMessage: () => void;
}) {
  const isFacility = "condition" in item;
  const condition = isFacility ? item.condition : null;
  const glyph =
    condition === "Working"
      ? "check"
      : condition === "Not working"
        ? "close"
        : condition === "Uncertain"
          ? "alert"
          : "unknown";
  return (
    <section
      className={`detail-panel item-panel ${expanded ? "is-expanded" : ""}`}
      aria-label={`${item.name} details`}
    >
      <div className="sheet-handle" />
      <div className="panel-heading fixed-heading">
        <button className="panel-back" onClick={onClose}>
          <Icon name="back" size={18} />
          Back
        </button>
        <div>
          <span className="eyebrow">{isFacility ? item.type : item.use}</span>
          <h1>{item.name}</h1>
        </div>
        <button className="icon-button" onClick={onClose} aria-label="Close details">
          <Icon name="close" />
        </button>
      </div>
      <div className="panel-scroll">
        <div className="location-line">
          <Icon name="building" size={18} />
          <span>
            {building.name} · {floor === "G" ? "Ground floor" : `Floor ${floor}`} ·{" "}
            {isFacility ? item.room : item.code}
          </span>
        </div>
        {isFacility && (
          <div className={`condition-card ${condition?.toLowerCase().replace(" ", "-")}`}>
            <span className="condition-icon">
              <Icon name={glyph} />
            </span>
            <div>
              <span>Current condition</span>
              <strong>{condition}</strong>
              {item.updated && <small>{item.updated}</small>}
            </div>
          </div>
        )}
        <p className="item-detail">{item.detail}</p>
        {expanded && (
          <div className="expanded-content">
            <div className="detail-group">
              <h2>{isFacility ? "Facility details" : "About this room"}</h2>
              <dl>
                <div>
                  <dt>Building</dt>
                  <dd>
                    {building.name} ({building.code})
                  </dd>
                </div>
                <div>
                  <dt>Floor</dt>
                  <dd>{floor === "G" ? "Ground floor" : `Floor ${floor}`}</dd>
                </div>
                <div>
                  <dt>{isFacility ? "Area" : "Room code"}</dt>
                  <dd>{isFacility ? item.room : item.code}</dd>
                </div>
                <div>
                  <dt>{isFacility ? "Record type" : "Room use"}</dt>
                  <dd>{isFacility ? item.type : item.use}</dd>
                </div>
              </dl>
            </div>
            <div className="demo-callout">
              <Icon name="info" size={18} />
              <p>
                <strong>About this prototype</strong>
                <br />
                Building, room and facility records shown here are demonstration data for design
                review.
              </p>
            </div>
            {isFacility && (
              <button className="secondary-button" onClick={onMessage}>
                Suggest an update
              </button>
            )}
          </div>
        )}
      </div>
      <div className="panel-action">
        <button className="text-button" onClick={onExpand}>
          {expanded ? "Collapse" : "More details"}
        </button>
      </div>
    </section>
  );
}

type DesktopMenuRow = {
  label: string;
  icon: string;
  item?: DesktopItem;
  sublabel?: string;
  signIn?: boolean;
  badge?: boolean;
};

function DesktopSidebar({
  selected,
  onMenu,
  onSelect,
}: {
  selected: DesktopItem | null;
  onMenu: () => void;
  onSelect: (item: DesktopItem) => void;
}) {
  const group =
    selected === "ask"
      ? "ask"
      : selected === "campus" || selected === "study" || selected === "facilities"
        ? "explore"
        : selected === "update" ||
            selected === "busy" ||
            selected === "tags" ||
            selected === "ratings"
          ? "contribute"
          : selected === "news" || selected === "contributions" || selected === "saved"
            ? "me"
            : selected === "help"
              ? "help"
              : null;

  const tab = (item: DesktopItem, icon: string, label: string, activeGroup: string) => (
    <button
      className={group === activeGroup ? "is-active" : ""}
      onClick={() => onSelect(item)}
      aria-current={group === activeGroup ? "page" : undefined}
    >
      <Icon name={icon} size={22} />
      <span>{label}</span>
    </button>
  );

  return (
    <nav className="desktop-primary-sidebar" aria-label="Primary navigation">
      <button className="desktop-menu-trigger" onClick={onMenu} aria-label="Open menu">
        <Icon name="menu" size={22} />
      </button>
      <button
        className={`desktop-sidebar-ask ${group === "ask" ? "is-active" : ""}`}
        onClick={() => onSelect("ask")}
        aria-current={group === "ask" ? "page" : undefined}
      >
        <span>
          <Icon name="sparkle" size={22} />
        </span>
        <small>Ask Map</small>
      </button>
      {tab("campus", "map", "Explore", "explore")}
      {tab("update", "plusCircle", "Contribute", "contribute")}
      {tab("news", "person", "Me", "me")}
      <i className="desktop-sidebar-spacer" />
      <div className="desktop-sidebar-divider" />
      {tab("help", "question", "Help", "help")}
    </nav>
  );
}

function DesktopMenuDrawer({
  open,
  sidebarShown,
  selected,
  unreadNews,
  kiwiMessages,
  onClose,
  onSidebarChange,
  onSelect,
  onSignIn,
  onKiwiMessagesChange,
}: {
  open: boolean;
  sidebarShown: boolean;
  selected: DesktopItem | null;
  unreadNews: boolean;
  kiwiMessages: boolean;
  onClose: () => void;
  onSidebarChange: (shown: boolean) => void;
  onSelect: (item: DesktopItem) => void;
  onSignIn: () => void;
  onKiwiMessagesChange: (enabled: boolean) => void;
}) {
  if (!open) return null;
  const groups: Array<{ title: string; rows: DesktopMenuRow[] }> = [
    {
      title: "Explore",
      rows: [
        { label: "Campus map", icon: "map", item: "campus" },
        { label: "Study spaces", icon: "study", item: "study" },
        { label: "Facilities", icon: "water", item: "facilities" },
      ],
    },
    {
      title: "Contribute",
      rows: [
        { label: "Suggestions for you", icon: "sparkle", item: "update" },
        { label: "Rate a place", icon: "star", item: "ratings" },
        { label: "Add a facility", icon: "plusCircle", signIn: true },
        { label: "Edit room details", icon: "building", signIn: true },
      ],
    },
    {
      title: "Me",
      rows: [
        { label: "Kiwi news", icon: "bell", item: "news", badge: unreadNews },
        { label: "Your contributions", icon: "check", item: "contributions" },
        { label: "Saved", icon: "bookmark", item: "saved" },
        { label: "Badges", icon: "star", signIn: true },
      ],
    },
  ];

  const choose = (item: DesktopItem) => {
    onSelect(item);
    onClose();
  };
  const signIn = () => {
    onClose();
    onSignIn();
  };

  return (
    <>
      <button className="desktop-drawer-scrim" onClick={onClose} aria-label="Close menu" />
      <nav className="desktop-menu-drawer" aria-label="Orion menu">
        <header>
          <img src="/orion-logo.png" alt="Orion" />
          <button onClick={onClose} aria-label="Close menu">
            <Icon name="close" size={20} />
          </button>
        </header>
        <button
          className="desktop-sidebar-switch"
          role="switch"
          aria-checked={sidebarShown}
          onClick={() => onSidebarChange(!sidebarShown)}
        >
          <Icon name="sidebar" size={20} />
          <span>Show side bar</span>
          <i aria-hidden="true" />
        </button>
        <div className="desktop-drawer-scroll no-scrollbar">
          {groups.map((section) => (
            <section className="desktop-menu-group" key={section.title}>
              <h2>{section.title}</h2>
              <div className="desktop-menu-divider" />
              {section.rows.map((row) => (
                <button
                  key={row.label}
                  className={row.item === selected ? "is-selected" : ""}
                  onClick={() => (row.signIn ? signIn() : row.item && choose(row.item))}
                  aria-current={row.item === selected ? "page" : undefined}
                >
                  <Icon name={row.icon} size={19} />
                  <span>
                    <strong>{row.label}</strong>
                  </span>
                  {row.badge && <b className="desktop-news-badge">1</b>}
                  {row.signIn && <b className="desktop-sign-in-tag">Sign in</b>}
                </button>
              ))}
            </section>
          ))}
          <section className="desktop-menu-group desktop-settings-group">
            <h2>Settings &amp; Help</h2>
            <div className="desktop-menu-divider" />
            <button
              className="desktop-kiwi-switch"
              role="switch"
              aria-checked={kiwiMessages}
              onClick={() => onKiwiMessagesChange(!kiwiMessages)}
            >
              <Icon name="bell" size={19} />
              <span>
                <strong>Kiwi messages</strong>
              </span>
              <i aria-hidden="true" />
            </button>
            {[
              ["data", "lock", "Your data in Orion"],
              ["aboutOrion", "info", "About Orion"],
            ].map(([item, icon, label]) => (
              <button
                key={item}
                className={selected === item ? "is-selected" : ""}
                onClick={() => choose(item as DesktopItem)}
                aria-current={selected === item ? "page" : undefined}
              >
                <Icon name={icon} size={19} />
                <span>
                  <strong>{label}</strong>
                </span>
              </button>
            ))}
          </section>
        </div>
        <footer className="desktop-menu-footer">
          <Icon name="person" size={20} />
          <span>Not signed in</span>
          <button onClick={signIn}>Sign in</button>
        </footer>
      </nav>
    </>
  );
}

function DesktopFloatingSearch({
  onMenu,
  onSelect,
}: {
  onMenu: () => void;
  onSelect: (id: BuildingId) => void;
}) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const results = buildings.filter((building) =>
    building.name.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <div className={`desktop-floating-search-control ${open ? "is-open" : ""}`}>
      <div>
        <button onClick={onMenu} aria-label="Open menu">
          <Icon name="menu" size={21} />
        </button>
        <input
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          placeholder="Search the campus"
          aria-label="Search the campus"
        />
        <Icon name="search" size={20} />
      </div>
      {open && (
        <div className="desktop-floating-results">
          {results.map((building) => (
            <button
              key={building.id}
              onClick={() => {
                onSelect(building.id);
                setOpen(false);
                setQuery("");
              }}
            >
              <Icon name="building" size={18} />
              <span>
                <strong>{building.name}</strong>
                <small>
                  {building.code} · {building.floors.length} floors
                </small>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [view, setView] = useState<"campus" | "floor">("campus");
  const [orionStackOpen, setOrionStackOpen] = useState(false);
  const [selectedBuilding, setSelectedBuilding] = useState<BuildingId | null>(null);
  const [floor, setFloor] = useState<FloorId>("1");
  const [stackMode, setStackMode] = useState(true);
  const [buildingPanelSnap, setBuildingPanelSnap] = useState<"peek" | "full">("peek");
  const [mapCameraFocused, setMapCameraFocused] = useState(false);
  const [selection, setSelection] = useState<{ type: "facility" | "room"; id: string } | null>(
    null,
  );
  const [expanded, setExpanded] = useState(false);
  const [tip, setTip] = useState(true);
  const [message, setMessage] = useState(false);
  const [rotation, setRotation] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [category, setCategory] = useState<CategoryId | null>(null);
  const [campusTab, setCampusTab] = useState<CampusTab>("explore");
  const [askMapOpen, setAskMapOpen] = useState(false);
  const [facilityRecords, setFacilityRecords] =
    useState<Record<FloorId, Facility[]>>(initialFacilities);
  const [contributeSnap, setContributeSnap] = useState<"peek" | "half" | "full">("full");
  const [meSnap, setMeSnap] = useState<"peek" | "half" | "full">("full");
  const [desktopSidebarExpanded, setDesktopSidebarExpanded] = useState(true);
  const [desktopMenuOpen, setDesktopMenuOpen] = useState(false);
  const [desktopItem, setDesktopItem] = useState<DesktopItem | null>("campus");
  const [kiwiMessages, setKiwiMessages] = useState(true);
  const [kiwiNewsUnread, setKiwiNewsUnread] = useState(true);
  const [signInOpen, setSignInOpen] = useState(false);
  const [signInIntent, setSignInIntent] = useState<"generic" | "add-facility">("generic");
  const [signedIn, setSignedIn] = useState(false);
  const [pendingAction, setPendingAction] = useState<"add-facility" | null>(null);
  const [addFacilityOpen, setAddFacilityOpen] = useState(false);
  const [addFacilityContext, setAddFacilityContext] = useState<{
    buildingId: BuildingId;
    floor?: FloorId;
  } | null>(null);
  const [explicitMapContext, setExplicitMapContext] = useState<{
    buildingId: BuildingId;
    floor?: FloorId;
  } | null>(null);
  const [savedFacilities, setSavedFacilities] = useState<Facility[]>([]);
  const [facilitySavedFeedback, setFacilitySavedFeedback] = useState(false);
  const [followUpNotifications, setFollowUpNotifications] = useState<FollowUpNotification[]>([]);
  const [focusedUpdate, setFocusedUpdate] = useState<FollowUpNotification | null>(null);
  const [updatesRequest, setUpdatesRequest] = useState(0);
  const [contributionCards, setContributionCards] = useState(initialContributionCards);
  const [thankedCard, setThankedCard] = useState<string | null>(null);
  const [contributionPoints, setContributionPoints] = useState(0);
  const thankYouTimer = useRef<number | null>(null);
  const buildingTransitionTimer = useRef<number | null>(null);
  const facilitySubmissionAccepted = useRef(false);
  const facilityIdCounter = useRef(0);
  const answeredContributions = useRef(new Set<string>());

  const building = useMemo(
    () => buildings.find((b) => b.id === selectedBuilding) ?? buildings[0],
    [selectedBuilding],
  );
  const currentFloorFacilities = [
    ...facilityRecords[floor],
    ...savedFacilities.filter(
      (facility) => facility.buildingId === building.id && facility.floor === floor,
    ),
  ];
  const selectedItem =
    selection?.type === "facility"
      ? currentFloorFacilities.find((f) => f.id === selection.id)
      : selection?.type === "room"
        ? rooms[floor].find((r) => r.id === selection.id)
        : undefined;

  useEffect(
    () => () => {
      if (thankYouTimer.current !== null) window.clearTimeout(thankYouTimer.current);
      if (buildingTransitionTimer.current !== null)
        window.clearTimeout(buildingTransitionTimer.current);
    },
    [],
  );

  useEffect(() => {
    const pending = readFollowUpNotifications();
    setFollowUpNotifications(pending);
    if (pending.length) {
      setOrionStackOpen(false);
      setView("campus");
      setCampusTab("me");
      setDesktopItem("news");
      setSelectedBuilding(null);
      setTip(false);
    }
  }, []);

  const markFollowUpRead = (id: string) => {
    setFollowUpNotifications((current) => {
      const remaining = current.filter((notification) => notification.id !== id);
      try {
        window.localStorage.setItem(followUpStorageKey, JSON.stringify(remaining));
      } catch {
        // Keep the in-memory read state even if storage is unavailable.
      }
      return remaining;
    });
  };

  const dismissEchoUpdates = () => {
    setFollowUpNotifications([]);
    try {
      window.localStorage.setItem(followUpStorageKey, "[]");
    } catch {
      // Keep the in-memory read state even if storage is unavailable.
    }
  };

  const openFollowUpUpdate = (notification: FollowUpNotification) => {
    markFollowUpRead(notification.id);
    setFocusedUpdate(notification);
    setUpdatesRequest((current) => current + 1);
    setOrionStackOpen(false);
    setView("campus");
    setCampusTab("me");
    setDesktopItem("contributions");
    setMeSnap("full");
    setSelectedBuilding(null);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (orionStackOpen) {
        setOrionStackOpen(false);
        setView("campus");
      } else if (desktopMenuOpen) setDesktopMenuOpen(false);
      else if (addFacilityOpen) {
        setAddFacilityOpen(false);
        setFacilitySavedFeedback(false);
      } else if (signInOpen) {
        setSignInOpen(false);
        setPendingAction(null);
        setSignInIntent("generic");
      } else if (campusTab === "contribute" || campusTab === "me") navigateCampusTab("explore");
      else if (askMapOpen) setAskMapOpen(false);
      else if (message) setMessage(false);
      else if (expanded) setExpanded(false);
      else if (selection) setSelection(null);
      else if (view === "floor" && !stackMode) {
        setStackMode(true);
        setBuildingPanelSnap("peek");
      } else if (view === "floor") backToCampus();
      else setSelectedBuilding(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    askMapOpen,
    campusTab,
    desktopMenuOpen,
    expanded,
    addFacilityOpen,
    message,
    orionStackOpen,
    selection,
    signInOpen,
    stackMode,
    view,
  ]);

  const openGenericSignIn = () => {
    setPendingAction(null);
    setSignInIntent("generic");
    setSignInOpen(true);
  };

  const openAddFacility = () => {
    facilitySubmissionAccepted.current = false;
    setFacilitySavedFeedback(false);
    setAddFacilityContext(
      selectedBuilding
        ? {
            buildingId: selectedBuilding,
            ...(view === "floor" && !stackMode ? { floor } : {}),
          }
        : explicitMapContext,
    );
    if (signedIn) {
      setAddFacilityOpen(true);
      return;
    }
    setPendingAction("add-facility");
    setSignInIntent("add-facility");
    setSignInOpen(true);
  };

  const dismissSignIn = () => {
    setSignInOpen(false);
    setPendingAction(null);
    setSignInIntent("generic");
  };

  const completeSignIn = () => {
    const nextAction = pendingAction;
    setSignedIn(true);
    setSignInOpen(false);
    setPendingAction(null);
    setSignInIntent("generic");
    if (nextAction === "add-facility") setAddFacilityOpen(true);
  };

  const saveFacility = (submission: AddFacilitySubmission) => {
    if (facilitySubmissionAccepted.current) return null;
    facilitySubmissionAccepted.current = true;
    const existingSavedCount = savedFacilities.filter(
      (item) => item.buildingId === submission.buildingId && item.floor === submission.floor,
    ).length;
    const baseCount =
      submission.buildingId === "orion"
        ? facilityRecords[submission.floor].length
        : (overviewFloorData[submission.buildingId]?.[submission.floor]?.facilities ?? 0);
    const beforeCount = baseCount + existingSavedCount;
    facilityIdCounter.current += 1;
    const condition: Condition =
      submission.detailChoice === "Working"
        ? "Working"
        : submission.detailChoice === "Not working"
          ? "Not working"
          : "Unknown";
    const facility: Facility = {
      id: `added-facility-${facilityIdCounter.current}`,
      name: submission.name,
      type: categoryOptions.find((item) => item.id === submission.category)?.label ?? "Facility",
      room: "Pinned on the floor map",
      condition,
      updated: "Added just now",
      detail: `${submission.name} · ${submission.detailChoice}`,
      x: submission.x,
      y: submission.y,
      buildingId: submission.buildingId,
      floor: submission.floor,
      category: submission.category,
      photo: submission.photo ?? undefined,
    };
    setSavedFacilities((current) => [...current, facility]);
    setFacilitySavedFeedback(true);
    setCampusTab("explore");
    setDesktopItem("campus");
    setSelectedBuilding(null);
    setCategory(null);
    queueFollowUpNotification({
      id: `facility-follow-up-${Date.now()}-${facility.id}`,
      kind: "confirmed",
      facilityName: facility.name,
      location: `${
        buildings.find((item) => item.id === submission.buildingId)?.name
      } · ${submission.floor === "G" ? "Ground floor" : `Floor ${submission.floor}`}`,
      facilityId: facility.id,
    });
    return { facility, beforeCount, afterCount: beforeCount + 1 };
  };

  const viewSavedFacility = (facility: Facility) => {
    if (!facility.buildingId || !facility.floor) return;
    setAddFacilityOpen(false);
    setFacilitySavedFeedback(false);
    setCampusTab("explore");
    setDesktopItem("campus");
    setSelectedBuilding(facility.buildingId);
    setExplicitMapContext({ buildingId: facility.buildingId, floor: facility.floor });
    setFloor(facility.floor);
    setView("floor");
    setStackMode(false);
    setCategory(null);
    setSelection({ type: "facility", id: facility.id });
    setExpanded(false);
    setBuildingPanelSnap("peek");
  };

  const chooseBuilding = (id: BuildingId) => {
    setCampusTab("explore");
    setSelectedBuilding(id);
    setExplicitMapContext({ buildingId: id });
    setTip(false);
    setAskMapOpen(false);
    setSignInOpen(false);
    setMapCameraFocused(true);
    const next = buildings.find((b) => b.id === id)!;
    if (buildingTransitionTimer.current !== null)
      window.clearTimeout(buildingTransitionTimer.current);
    buildingTransitionTimer.current = window.setTimeout(() => {
      if (id === "orion") {
        setSelection(null);
        setExpanded(false);
        setMapCameraFocused(false);
        setOrionStackOpen(true);
        buildingTransitionTimer.current = null;
        return;
      }
      setFloor(next.floors[0]);
      setSelection(null);
      setExpanded(false);
      setRotation(0);
      setZoom(1);
      setStackMode(true);
      setBuildingPanelSnap("peek");
      setView("floor");
      setMapCameraFocused(false);
      buildingTransitionTimer.current = null;
    }, 400);
  };

  const enterFloor = (next: FloorId) => {
    setFloor(next);
    setSelection(null);
    setExpanded(false);
    if (!selectedBuilding) return;
    setExplicitMapContext({ buildingId: selectedBuilding, floor: next });
    setStackMode(false);
    setBuildingPanelSnap("peek");
  };

  const backToCampus = () => {
    setSelection(null);
    setExpanded(false);
    setCampusTab("explore");
    setView("campus");
    setMapCameraFocused(true);
    window.setTimeout(() => setMapCameraFocused(false), 30);
  };

  const navigateCampusTab = (tab: CampusTab) => {
    if (tab !== "me" && followUpNotifications.length && !focusedUpdate) dismissEchoUpdates();
    setCampusTab(tab);
    setAskMapOpen(false);
    setSignInOpen(false);
    if (tab === "contribute") {
      setSelectedBuilding(null);
      setContributeSnap("full");
    } else if (tab === "me") {
      setSelectedBuilding(null);
      setMeSnap("full");
    }
  };

  const selectDesktopItem = (item: DesktopItem) => {
    setDesktopItem(item);
    setAskMapOpen(item === "ask");
    setSignInOpen(false);
    if (item === "campus" || item === "study" || item === "facilities" || item === "ask") {
      setCampusTab("explore");
      if (item === "study") setCategory("study");
      if (item === "campus" || item === "facilities") setCategory(null);
    } else if (item === "update" || item === "busy" || item === "tags" || item === "ratings") {
      setCampusTab("contribute");
      setSelectedBuilding(null);
      setContributeSnap("full");
    } else if (
      item === "news" ||
      item === "contributions" ||
      item === "saved" ||
      item === "help" ||
      item === "aboutOrion"
    ) {
      setCampusTab("me");
      setSelectedBuilding(null);
      setMeSnap("full");
      if (item === "news") setKiwiNewsUnread(false);
    }
  };

  const desktopPanelOpen = desktopItem !== null;
  const desktopGroup =
    desktopItem === "ask"
      ? "ask"
      : desktopItem === "campus" || desktopItem === "study" || desktopItem === "facilities"
        ? "explore"
        : desktopItem === "update" ||
            desktopItem === "busy" ||
            desktopItem === "tags" ||
            desktopItem === "ratings"
          ? "contribute"
          : desktopItem === "news" || desktopItem === "contributions" || desktopItem === "saved"
            ? "me"
            : desktopItem === "help" || desktopItem === "aboutOrion"
              ? "me"
              : "simple";
  const desktopPanelTitle =
    desktopGroup === "explore"
      ? "Explore"
      : desktopGroup === "contribute"
        ? "Contribute"
        : desktopGroup === "me"
          ? "Me"
          : desktopItem
            ? desktopItemLabels[desktopItem]
            : "";
  const toggleDesktopTab = (item: DesktopItem) => {
    const nextGroup =
      item === "campus"
        ? "explore"
        : item === "update"
          ? "contribute"
          : item === "news"
            ? "me"
            : item;
    if (desktopItem && desktopGroup === nextGroup) {
      setDesktopItem(null);
      setAskMapOpen(false);
    } else {
      selectDesktopItem(item);
    }
  };
  const handleDesktopCategory = (next: CategoryId | null) => {
    setCategory(next);
    setDesktopItem("campus");
    setCampusTab("explore");
    setAskMapOpen(false);
  };
  const desktopMeSection =
    desktopItem === "news" ||
    desktopItem === "contributions" ||
    desktopItem === "saved" ||
    desktopItem === "help"
      ? desktopItem
      : desktopItem === "aboutOrion"
        ? "about"
        : undefined;

  const openRecentPlace = (target: RecentPlaceTarget) => {
    setCampusTab("explore");
    setSelectedBuilding(target.buildingId);
    setAskMapOpen(false);
    if (!target.floor || !target.selection) {
      chooseBuilding(target.buildingId);
      return;
    }
    setFloor(target.floor);
    setSelection(target.selection);
    setExpanded(false);
    setRotation(0);
    setZoom(1);
    setStackMode(false);
    setBuildingPanelSnap("peek");
    setView("floor");
  };

  const answerContribution = (card: ContributionCard, condition?: Condition) => {
    if (thankedCard || answeredContributions.current.has(card.id)) return;
    answeredContributions.current.add(card.id);
    if (card.facilityId && card.floor && condition) {
      const cardFloor = card.floor;
      setFacilityRecords((current) => ({
        ...current,
        [cardFloor]: current[cardFloor].map((facility) =>
          facility.id === card.facilityId
            ? {
                ...facility,
                condition,
                updated: condition === "Unknown" ? undefined : "Just now",
              }
            : facility,
        ),
      }));
    }
    queueFollowUpNotification({
      id: `contribution-follow-up-${Date.now()}-${card.id}`,
      kind: condition === "Not working" ? "corrected" : "confirmed",
      facilityName: card.place,
      location: card.location,
      facilityId: card.facilityId,
    });
    setThankedCard(card.id);
    setContributionPoints((current) => current + 5);
    if (thankYouTimer.current !== null) window.clearTimeout(thankYouTimer.current);
    thankYouTimer.current = window.setTimeout(() => {
      setContributionCards((current) => current.filter((item) => item.id !== card.id));
      setThankedCard(null);
      thankYouTimer.current = null;
    }, 2000);
  };

  if (orionStackOpen) {
    return (
      <main className="orion-floor-stack-screen">
        <OrionFloorStack initialFloor={1} />
        <button
          className="back-button orion-stack-back"
          onClick={() => {
            setOrionStackOpen(false);
            setCampusTab("explore");
            setView("campus");
            setMapCameraFocused(true);
            window.setTimeout(() => setMapCameraFocused(false), 30);
          }}
        >
          <Icon name="back" />
          <span>Campus map</span>
        </button>
      </main>
    );
  }

  return (
    <main
      className={`app-shell view-${view} tab-${campusTab} ${expanded ? "details-expanded" : ""} ${
        view === "floor" ? "has-detail-panel" : ""
      } ${view === "floor" ? (stackMode ? "stack-overview" : "floor-open-mode") : ""} ${
        view === "floor" && buildingPanelSnap === "full" ? "building-sheet-full" : ""
      } ${view === "campus" && selectedBuilding ? "has-selected-building" : ""} ${
        mapCameraFocused ? "map-camera-focused" : ""
      } ${askMapOpen ? "ask-map-open" : ""} ${
        view === "campus" && campusTab === "explore" && tip && !selectedBuilding && !askMapOpen
          ? "has-tip"
          : ""
      } ${facilitySavedFeedback ? "facility-saved-feedback" : ""} ${
        followUpNotifications.length && !focusedUpdate ? "has-echo-updates" : ""
      }`}
    >
      {view === "campus" ? (
        <div
          className={`campus-layout ${desktopSidebarExpanded ? "" : "is-sidebar-collapsed"} ${
            desktopPanelOpen ? "has-desktop-panel" : ""
          }`}
        >
          {desktopSidebarExpanded && (
            <DesktopSidebar
              selected={desktopItem}
              onMenu={() => setDesktopMenuOpen(true)}
              onSelect={toggleDesktopTab}
            />
          )}
          <DesktopMenuDrawer
            open={desktopMenuOpen}
            sidebarShown={desktopSidebarExpanded}
            selected={desktopItem}
            unreadNews={kiwiNewsUnread}
            kiwiMessages={kiwiMessages}
            onClose={() => setDesktopMenuOpen(false)}
            onSidebarChange={setDesktopSidebarExpanded}
            onSelect={selectDesktopItem}
            onSignIn={openGenericSignIn}
            onKiwiMessagesChange={setKiwiMessages}
          />
          <aside
            className={`desktop-content-panel ${desktopPanelOpen ? "is-open" : ""}`}
            aria-label={desktopItem ? `${desktopItemLabels[desktopItem]} panel` : undefined}
          >
            {desktopItem && (
              <header className="desktop-content-header">
                <h1>{desktopPanelTitle}</h1>
                <button onClick={() => setDesktopItem(null)} aria-label="Close panel">
                  <Icon name="close" size={19} />
                </button>
              </header>
            )}
            <div className="desktop-panel-body">
              <section
                className={`desktop-explore-slot ${
                  desktopItem === "campus" ||
                  desktopItem === "study" ||
                  desktopItem === "facilities"
                    ? "is-active"
                    : ""
                }`}
              >
                <DesktopExploreContent
                  category={category}
                  savedFacilities={savedFacilities}
                  onSelect={chooseBuilding}
                  onClearCategory={() => handleDesktopCategory(null)}
                  onOpenPlace={openRecentPlace}
                />
              </section>
              <section className={`desktop-ask-slot ${desktopItem === "ask" ? "is-active" : ""}`}>
                <AskMapSheet
                  onClose={() => {
                    setAskMapOpen(false);
                    setDesktopItem(null);
                  }}
                />
              </section>
              <section
                className={`desktop-contribute-slot ${
                  desktopItem === "update" ||
                  desktopItem === "busy" ||
                  desktopItem === "tags" ||
                  desktopItem === "ratings"
                    ? "is-active"
                    : ""
                }`}
              >
                <ContributeSheet
                  snap={contributeSnap}
                  cards={contributionCards}
                  points={contributionPoints}
                  thankedId={thankedCard}
                  onSnap={setContributeSnap}
                  onClose={() => navigateCampusTab("explore")}
                  onOpenMe={() => selectDesktopItem("news")}
                  onAddFacility={openAddFacility}
                  onAnswer={answerContribution}
                  onSkip={(id) =>
                    setContributionCards((current) => current.filter((card) => card.id !== id))
                  }
                  onMore={() => setMessage(true)}
                  desktopFilterRequest={desktopItem === "ratings" ? "rating" : undefined}
                />
              </section>
              <section
                className={`desktop-me-slot ${
                  desktopItem === "news" ||
                  desktopItem === "contributions" ||
                  desktopItem === "saved" ||
                  desktopItem === "help" ||
                  desktopItem === "aboutOrion"
                    ? "is-active"
                    : ""
                }`}
              >
                <div
                  className={`desktop-me-redesign ${
                    desktopItem === "news" ||
                    desktopItem === "contributions" ||
                    desktopItem === "saved"
                      ? "is-active"
                      : ""
                  }`}
                >
                  <DesktopMePanel
                    kiwiMessages={kiwiMessages}
                    onOpenPlace={openRecentPlace}
                    focusedUpdate={focusedUpdate}
                    updatesRequest={updatesRequest}
                  />
                </div>
                <div
                  className={`desktop-me-legacy ${
                    desktopItem === "help" || desktopItem === "aboutOrion" ? "is-active" : ""
                  }`}
                >
                  <MeSheet
                    snap={meSnap}
                    onSnap={setMeSnap}
                    onClose={() => navigateCampusTab("explore")}
                    onOpenPlace={openRecentPlace}
                    kiwiMessages={kiwiMessages}
                    desktopSection={desktopMeSection}
                    onSignIn={openGenericSignIn}
                    focusedUpdate={focusedUpdate}
                    updatesRequest={updatesRequest}
                  />
                </div>
              </section>
              <section
                className={`desktop-simple-slot ${
                  desktopItem === "aboutKiwi" || desktopItem === "data" ? "is-active" : ""
                }`}
              >
                {desktopItem === "aboutKiwi" && (
                  <div className="desktop-story-panel">
                    <img src="/kiwi.png" alt="" />
                    <p>
                      I studied here. When I graduated, I left a little of myself online to help the
                      next students.
                    </p>
                  </div>
                )}
                {desktopItem === "data" && (
                  <div className="desktop-privacy-panel">
                    <span className="placeholder-icon">
                      <Icon name="lock" size={20} />
                    </span>
                    <p>Quick updates are never linked to an account.</p>
                    <p>Your updates and saved places stay on this device.</p>
                    <p>Orion keeps no visit histories or public profiles.</p>
                  </div>
                )}
              </section>
            </div>
          </aside>
          <section className="campus-map-region">
            <header className="mobile-campus-header campus-header">
              <Search onSelect={chooseBuilding} onMe={() => navigateCampusTab("me")} />
              <CampusActions
                selected={category}
                onSelect={setCategory}
                onAsk={() => {
                  setSelectedBuilding(null);
                  setAskMapOpen(true);
                }}
              />
            </header>
            {(!desktopSidebarExpanded || !desktopItem) && (
              <div className="desktop-floating-search">
                <DesktopFloatingSearch
                  onMenu={() => setDesktopMenuOpen(true)}
                  onSelect={chooseBuilding}
                />
              </div>
            )}
            <div className="desktop-map-actions">
              <CampusActions
                selected={category}
                onSelect={handleDesktopCategory}
                onAsk={() => {}}
              />
            </div>
            <CampusMap
              selected={selectedBuilding}
              category={category}
              savedFacilities={savedFacilities}
              cameraFocused={mapCameraFocused}
              onSelect={chooseBuilding}
              onSavedSelect={viewSavedFacility}
            />
            <div className="map-tools">
              <button className="icon-button" aria-label="Map layers">
                <Icon name="layers" />
              </button>
              <button className="icon-button" aria-label="Recenter campus map">
                <Icon name="locate" />
              </button>
              <button className="icon-button desktop-zoom-button" aria-label="Zoom in">
                <Icon name="plus" />
              </button>
              <button className="icon-button desktop-zoom-button" aria-label="Zoom out">
                <Icon name="minus" />
              </button>
            </div>
            {campusTab === "explore" && tip && !selectedBuilding && !askMapOpen && (
              <div className="tip mobile-campus-tip">
                <img className="kiwi-tip" src="/kiwi.png" alt="" />
                <p>
                  <strong>Nice to meet you</strong>
                  <br />
                  Take your time and look around.
                </p>
                <button onClick={() => setTip(false)} aria-label="Dismiss tip">
                  <Icon name="close" size={18} />
                </button>
              </div>
            )}
            <nav className="bottom-nav" aria-label="Primary navigation">
              <button
                className={campusTab === "explore" ? "active" : ""}
                onClick={() => navigateCampusTab("explore")}
              >
                <Icon name="map" />
                <span>Explore</span>
              </button>
              <button
                className={campusTab === "contribute" ? "active" : ""}
                onClick={() => navigateCampusTab("contribute")}
              >
                <Icon name="plusCircle" />
                <span>Contribute</span>
              </button>
              <button
                className={campusTab === "me" ? "active" : ""}
                onClick={() => navigateCampusTab("me")}
              >
                <Icon name="person" />
                <span>Me</span>
              </button>
            </nav>
            {message && (
              <div className="toast" role="status">
                <div>
                  <strong>Available in the contribution flow</strong>
                  <p>This review prototype focuses on exploring existing campus records.</p>
                </div>
                <button
                  className="icon-button subtle"
                  onClick={() => setMessage(false)}
                  aria-label="Dismiss message"
                >
                  <Icon name="close" />
                </button>
              </div>
            )}
          </section>
          {signInOpen && (
            <SignInSheet intent={signInIntent} onClose={dismissSignIn} onSignIn={completeSignIn} />
          )}
          {addFacilityOpen && (
            <AddFacilityFlow
              initialContext={addFacilityContext}
              existingFacilities={[
                ...Object.entries(facilityRecords).flatMap(([itemFloor, facilities]) =>
                  facilities.map((facility) => ({
                    ...facility,
                    buildingId: "orion" as BuildingId,
                    floor: itemFloor as FloorId,
                  })),
                ),
                ...savedFacilities,
              ]}
              onClose={() => {
                setAddFacilityOpen(false);
                setFacilitySavedFeedback(false);
              }}
              onSubmit={saveFacility}
              onViewFacility={viewSavedFacility}
            />
          )}
          {followUpNotifications.length > 0 && !focusedUpdate && (
            <section className="echo-updates-sheet" aria-label="Echo updates">
              <header>
                <span>
                  <Icon name="bell" size={22} />
                </span>
                <h1>Echo updates</h1>
              </header>
              <div className="echo-update-list">
                {followUpNotifications.map((notification) => {
                  const isPrinter = notification.facilityName.toLowerCase().includes("printer");
                  return (
                    <article key={notification.id}>
                      <span className={isPrinter ? "printer" : "water"}>
                        <Icon name={isPrinter ? "printer" : "water"} size={20} />
                      </span>
                      <div>
                        <strong>
                          {notification.kind === "confirmed"
                            ? "Someone confirmed your update"
                            : "Someone corrected your update"}
                        </strong>
                        <small>
                          {notification.facilityName} · {notification.location}
                        </small>
                      </div>
                      <button onClick={() => openFollowUpUpdate(notification)}>View update</button>
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      ) : (
        <>
          {stackMode ? (
            <ExplodedStack
              building={building}
              category={category}
              facilities={facilityRecords}
              rotation={rotation}
              zoom={zoom}
              onFloor={enterFloor}
            />
          ) : building.id === "orion" ? (
            <FloorScene
              building={building}
              floor={floor}
              floorFacilities={currentFloorFacilities}
              category={category}
              selection={selection}
              rotation={rotation}
              zoom={zoom}
              onFacility={(item) => {
                setSelection({ type: "facility", id: item.id });
                setExpanded(false);
              }}
              onRoom={(item) => {
                setSelection({ type: "room", id: item.id });
                setExpanded(false);
              }}
            />
          ) : (
            <EmptyFloorScene
              building={building}
              floor={floor}
              floorFacilities={currentFloorFacilities.filter(
                (facility) => facility.buildingId === building.id,
              )}
              selection={selection}
              onContribute={() => {
                setView("campus");
                navigateCampusTab("contribute");
              }}
              onFacility={(item) => {
                setSelection({ type: "facility", id: item.id });
                setExpanded(false);
              }}
            />
          )}
          <header className="floor-header">
            <button className="back-button" onClick={backToCampus}>
              <Icon name="back" />
              <span>Campus map</span>
            </button>
            <div className="desktop-breadcrumb">
              <span>{building.name}</span>
              {!stackMode && (
                <>
                  <Icon name="chevron" size={14} />
                  <strong>{floor === "G" ? "Ground floor" : `Floor ${floor}`}</strong>
                </>
              )}
            </div>
            <Logo />
            <button className="desktop-about" onClick={() => setMessage(true)}>
              <Icon name="info" size={18} />
              About
            </button>
          </header>
          <FloorControls
            building={building}
            floor={floor}
            floors={building.floors}
            stackMode={stackMode}
            onFloor={enterFloor}
            onStack={() => {
              setStackMode(true);
              setSelection(null);
              setExpanded(false);
              setBuildingPanelSnap("peek");
            }}
            onZoomIn={() => setZoom((value) => Math.min(1.18, value + 0.09))}
            onZoomOut={() => setZoom((value) => Math.max(0.82, value - 0.09))}
            onRotate={() => setRotation((value) => (value ? 0 : 30))}
          />
          {selectedItem && (
            <ItemPanel
              item={selectedItem}
              building={building}
              floor={floor}
              expanded={expanded}
              onExpand={() => setExpanded((value) => !value)}
              onClose={() => {
                setSelection(null);
                setExpanded(false);
              }}
              onMessage={() => setMessage(true)}
            />
          )}
          {!selectedItem && (
            <BuildingPanel
              building={building}
              category={category}
              snap={buildingPanelSnap}
              isFloorOpen={!stackMode}
              onSnap={setBuildingPanelSnap}
              onCategory={setCategory}
              onClose={backToCampus}
            />
          )}
          {stackMode && (
            <div className="stack-hint">
              <Icon name="layers" size={16} />
              Tap a floor to look inside
            </div>
          )}
          {!expanded && (
            <nav className="bottom-nav floor-nav" aria-label="Floor navigation">
              <button className="active">
                <Icon name="cube" />
                <span>Floor view</span>
              </button>
              <button onClick={() => setMessage(true)}>
                <Icon name="info" />
                <span>About</span>
              </button>
            </nav>
          )}
        </>
      )}
      {message && view === "floor" && (
        <div className="toast" role="status">
          <div>
            <strong>Available in the contribution flow</strong>
            <p>This review prototype focuses on exploring existing campus records.</p>
          </div>
          <button
            className="icon-button subtle"
            onClick={() => setMessage(false)}
            aria-label="Dismiss message"
          >
            <Icon name="close" />
          </button>
        </div>
      )}
    </main>
  );
}
