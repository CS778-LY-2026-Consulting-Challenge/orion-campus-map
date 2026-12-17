// The Orion icon set (#111, #207): 24px grid, 2.2px rounded stroke, drawn in
// currentColor so CSS `color` recolours them. Decorative by default; pass a
// `label` when the icon is the only content of a control or carries meaning.

import type { SVGProps } from 'react'

const PATHS = {
  // Facility types
  microwave: <><rect x="3" y="6" width="18" height="12" rx="2.5" /><rect x="6" y="9" width="8" height="6" rx="1" /><path d="M17.5 10v.01M17.5 13v.01" /></>,
  printer: <><path d="M7 9V4h10v5" /><path d="M7 17H5.5a2 2 0 0 1-2-2v-4a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H17" /><rect x="7" y="14" width="10" height="6.5" rx="1" /><path d="M17 12v.01" /></>,
  vending: <><rect x="5" y="2.5" width="14" height="19" rx="2" /><rect x="7.5" y="5" width="6.5" height="9.5" rx="1" /><path d="M7.5 8.2h6.5M7.5 11.4h6.5M16.5 6v2.5M16.5 11v.01M8.5 18h7" /></>,
  water: <path d="M12 3.5s6 6.6 6 11a6 6 0 0 1-12 0c0-4.4 6-11 6-11z" />,
  other: <><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M8 12h.01M12 12h.01M16 12h.01" /></>,
  // Room kinds from the map data that the filter offers
  study: <path d="M4 5c3-1 6-.5 8 1v13c-2-1.5-5-2-8-1zM20 5c-3-1-6-.5-8 1v13c2-1.5 5-2 8-1z" />,
  toilet: <><circle cx="7" cy="5" r="1.8" /><circle cx="17" cy="5" r="1.8" /><path d="M7 9v11M4.5 9h5l-.5 6M17 9l-3 7h6l-3-7M17 16v4M12 3v18" /></>,
  teaching: <path d="M2.5 8 12 4l9.5 4-9.5 4zM6.5 10v4.5c3 3 8 3 11 0V10M21.5 8v7" />,
  lab: <><path d="M9 3h6M10 3v7l-6 9a1.5 1.5 0 0 0 1 2h14a1.5 1.5 0 0 0 1-2l-6-9V3M7 16h10" /></>,
  food: <><path d="M5 3v7M8 3v7M3.5 7h6M6.5 10v11M17 3v18M17 3c-5 4-5 10 0 10" /></>,
  service: <><circle cx="12" cy="12" r="9" /><path d="M12 10v7M12 6.5v.01" /></>,
  office: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 7h2M14 7h2M8 11h2M14 11h2M10 21v-6h4v6" /></>,
  lift: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 14V7M6 9l2-2 2 2M16 10v7M14 15l2 2 2-2" /></>,
  stairs: <><path d="M3 20h5v-5h5v-5h5V5h3M3 4h9M12 4v9M12 4l-9 9" /></>,
  toiletMale: <><circle cx="12" cy="4.5" r="2" /><path d="M8 21v-8H6V9h12v4h-2v8M12 14v7" /></>,
  toiletFemale: <><circle cx="12" cy="4.5" r="2" /><path d="M8 9h8l3 8h-5v4M10 21v-4H5l3-8" /></>,
  toiletUnisex: <><circle cx="7" cy="5" r="1.8" /><circle cx="17" cy="5" r="1.8" /><path d="M4 10h6v6H8v5M6 16v5M14 10h6v6h-2v5M16 16v5" /></>,
  toiletInclusive: <><circle cx="12" cy="5" r="2" /><path d="M8 10h8M12 9v7M12 16l-4 5M12 16l4 5" /><path d="M3 12v6M21 12v6" /></>,
  accessible: <><circle cx="12" cy="4" r="2" /><path d="M12 8v6h6l3 6M12 10h5M9 10a6 6 0 1 0 6 9" /></>,
  shower: <><path d="M4 9l4-4c3-3 6-1 8 1l3 3M12 10l6-6M10 14l-1 2M14 14l-1 2M18 14l-1 2M8 19l-1 2M12 19l-1 2M16 19l-1 2" /></>,
  squatToilet: <><rect x="6" y="3" width="12" height="18" rx="5" /><path d="M9 7v5M15 7v5" /><ellipse cx="12" cy="16" rx="2" ry="3" /></>,
  // States: always shown with a word as well (#77)
  working: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  notWorking: <path d="M6 6l12 12M18 6L6 18" />,
  uncertain: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  warning: <><path d="M10.3 4.2 2.6 17.5A2 2 0 0 0 4.3 20.5h15.4a2 2 0 0 0 1.7-3L13.7 4.2a2 2 0 0 0-3.4 0z" /><path d="M12 9.5v4.5M12 17.5v.01" /></>,
  unknown: <><path d="M9 9a3 3 0 1 1 4.5 2.6c-1 .6-1.5 1.2-1.5 2.4" /><path d="M12 18.5v.01" /></>,
  present: <><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.4" /></>,
  absent: <><circle cx="12" cy="12" r="9" /><path d="M5.6 5.6l12.8 12.8" /></>,
  // Interface
  contribute: <><path d="M20.5 11.5v3a3 3 0 0 1-3 3H9l-5.5 3v-14a3 3 0 0 1 3-3h6" /><path d="m18 2 1.2 3.8L23 7l-3.8 1.2L18 12l-1.2-3.8L13 7l3.8-1.2z" /></>,
  partial: <><circle cx="12" cy="12" r="9" /><path d="M12 3v18M15 8h3M15 12h3M15 16h2" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="M16 16l4 4" /></>,
  save: <path d="M12 20.5s-8-5-8-11a4.5 4.5 0 0 1 8-2.8 4.5 4.5 0 0 1 8 2.8c0 6-8 11-8 11z" />,
  add: <path d="M12 5v14M5 12h14" />,
  remove: <path d="M5 12h14" />,
  map: <><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.4" /></>,
  me: <><circle cx="12" cy="8" r="4" /><path d="M4.5 20a7.5 7.5 0 0 1 15 0" /></>,
  flag: <path d="M5 21V4M5 4h11l-2 4 2 4H5" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  back: <path d="M15 6l-6 6 6 6" />,
  up: <path d="M6 15l6-6 6 6" />,
  down: <path d="M6 9l6 6 6-6" />,
  floors: <><path d="M12 3l9 5-9 5-9-5 9-5z" /><path d="M3 13l9 5 9-5" /></>,
  rotate: <><path d="M20 12a8 8 0 1 1-2.3-5.7" /><path d="M20 4v4.5h-4.5" /></>,
  zoom: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  building: <><path d="M4 11h3l2 2M4 6h9l3 3v11H4z" /><path d="M10 20v-4h3v4" /></>,
  locate: <><circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /></>,
  // The 3D view's tilt buttons and compass (#275): a floor leaning back or lying flatter, and a needle whose filled half points north.
  tiltUp: <><path d="M7 20h10l-2.5-8h-5z" /><path d="M12 3v5M9.5 5.5 12 3l2.5 2.5" /></>,
  tiltDown: <><path d="M3 19h18l-4-5H7z" /><path d="M12 3v6M9.5 6.5 12 9l2.5-2.5" /></>,
  compass: <><path d="M12 3l4 9-4 9-4-9z" /><path d="M12 3l4 9H8z" fill="currentColor" /></>,
  filter: <path d="M4 6h16M7 12h10M10 18h4" />,
  bell: <><path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></>,
  bookmark: <path d="M7 3.5h10a1 1 0 0 1 1 1V21l-6-4-6 4V4.5a1 1 0 0 1 1-1z" />,
  star: <path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z" />,
  // Time of day and weather in the 3D view
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4" /></>,
  moon: <path d="M19.5 14.6A8 8 0 1 1 9.4 4.5a6.4 6.4 0 0 0 10.1 10.1z" />,
  dusk: <><path d="M3 17.5h18M6.5 21h11" /><path d="M7 17.5a5 5 0 0 1 10 0" /><path d="M12 5v3M4.8 9.3l1.6 1.6M19.2 9.3l-1.6 1.6" /></>,
  cloud: <path d="M7.5 18.5h9.5a4 4 0 0 0 .5-8A6 6 0 0 0 6.2 10.3a4.1 4.1 0 0 0 1.3 8.2z" />,
  rain: <><path d="M7.5 14.5h9.5a4 4 0 0 0 .5-8A6 6 0 0 0 6.2 6.3a4.1 4.1 0 0 0 1.3 8.2z" /><path d="M8.5 17.5l-1 3M12.5 17.5l-1 3M16.5 17.5l-1 3" /></>,
  snow: <><path d="M7.5 13.5h9.5a4 4 0 0 0 .5-8A6 6 0 0 0 6.2 5.3a4.1 4.1 0 0 0 1.3 8.2z" /><path d="M8 17.2v.1M12 19.2v.1M16 17.2v.1M10 21.2v.1M14 21.2v.1" /></>,
  entrance: <><path d="M13 4h5a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-5" /><path d="M3 12h11M10 8l4 4-4 4" /></>,
  route: <><circle cx="6" cy="18.5" r="2.5" /><circle cx="18" cy="5.5" r="2.5" /><path d="M8.5 18.5H16a3.25 3.25 0 0 0 0-6.5H8a3.25 3.25 0 0 1 0-6.5h7.5" /></>,
  // Place icons for the agreed room categories (#302), with study, teaching, lab, food,
  // toilet and shower above: related subtypes share one (`PLACE_ICONS`).
  library: <path d="M3 9h18M5 9v9m5-9v9m4-9v9m5-9v9M3 20h18M12 3 3 7h18z" />,
  computer: <><rect x="3" y="4" width="18" height="13" rx="2" /><path d="M9 21h6m-3-4v4" /></>,
  bar: <path d="M4 4h16l-8 9zM12 13v7M8 20h8" />,
  support: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="9" r="2" /><path d="M8 17a4 4 0 0 1 8 0" /></>,
  kitchen: <path d="M7 9V7a5 5 0 0 1 10 0v2M5 11c0-2 2-3 7-3s7 1 7 3v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM5 12H2l3 4M10 5h4M4 21h16" />,
  gym: <path d="m4 9 2-2 3 3 6-6 3 3-6 6 3 3-2 2-3-3-3 3-3-3 3-3z" />,
  community: <><circle cx="9" cy="8" r="3" /><path d="M3 20v-1a6 6 0 0 1 12 0v1M16 6a3 3 0 0 1 0 6m1 3c2.5.5 4 2 4 5" /></>,
  bike: <><circle cx="5" cy="17" r="3" /><circle cx="19" cy="17" r="3" /><path d="m5 17 4-7 4 7H5m8 0 3-7h-3m1-3h3l2 10M8 10h3" /></>,
  shopping: <><path d="M5 8h14l-1 12H6z" /><path d="M9 8V6.5a3 3 0 0 1 6 0V8" /></>,
  parking: <><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M10 17V8h3a2.5 2.5 0 0 1 0 5h-3" /></>,
} as const

export type IconName = keyof typeof PATHS

export const ICON_NAMES = Object.keys(PATHS) as IconName[]

type Props = Omit<SVGProps<SVGSVGElement>, 'children'> & {
  name: IconName
  /** Pixel size; 18 in chips and buttons, 22 in icon buttons (#111). */
  size?: number
  /** Accessible name. Without one the icon is hidden from screen readers. */
  label?: string
}

export function Icon({ name, size = 24, label, strokeWidth = 2.2, ...rest }: Props) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
      role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}
      focusable="false" {...rest}>
      {PATHS[name]}
    </svg>
  )
}
