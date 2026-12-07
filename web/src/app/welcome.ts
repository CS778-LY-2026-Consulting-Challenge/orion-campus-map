// The kiwi welcome shows on a first visit. Once closed, it stays closed on
// this device (#231). When the browser blocks storage (for example Safari with
// all cookies blocked), it is closed for this visit only.

const CLOSED_KEY = 'orion:welcome-closed'

type WelcomeStorage = Pick<Storage, 'getItem' | 'setItem'>

/** The device's storage, or null when the browser does not allow it. Reading it can throw. */
function deviceStorage(): WelcomeStorage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function welcomeClosed(storage = deviceStorage()) {
  try {
    return storage?.getItem(CLOSED_KEY) != null
  } catch {
    return false
  }
}

export function rememberWelcomeClosed(storage = deviceStorage()) {
  try {
    storage?.setItem(CLOSED_KEY, '1')
  } catch {
    // Storage is full or blocked: the card still closes for this visit.
  }
}
