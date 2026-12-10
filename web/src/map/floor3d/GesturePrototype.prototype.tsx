// PROTOTYPE, throw away. Question: which two-finger rule makes the 3D building
// view feel less stiff on phones, and with which thresholds?
//
// Variants on the existing 3D building view, switched with `?gesture=`:
//   C  Our handler. Two fingers moving up or down together always tilt; any
//      other two-finger move (sideways, pinch, twist) pans, zooms and turns
//      together around the fingers. One finger pans in every direction.
//   A  Our handler. Pan, pinch zoom and twist together around the fingers;
//      tilt is chosen in the first few pixels (fingers side by side, both
//      moving up or down, steady gap) and holds until the fingers lift.
//   B  Our handler, with no gesture tilt: tilt only with the buttons.
//   M  MapLibre's own two-finger handling, as on main today, for comparison.
// In C, A and B a double-tap (or double-click) inside a floor zooms in one
// level under the finger, and does nothing else: a single tap inside a floor
// waits DOUBLE_MS to see whether a second one follows (deferTap).
// The reset button becomes a compass (PrototypeCompass): its needle points north,
// and a tap turns the map to face north; a tap when it already faces north resets
// the view. Tilt buttons (TiltButtons) sit with the other map buttons.
// The bar at the bottom switches variants and opens the
// threshold sliders. The sliders are kept in the address, so a setting can be
// shared. Shown only in development and only when the address has `?gesture`.
import type maplibregl from 'maplibre-gl'
import { useEffect, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { moveCentre, planPointAt } from './camera'
import { ISLAND_MARGIN } from './diorama/layout'
import type { Frame } from './frame'
import type { BuildingViewState } from './buildingInteractions'
import './gesture-prototype.css'

const VARIANTS = [
  { key: 'C', name: 'Vertical = tilt' },
  { key: 'A', name: 'Tilt chosen early' },
  { key: 'B', name: 'No gesture tilt' },
  { key: 'M', name: 'MapLibre today' },
] as const
type VariantKey = (typeof VARIANTS)[number]['key']

const KNOBS = [
  { key: 'commitPx', label: 'Move before pan/zoom/twist starts', min: 0, max: 20, step: 1, unit: 'px', value: 4 },
  { key: 'tiltPx', label: 'Both fingers up/down before tilt', min: 1, max: 20, step: 1, unit: 'px', value: 4 },
  { key: 'gapTol', label: 'Gap change allowed for tilt', min: 2, max: 40, step: 1, unit: 'px', value: 12 },
  { key: 'tiltRate', label: 'Tilt per px of finger move', min: 0.1, max: 1.2, step: 0.05, unit: '°', value: 0.5 },
  { key: 'twistDeg', label: 'Twist before rotation starts', min: 0, max: 30, step: 1, unit: '°', value: 0 },
] as const
type Tuning = Record<(typeof KNOBS)[number]['key'], number>

const params = () => new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search)
const enabled = import.meta.env.DEV && params().has('gesture')
export const gesturePrototypeOn = enabled
const readVariant = (): VariantKey => VARIANTS.find((v) => v.key === params().get('gesture')?.toUpperCase())?.key ?? 'C'
// The handler reads this on every move, so a slider change applies at once.
const tuning = Object.fromEntries(KNOBS.map((k) => [k.key, Number(params().get(k.key) ?? k.value)])) as Tuning
const writeParam = (key: string, value: string) => {
  const p = params()
  p.set(key, value)
  history.replaceState(null, '', `${window.location.pathname}?${p}${window.location.hash}`)
}

const MAX_PITCH = 75
const TAP_MOVE = 10
const TAP_MS = 300
const DOUBLE_MS = 300
const DOUBLE_GAP = 40

// A single tap inside a floor waits to see whether it is the first of a double-tap.
// The second tap's own click arrives after the double-tap is seen, so it is ignored too.
let pendingTap = 0
let ignoreTapsUntil = 0
export function deferTap(run: () => void) {
  if (!enabled || readVariant() === 'M') return run()
  clearTimeout(pendingTap)
  if (performance.now() < ignoreTapsUntil) return
  pendingTap = window.setTimeout(run, DOUBLE_MS)
}
const cancelTap = () => {
  clearTimeout(pendingTap)
  ignoreTapsUntil = performance.now() + 400
}

