// The kiwi welcome shows on a first visit. Once closed, it stays closed on
// this device (#231).

const CLOSED_KEY = 'orion:welcome-closed'

export function welcomeClosed(storage: Pick<Storage, 'getItem'>) {
  return storage.getItem(CLOSED_KEY) !== null
}

export function rememberWelcomeClosed(storage: Pick<Storage, 'setItem'>) {
  storage.setItem(CLOSED_KEY, '1')
}
