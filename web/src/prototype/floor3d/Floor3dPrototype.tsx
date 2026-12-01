// PROTOTYPE (#120): three ways to show one floor of a building in 3D with
// MapLibre GL JS fill-extrusion, switchable via ?variant=A|B|C, mounted in the
// existing map panel. Throwaway: lives on the prototype/3d-floor branch only.
import { useEffect, useState } from 'react'
import { VariantA, name as nameA } from './VariantA'
import { VariantB, name as nameB } from './VariantB'
import { VariantC, name as nameC } from './VariantC'
import { VariantD, name as nameD } from './VariantD'
import { VariantE, name as nameE } from './VariantE'

// D and E are the polished comparison (same screen, MapLibre vs Three.js).
// A, B and C are the first rough styles, kept for reference.
const VARIANTS = [
  { key: 'D', name: nameD, View: VariantD },
  { key: 'E', name: nameE, View: VariantE },
  { key: 'A', name: nameA, View: VariantA },
  { key: 'B', name: nameB, View: VariantB },
  { key: 'C', name: nameC, View: VariantC },
]

function readVariant() {
  const v = new URLSearchParams(window.location.search).get('variant') ?? 'D'
  return VARIANTS.some((x) => x.key === v) ? v : 'D'
}

export function Floor3dPrototype() {
  const [variant, setVariant] = useState(readVariant)
  const current = VARIANTS.find((v) => v.key === variant) ?? VARIANTS[0]

  const go = (step: number) => {
    const i = (VARIANTS.findIndex((v) => v.key === variant) + step + VARIANTS.length) % VARIANTS.length
    const next = VARIANTS[i].key
    const url = new URL(window.location.href)
    url.searchParams.set('variant', next)
    window.history.replaceState(null, '', url)
    setVariant(next)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
      if (e.key === 'ArrowLeft') go(-1)
      if (e.key === 'ArrowRight') go(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const View = current.View
  return (
    <>
      <View key={current.key} />
      {/* Shown in dev, and in the shared demo build (VITE_PROTOTYPE_SWITCHER=true). */}
      {(import.meta.env.DEV || import.meta.env.VITE_PROTOTYPE_SWITCHER === 'true') && (
        <div
          style={{
            position: 'fixed',
            left: '50%',
            bottom: 14,
            transform: 'translateX(-50%)',
            zIndex: 1002,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '6px 10px',
            background: '#111827',
            color: '#ffffff',
            borderRadius: 999,
            boxShadow: '0 6px 20px rgba(0,0,0,0.3)',
            font: '600 13px system-ui, sans-serif',
          }}
        >
          <button aria-label="Previous variant" onClick={() => go(-1)} style={{ all: 'unset', cursor: 'pointer', padding: '4px 8px' }}>
            ←
          </button>
          <span>
            {current.key} ({current.name})
          </span>
          <button aria-label="Next variant" onClick={() => go(1)} style={{ all: 'unset', cursor: 'pointer', padding: '4px 8px' }}>
            →
          </button>
        </div>
      )}
    </>
  )
}