/** Face north, keeping tilt, zoom and place; already facing north, reset the view. */
export function compassTap(map: maplibregl.Map, reduced: boolean, reset: () => void) {
  if (Math.abs(map.getBearing()) < 1) return reset()
  if (reduced) map.jumpTo({ bearing: 0 })
  else map.easeTo({ bearing: 0, duration: 400 })
}

/** Tilt up or down by 15°, within 0–75°. */
export function TiltButtons({ map, reduced }: { map: maplibregl.Map; reduced: boolean }) {
  const [pitch, setPitch] = useState(map.getPitch())
  useEffect(() => {
    const onPitch = () => setPitch(map.getPitch())
    map.on('pitch', onPitch)
    return () => { map.off('pitch', onPitch) }
  }, [map])
  const tilt = (by: number) => {
    const next = clampPitch(map.getPitch() + by)
    if (reduced) map.jumpTo({ pitch: next })
    else map.easeTo({ pitch: next, duration: 300 })
  }
  // The plane leans further back for "tilt up" and lies flatter for "tilt down".
  const icon = (up: boolean) => (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {up ? <path d="M6 20h12l-3-9H9z" /> : <path d="M3 18h18l-4-5H7z" />}
      {up ? <path d="M12 3v5M9.5 5.5 12 3l2.5 2.5" /> : <path d="M12 3v6M9.5 6.5 12 9l2.5-2.5" />}
    </svg>
  )
  return <>
    <button type="button" className="b3d-tilt" onClick={() => tilt(15)} disabled={pitch >= MAX_PITCH - 0.5} aria-label="Tilt up" title="Tilt up">{icon(true)}</button>
    <button type="button" className="b3d-tilt" onClick={() => tilt(-15)} disabled={pitch <= 0.5} aria-label="Tilt down" title="Tilt down">{icon(false)}</button>
  </>
}

/** North on screen, for the reset button: the needle turns with the map. */
export function PrototypeCompass({ map }: { map: maplibregl.Map }) {
  const [bearing, setBearing] = useState(map.getBearing())
  useEffect(() => {
    const onRotate = () => setBearing(map.getBearing())
    map.on('rotate', onRotate)
    return () => { map.off('rotate', onRotate) }
  }, [map])
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" style={{ transform: `rotate(${-bearing}deg)` }}>
      <path d="M12 2 L16 12 L12 10.5 L8 12 Z" fill="#d6332f" />
      <path d="M12 22 L8 12 L12 13.5 L16 12 Z" fill="currentColor" opacity="0.55" />
    </svg>
  )
}
const clampPitch = (p: number) => Math.min(MAX_PITCH, Math.max(0, p))

type Readout = { mode: string; why: string }
type Options = {
  map: maplibregl.Map | null
  frame: Frame
  live: RefObject<BuildingViewState>
  /** The height in metres the fingers hold: the open floor, or the ground in the whole-building view. */
  altitude: () => number
  cameraRaf: RefObject<number>
  wheelRaf: RefObject<number>
  onCameraGesture: () => void
  flat: boolean
  reduced: boolean
}

