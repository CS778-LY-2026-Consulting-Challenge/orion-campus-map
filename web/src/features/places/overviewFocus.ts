import type { RefObject } from 'react'

/**
 * Which overview takes focus when it appears, after a card or form closed and
 * took the focused control with it: the building's, one floor's, or whichever
 * shows next. Null when none should. Returning to the building can show the
 * floor's overview for a moment first, so that one leaves the request alone.
 */
export type OverviewFocusRequest = RefObject<'any' | 'building' | `floor:${string}` | null>

/** Whether the overview with this key should take focus now. */
export function wantsFocus(request: OverviewFocusRequest | undefined, key: string | undefined) {
  const wanted = request?.current
  return (wanted === 'any' || wanted === key) && document.activeElement === document.body
}
