// Shared brand assets (#207) for the app and map modules.
// Design tokens live in src/theme/tokens.css (imported once in main.tsx).

export { Icon, ICON_NAMES, type IconName } from './Icon'

/** The Orion wordmark with Kiwi holding the star (transparent PNG, 1200 × 464). */
export { default as orionLogo } from './orion-logo.png'

/** Kiwi, the Orion mascot, on its own (transparent PNG, 480 × 522). Kiwi only greets,
    thanks and encourages, in lines the team writes. Pair with alt text, or alt="" when decorative. */
export { default as kiwiMascot } from './kiwi.png'