export function useGesturePrototype(o: Options) {
  const [variant, setVariant] = useState<VariantKey>(readVariant)
  const [readout, setReadout] = useState<Readout>({ mode: 'idle', why: 'put two fingers down' })
  const { map, flat } = o

  useEffect(() => {
    if (!enabled || !map || variant === 'M') return
    map.touchZoomRotate.disable()
    map.touchPitch.disable()
    const unbind = bindTwoFingers(map, { ...o, variant }, setReadout)
    return () => {
      unbind()
      // Put back what Building3D sets for MapLibre.
      if (flat) { map.touchZoomRotate.disableRotation(); map.touchPitch.disable() }
      else { map.touchZoomRotate.enableRotation(); map.touchPitch.enable() }
      map.touchZoomRotate.enable({ around: 'center' })
    }
    // `o`'s callbacks and refs are stable for one map.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, variant, flat])

  if (!enabled || !map) return null
  return createPortal(<Bar map={map} variant={variant} setVariant={setVariant} readout={readout} flat={flat} reduced={o.reduced} />, document.body)
}

type Pt = { x: number; y: number }
type Two = { a: Pt; b: Pt; mid: Pt; dist: number; angle: number }
const two = (t: TouchList, rect: DOMRect): Two => {
  const a = { x: t[0].clientX - rect.left, y: t[0].clientY - rect.top }
  const b = { x: t[1].clientX - rect.left, y: t[1].clientY - rect.top }
  return { a, b, mid: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, dist: Math.hypot(b.x - a.x, b.y - a.y), angle: Math.atan2(b.y - a.y, b.x - a.x) }
}
const turn = (from: number, to: number) => {
  let d = to - from
  while (d > Math.PI) d -= 2 * Math.PI
  while (d < -Math.PI) d += 2 * Math.PI
  return d
}
const deg = (r: number) => (r * 180) / Math.PI

function bindTwoFingers(map: maplibregl.Map, o: Options & { variant: VariantKey }, show: (r: Readout) => void) {
  const surface = map.getCanvasContainer()
  type Gesture = { start: Two; prev: Two; mode: 'pending' | 'tilt' | 'free'; twisting: boolean; twisted: number; ids: [number, number] }
  let g: Gesture | null = null

  const begin = (t: TouchList) => {
    const now = two(t, surface.getBoundingClientRect())
    g = { start: now, prev: now, mode: 'pending', twisting: false, twisted: 0, ids: [t[0].identifier, t[1].identifier] }
    show({ mode: 'pending', why: 'waiting for the first few px' })
  }

  // Decide between tilt and pan/zoom/twist from the movement since the fingers went down.
  const decide = (now: Two): Readout | null => {
    if (!g) return null
    const s = g.start
    const dya = now.a.y - s.a.y, dyb = now.b.y - s.b.y
    const dxa = now.a.x - s.a.x, dxb = now.b.x - s.b.x
    const gap = Math.abs(now.dist - s.dist)
    const canTilt = (o.variant === 'A' || o.variant === 'C') && !o.live.current.flat
    // A asks for the fingers to start side by side; C takes any two fingers moving up or down.
    const sideBySide = o.variant === 'C' || Math.abs(s.b.y - s.a.y) < Math.abs(s.b.x - s.a.x)
    const looksLikeTilt = canTilt && sideBySide && Math.sign(dya) === Math.sign(dyb) && dya !== 0
      && Math.abs(dya) > Math.abs(dxa) && Math.abs(dyb) > Math.abs(dxb) && gap < tuning.gapTol
    if (looksLikeTilt && Math.min(Math.abs(dya), Math.abs(dyb)) >= tuning.tiltPx) {
      g.mode = 'tilt'
      return { mode: 'tilt', why: `both ${dya < 0 ? 'up' : 'down'} ${Math.round(Math.min(Math.abs(dya), Math.abs(dyb)))}px, gap Δ${Math.round(gap)}px` }
    }
    if (looksLikeTilt) return null
    const pan = Math.hypot(now.mid.x - s.mid.x, now.mid.y - s.mid.y)
    const arc = (Math.abs(turn(s.angle, now.angle)) * now.dist) / 2
    const biggest = Math.max(pan, gap, arc)
    if (biggest < tuning.commitPx) return null
    g.mode = 'free'
    const what = biggest === gap ? 'pinch' : biggest === arc ? 'twist' : 'pan'
    return { mode: 'pan+zoom+twist', why: `${what} ${Math.round(biggest)}px${!sideBySide && canTilt ? ', fingers not side by side' : ''}` }
  }

  const applyFree = (prev: Two, now: Two) => {
    if (!g) return
    const alt = o.altitude()
    const plan = planPointAt(map, o.frame, prev.mid, alt)
    const camera: { zoom: number; bearing?: number } = { zoom: map.getZoom() + Math.log2(now.dist / prev.dist) }
    if (!o.live.current.flat) {
      const d = turn(prev.angle, now.angle)
      g.twisted += d
      if (!g.twisting && Math.abs(deg(g.twisted)) >= tuning.twistDeg) {
        g.twisting = true
        show({ mode: 'pan+zoom+twist', why: `rotation on after ${Math.round(Math.abs(deg(g.twisted)))}°` })
      }
      if (g.twisting) camera.bearing = map.getBearing() - deg(d)
    }
    map.jumpTo(camera)
    if (!plan) return
    // Keep the point between the fingers under them, at the floor's height.
    const at = planPointAt(map, o.frame, now.mid, alt)
    const centre = planPointAt(map, o.frame, map.transform.centerPoint, map.getCenterElevation())
    if (at && centre) moveCentre(map, o.frame, [centre[0] + plan[0] - at[0], centre[1] + plan[1] - at[1]], ISLAND_MARGIN)
  }

  const applyTilt = (prev: Two, now: Two) => {
    const dy = (now.a.y - prev.a.y + now.b.y - prev.b.y) / 2
    map.jumpTo({ pitch: clampPitch(map.getPitch() - dy * tuning.tiltRate) })
  }

  const onStart = (e: TouchEvent) => {
    if (e.touches.length === 2) {
      e.preventDefault()
      cancelAnimationFrame(o.cameraRaf.current)
      cancelAnimationFrame(o.wheelRaf.current)
      o.wheelRaf.current = 0
      o.onCameraGesture()
      begin(e.touches)
    } else if (e.touches.length > 2) g = null
  }
  const onMove = (e: TouchEvent) => {
    if (!g || e.touches.length !== 2) return
    e.preventDefault()
    const now = two(e.touches, surface.getBoundingClientRect())
    if (g.mode === 'pending') {
      const decided = decide(now)
      if (!decided) return
      show(decided)
      // Apply the movement so far, so the map stays under the fingers.
      g.prev = g.start
    }
    if (g.mode === 'tilt') applyTilt(g.prev, now)
    else applyFree(g.prev, now)
    g.prev = now
  }
  const onEnd = (e: TouchEvent) => {
    if (!g || e.touches.length === 2) return
    show({ mode: 'idle', why: `last: ${g.mode === 'free' ? 'pan+zoom+twist' : g.mode === 'pending' ? 'never started' : 'tilt'}` })
    g = null
  }

  // Double-tap or double-click inside a floor zooms in one level, eased, under the finger.
  let tap: { x: number; y: number; t: number; ok: boolean } | null = null
  let lastTap: { x: number; y: number; t: number } | null = null
  const zoomInAt = (pt: Pt) => {
    const { inside, focus, picking, locked } = o.live.current
    if (!inside || focus === null || picking || locked) return
    cancelTap()
    const alt = o.altitude()
    const plan = planPointAt(map, o.frame, pt, alt)
    const from = map.getZoom()
    const to = Math.min(map.getMaxZoom(), from + 1)
    const keep = () => {
      if (!plan) return
      const at = planPointAt(map, o.frame, pt, alt)
      const centre = planPointAt(map, o.frame, map.transform.centerPoint, map.getCenterElevation())
      if (at && centre) moveCentre(map, o.frame, [centre[0] + plan[0] - at[0], centre[1] + plan[1] - at[1]], ISLAND_MARGIN)
    }
    cancelAnimationFrame(o.cameraRaf.current)
    cancelAnimationFrame(o.wheelRaf.current)
    o.wheelRaf.current = 0
    o.onCameraGesture()
    show({ mode: 'double-tap', why: `zoom ${from.toFixed(2)} → ${to.toFixed(2)}` })
    if (o.reduced) { map.jumpTo({ zoom: to }); keep(); return }
    const start = performance.now()
    const step = () => {
      const k = Math.min(1, (performance.now() - start) / 250)
      map.jumpTo({ zoom: from + (to - from) * (1 - (1 - k) ** 3) })
      keep()
      if (k < 1) o.cameraRaf.current = requestAnimationFrame(step)
    }
    step()
  }
  const onTapStart = (e: TouchEvent) => {
    const rect = surface.getBoundingClientRect()
    tap = e.touches.length === 1 ? { x: e.touches[0].clientX - rect.left, y: e.touches[0].clientY - rect.top, t: performance.now(), ok: true } : null
  }
  const onTapMove = (e: TouchEvent) => {
    if (!tap) return
    const rect = surface.getBoundingClientRect()
    const t = e.touches[0]
    if (e.touches.length !== 1 || Math.hypot(t.clientX - rect.left - tap.x, t.clientY - rect.top - tap.y) > TAP_MOVE) tap = null
  }
  const onTapEnd = (e: TouchEvent) => {
    if (!tap || e.touches.length !== 0) return
    const now = performance.now()
    const done = tap
    tap = null
    if (now - done.t > TAP_MS) { lastTap = null; return }
    if (lastTap && done.t - lastTap.t < DOUBLE_MS && Math.hypot(done.x - lastTap.x, done.y - lastTap.y) < DOUBLE_GAP) {
      lastTap = null
      zoomInAt(done)
    } else lastTap = { x: done.x, y: done.y, t: now }
  }
  const onDoubleClick = (e: MouseEvent) => {
    const rect = surface.getBoundingClientRect()
    zoomInAt({ x: e.clientX - rect.left, y: e.clientY - rect.top })
  }

  surface.addEventListener('touchstart', onTapStart)
  surface.addEventListener('touchmove', onTapMove)
  surface.addEventListener('touchend', onTapEnd)
  surface.addEventListener('dblclick', onDoubleClick)
  surface.addEventListener('touchstart', onStart, { passive: false })
  surface.addEventListener('touchmove', onMove, { passive: false })
  surface.addEventListener('touchend', onEnd)
  surface.addEventListener('touchcancel', onEnd)
  return () => {
    cancelAnimationFrame(o.cameraRaf.current)
    surface.removeEventListener('touchstart', onTapStart)
    surface.removeEventListener('touchmove', onTapMove)
    surface.removeEventListener('touchend', onTapEnd)
    surface.removeEventListener('dblclick', onDoubleClick)
    surface.removeEventListener('touchstart', onStart)
    surface.removeEventListener('touchmove', onMove)
    surface.removeEventListener('touchend', onEnd)
    surface.removeEventListener('touchcancel', onEnd)
  }
}

type BarProps = { map: maplibregl.Map; variant: VariantKey; setVariant: (v: VariantKey) => void; readout: Readout; flat: boolean; reduced: boolean }
function Bar({ map, variant, setVariant, readout, flat }: BarProps) {
  const [open, setOpen] = useState(false)
  const [, rerender] = useState(0)
  const [camera, setCamera] = useState({ pitch: map.getPitch(), bearing: map.getBearing(), zoom: map.getZoom() })
  useEffect(() => {
    let raf = 0
    const onMove = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        setCamera({ pitch: map.getPitch(), bearing: map.getBearing(), zoom: map.getZoom() })
      })
    }
    map.on('move', onMove)
    return () => { map.off('move', onMove); cancelAnimationFrame(raf) }
  }, [map])

  const index = VARIANTS.findIndex((v) => v.key === variant)
  const go = (step: number) => {
    const next = VARIANTS[(index + step + VARIANTS.length) % VARIANTS.length].key
    writeParam('gesture', next)
    setVariant(next)
  }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement | null)?.closest('input, textarea, [contenteditable]')) return
      if (e.key === 'ArrowLeft') go(-1)
      if (e.key === 'ArrowRight') go(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })
  return (
    <div className="gproto">
      {open && (
        <div className="gproto-knobs">
          {KNOBS.map((k) => (
            <label key={k.key}>
              <span>{k.label}: <b>{tuning[k.key]}{k.unit}</b> <i>(default {k.value})</i></span>
              <input type="range" min={k.min} max={k.max} step={k.step} value={tuning[k.key]}
                onChange={(e) => { tuning[k.key] = Number(e.target.value); writeParam(k.key, e.target.value); rerender((n) => n + 1) }} />
            </label>
          ))}
        </div>
      )}
      <div className="gproto-state">
        <b>{readout.mode}</b> · {readout.why}
        <br />pitch {camera.pitch.toFixed(0)}° · bearing {camera.bearing.toFixed(0)}° · zoom {camera.zoom.toFixed(2)}{flat ? ' · flat' : ''}
      </div>
      <div className="gproto-row">
        <button type="button" onClick={() => go(-1)} aria-label="Previous variant">‹</button>
        <span className="gproto-label">{variant} ({VARIANTS[index].name})</span>
        <button type="button" onClick={() => go(1)} aria-label="Next variant">›</button>
        <button type="button" onClick={() => setOpen(!open)} aria-pressed={open} aria-label="Thresholds">⚙</button>
      </div>
    </div>
  )
}
