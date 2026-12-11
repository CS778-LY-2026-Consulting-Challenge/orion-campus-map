import { expect, it } from 'vitest'
import { latestOnly } from './latestOnly'

it('ignores an older answer that arrives after a newer one', async () => {
  const requests = latestOnly()
  const shown: string[] = []
  let refuseFirst!: () => void
  const first = new Promise<string>((_, reject) => { refuseFirst = () => reject(new Error('wrong passphrase')) })
  const firstCurrent = requests.start()
  const second = Promise.resolve('updates')
  const secondCurrent = requests.start()

  await second.then((value) => { if (secondCurrent()) shown.push(value) })
  refuseFirst()
  await first.catch(() => { if (firstCurrent()) shown.push('refused') })

  expect(shown).toEqual(['updates'])
})

it('ignores every answer after cancel', () => {
  const requests = latestOnly()
  const current = requests.start()
  requests.cancel()
  expect(current()).toBe(false)
  expect(requests.start()()).toBe(true)
})
