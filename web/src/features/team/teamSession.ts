/**
 * The team's unlocked session (#306). Lock ends it, so the answer to anything
 * started before, such as a decision or the reload after one, is ignored, and
 * nothing new is sent until the next passphrase is entered.
 */
export function teamSession() {
  let passphrase: string | null = null
  let session = 0
  return {
    begin(key: string) {
      passphrase = key
      session += 1
    },
    end() {
      passphrase = null
      session += 1
    },
    /** The passphrase in effect, with a check that stays true while its session lasts; null while locked. */
    current(): { passphrase: string; lasts: () => boolean } | null {
      if (passphrase === null) return null
      const mine = session
      return { passphrase, lasts: () => mine === session }
    },
  }
}
