/** Local storage, or null where the browser blocks it. */
export function safeStorage(): Storage | null {
  try { return window.localStorage } catch { return null }
}
