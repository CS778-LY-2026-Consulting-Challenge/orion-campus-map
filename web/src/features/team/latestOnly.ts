/**
 * Lets only the latest of several requests take effect. Starting a new one, or
 * calling cancel(), makes the answers of earlier ones be ignored, so a slow
 * answer to an older attempt never overwrites a newer one.
 */
export function latestOnly() {
  let latest = 0
  return {
    /** A check that stays true until a newer request starts or cancel() is called. */
    start() {
      const attempt = ++latest
      return () => attempt === latest
    },
    cancel() { latest += 1 },
  }
}
