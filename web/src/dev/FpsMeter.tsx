// A frame-rate readout for checking performance on phones (#124). Shown only
// when the address has `?fps`. Collapsed it is a small pill; tap it for the
// details, and close it until the page reloads.
import { useEffect, useState } from 'react'
import { drawStats } from '../map/floor3d/diorama/frames'
import './fps.css'

/** `scene` is what the 3D view drew in its last frame, when one is open. */
type Stats = { fps: number; avgMs: number; worstMs: number; slow: number; scene: { calls: number; triangles: number } | null }

/** Frame statistics over the last two seconds, updated twice a second. */
function useFrameStats(): Stats {
  const [stats, setStats] = useState<Stats>({ fps: 0, avgMs: 0, worstMs: 0, slow: 0, scene: null })
  useEffect(() => {
    let raf = 0
    let last = performance.now()
    let shown = last
    const frames: { at: number; ms: number }[] = []
    const tick = (now: number) => {
      frames.push({ at: now, ms: now - last })
      last = now
      while (frames.length && frames[0].at < now - 2000) frames.shift()
      if (now - shown > 500 && frames.length > 1) {
        shown = now
        const total = frames.reduce((sum, f) => sum + f.ms, 0)
        setStats({
          fps: Math.round((frames.length * 1000) / total),
          avgMs: total / frames.length,
          worstMs: Math.max(...frames.map((f) => f.ms)),
          slow: frames.filter((f) => f.ms > 50).length,
          scene: drawStats.current,
        })
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])
  return stats
}

export function FpsMeter() {
  const [open, setOpen] = useState(false)
  const [closed, setClosed] = useState(false)
  const stats = useFrameStats()
  if (closed) return null
  const level = stats.fps >= 50 ? 'good' : stats.fps >= 30 ? 'fair' : 'poor'
  return (
    <div className={`fps fps-${level}`} role="status">
      <button type="button" className="fps-pill" onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`${stats.fps} frames per second. ${open ? 'Hide' : 'Show'} details`}>
        {stats.fps} fps
      </button>
      {open && (
        <div className="fps-details">
          <dl>
            <dt>Average frame</dt><dd>{stats.avgMs.toFixed(1)} ms</dd>
            <dt>Slowest frame</dt><dd>{Math.round(stats.worstMs)} ms</dd>
            <dt>Frames over 50 ms</dt><dd>{stats.slow}</dd>
            <dt>Pixel ratio</dt><dd>{window.devicePixelRatio}</dd>
            {stats.scene && (
              <>
                <dt>3D draw calls</dt><dd>{stats.scene.calls}</dd>
                <dt>3D triangles</dt><dd>{(stats.scene.triangles / 1e6).toFixed(2)}M</dd>
              </>
            )}
          </dl>
          <p>Last 2 seconds</p>
          <button type="button" className="fps-close" onClick={() => setClosed(true)}>Close until reload</button>
        </div>
      )}
    </div>
  )
}
