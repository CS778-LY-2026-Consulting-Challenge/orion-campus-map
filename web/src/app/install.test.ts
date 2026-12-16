import { expect, it } from 'vitest'
import manifestText from '../../public/manifest.webmanifest?raw'
import page from '../../index.html?raw'

// Add to Home Screen (#336). Phones read these files themselves.
it('describes the app for Add to Home Screen and Install, opening full screen at the map', () => {
  const manifest = JSON.parse(manifestText)
  expect(manifest).toMatchObject({ name: 'Orion Campus Map', short_name: 'Orion', start_url: '/', display: 'standalone' })
  expect(manifest.icons.map((i: { sizes: string; purpose: string }) => `${i.sizes} ${i.purpose}`)).toEqual(['192x192 any', '512x512 any', '512x512 maskable'])
  expect(page).toContain('<link rel="manifest" href="/manifest.webmanifest" />')
  expect(page).toContain('<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png" />')
})
