// PROTOTYPE (#120) variant D: screen parts for the stacked-floor building view.
// Light panels, the same family as the other variants. Orange marks the floor
// or room you are on; green, red and grey are facility states only.
import { useMemo, useRef, useState } from 'react'
import { BASIC_TYPES, FACILITIES, FACILITY_LABEL, KIND_LABEL, LEVELS, ROOMS, TILE, floorProgress, roomDetails, type Facility, type FacilityType, type Room, type State } from './model'

export const T = {
  bg: '#e9eef3',
  panel: 'rgba(255, 255, 255, 0.96)',
  raised: '#eef2f6',
  line: '#dde4eb',
  ink: '#13263a',
  muted: '#5b6f82',
  lamp: '#ff7a45',
  lampInk: '#ffffff',
  moon: '#1f4e79',
}
export const ACCENT = T.lamp
export const UI_FONT = "system-ui, -apple-system, 'Segoe UI', sans-serif"
const SIGN_FONT = UI_FONT

export const STATE: Record<State, { label: string; color: string }> = {
  working: { label: 'Working', color: '#16a34a' },
  'not-working': { label: 'Out of order', color: '#dc2626' },
  unknown: { label: 'Not checked yet', color: '#7b8794' },
}

const panel: React.CSSProperties = {
  background: T.panel,
  border: `1px solid ${T.line}`,
  borderRadius: 14,
  boxShadow: '0 6px 24px rgba(19, 38, 58, 0.14)',
  backdropFilter: 'blur(6px)',
  WebkitBackdropFilter: 'blur(6px)',
  color: T.ink,
}

export function Icon({ type, size = 18 }: { type: FacilityType; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }
  switch (type) {
    case 'water':
      return <svg {...common}><path d="M12 3c3 4.2 6 7.6 6 11a6 6 0 0 1-12 0c0-3.4 3-6.8 6-11z" /><path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5" /></svg>
    case 'microwave':
      return <svg {...common}><rect x="3" y="5.5" width="18" height="13" rx="2" /><rect x="5.5" y="8" width="9.5" height="8" rx="1" /><path d="M18 9v.01M18 12.5V15" /></svg>
    case 'toilet':
      return <svg {...common}><circle cx="8" cy="5" r="1.6" /><path d="M6 9h4l-.5 5.5H8.6L8 20M8 14.5 7.4 20" /><circle cx="16" cy="5" r="1.6" /><path d="M14 9h4l1 6h-1.6L17 20h-2l-.4-5H13z" /></svg>
    case 'study':
      return <svg {...common}><path d="M3 6.5c3-1.2 6-1 9 1 3-2 6-2.2 9-1v12c-3-1.2-6-1-9 1-3-2-6-2.2-9-1z" /><path d="M12 7.5v12" /></svg>
    case 'printer':
      return <svg {...common}><path d="M7 8V3.5h10V8" /><rect x="3" y="8" width="18" height="8" rx="2" /><rect x="7" y="13" width="10" height="7.5" rx="1" /></svg>
  }
}

// Four short bars, one per basic type (water, microwave, toilet, study): lit
// when that type's state on the floor is known. Replaces a star rating, which
// would read as a quality score.
function BasicsMeter({ floor, on }: { floor: number; on: boolean }) {
  const prog = floorProgress(floor)
  const known = prog.filter((p) => p.known).length
  return (
    <span title={`Basics known on this level: ${known} of 4 (water, microwave, toilet, study)`} style={{ display: 'inline-flex', gap: 2 }}>
      {prog.map((p) => (
        <span key={p.type} style={{ width: 5, height: 12, borderRadius: 1.5,
          background: p.known ? (on ? T.lampInk : T.moon) : 'transparent',
          border: `1.5px solid ${on ? 'rgba(255,255,255,0.8)' : 'rgba(31,78,121,0.45)'}`, boxSizing: 'border-box' }} />
      ))}
    </span>
  )
}

const roomOf = (f: Facility) => ROOMS.find((r) => r.id === f.roomId)
const norm = (s: string) => s.toLowerCase().replace(/\s/g, '')

export function TopBar({ floor, onBack, onPick }: { floor: number | null; onBack: () => void; onPick: (r: { room?: Room; facility?: Facility }) => void }) {
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const results = useMemo((): { room?: Room; facility?: Facility }[] => {
    const s = norm(q)
    if (!s) return []
    const rooms = ROOMS.filter((r) => r.code && (norm(r.code).includes(s) || norm(r.name).includes(s))).slice(0, 5).map((room) => ({ room }))
    const facs = FACILITIES.filter((f) => norm(FACILITY_LABEL[f.type]).includes(s)).slice(0, 5).map((facility) => ({ facility }))
    return [...facs, ...rooms].slice(0, 7)
  }, [q])
  return (
    <div style={{ ...panel, position: 'absolute', top: 12, left: 12, right: 12, zIndex: 3, maxWidth: 400, padding: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px 8px' }}>
        {floor !== null ? (
          <>
            <button className="d-btn" onClick={onBack} aria-label="Back to all levels" title="Back to all levels (Esc)"
              style={{ all: 'unset', cursor: 'pointer', width: 36, height: 36, borderRadius: 10, background: T.raised, display: 'grid', placeItems: 'center', color: T.ink }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
            </button>
            <span style={{ fontFamily: SIGN_FONT, fontWeight: 900, fontSize: 26, lineHeight: 1, color: T.lamp, minWidth: 22, textAlign: 'center' }}>{LEVELS[floor].name}</span>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontFamily: SIGN_FONT, fontWeight: 800, fontSize: 16, lineHeight: 1.1 }}>{LEVELS[floor].title}</div>
              <div style={{ color: T.muted, fontSize: 13 }}>Tap a room or a facility to check it</div>
            </div>
          </>
        ) : (
          <div style={{ minWidth: 0 }}>
            <div style={{ fontFamily: SIGN_FONT, fontWeight: 800, fontSize: 19, lineHeight: 1.05, letterSpacing: 0.2 }}>Orion Hall</div>
            <div style={{ color: T.muted, fontSize: 13 }}>Seven levels. Demo building with made-up data.</div>
          </div>
        )}
      </div>
      <div style={{ position: 'relative', borderTop: `1px solid ${T.line}` }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={T.muted} strokeWidth="2" strokeLinecap="round" aria-hidden="true" style={{ position: 'absolute', left: 14, top: 13 }}><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
        <input className="d-input" value={q} onChange={(e) => { setQ(e.target.value); setOpen(true) }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)}
          placeholder="Find a room or facility, like 304 or microwave" aria-label="Find a room or facility"
          style={{ width: '100%', boxSizing: 'border-box', background: 'transparent', border: 'none', padding: '12px 14px 12px 38px', fontSize: 15, fontFamily: UI_FONT, color: T.ink, borderRadius: '0 0 14px 14px' }} />
        {open && q.trim() !== '' && (
          <ul style={{ listStyle: 'none', margin: 0, padding: '0 6px 6px', borderTop: `1px solid ${T.line}` }}>
            {results.length === 0 && <li style={{ color: T.muted, fontSize: 14, padding: '10px 8px' }}>No room or facility matches “{q.trim()}”. Try a room number like 304.</li>}
            {results.map((r) => {
              const key = r.room ? `r${r.room.id}` : `f${r.facility!.id}`
              const floorN = r.room ? r.room.floor : r.facility!.floor
              return (
                <li key={key}>
                  <button className="d-row" onMouseDown={(e) => e.preventDefault()} onClick={() => { onPick(r); setQ(''); setOpen(false) }}
                    style={{ all: 'unset', boxSizing: 'border-box', width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '8px', marginTop: 4, borderRadius: 8, cursor: 'pointer' }}>
                    <span style={{ width: 22, display: 'grid', placeItems: 'center', color: r.facility ? STATE[r.facility.state].color : T.muted }}>
                      {r.facility ? <Icon type={r.facility.type} /> : <span style={{ width: 12, height: 12, borderRadius: 3, background: TILE[r.room!.kind] }} />}
                    </span>
                    <span style={{ fontWeight: 600 }}>{r.room ? r.room.code : FACILITY_LABEL[r.facility!.type]}</span>
                    <span style={{ color: T.muted, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.room ? r.room.name : roomOf(r.facility!)?.name}</span>
                    <span style={{ marginLeft: 'auto', fontFamily: SIGN_FONT, fontWeight: 800, fontSize: 13, color: T.moon }}>{LEVELS[floorN].name}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}

// The level list, styled like a lift panel. Hover a level to preview it, click
// to go in. On phones, drag along it to preview.
export function FloorRail({ focus, inside, onPreview, onEnter }: { focus: number | null; inside: boolean; onPreview: (f: number) => void; onEnter: (f: number) => void }) {
  const ref = useRef<HTMLDivElement>(null)
  const fromPoint = (x: number, y: number) => {
    const el = document.elementFromPoint(x, y)?.closest('[data-floor]') as HTMLElement | null
    return el && ref.current?.contains(el) ? Number(el.dataset.floor) : null
  }
  return (
    <div ref={ref} role="group" aria-label="Levels" style={{ ...panel, padding: 5, display: 'flex', flexDirection: 'column-reverse', gap: 2, touchAction: 'none', userSelect: 'none' }}
      onPointerMove={(e) => { if (e.pointerType !== 'mouse' && e.buttons && !inside) { const f = fromPoint(e.clientX, e.clientY); if (f !== null) onPreview(f) } }}>
      {LEVELS.map((lv, f) => {
        const on = f === focus
        return (
          <button key={lv.name} className="d-row" data-floor={f} aria-label={`Level ${lv.name}, ${lv.title}`} aria-pressed={on}
            title={`Go inside level ${lv.name}`}
            onMouseEnter={() => { if (!inside) onPreview(f) }}
            onClick={() => onEnter(f)}
            style={{ all: 'unset', boxSizing: 'border-box', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 10, padding: '5px 10px 5px 6px', borderRadius: 9,
              background: on ? T.lamp : 'transparent', color: on ? T.lampInk : T.ink, boxShadow: on ? '0 4px 14px rgba(255,122,69,0.35)' : 'none', transition: 'background 0.25s, box-shadow 0.25s' }}>
            <span style={{ width: 26, textAlign: 'center', fontFamily: SIGN_FONT, fontWeight: 900, fontSize: 16, lineHeight: 1.5 }}>{lv.name}</span>
            <span className="rail-title" style={{ fontSize: 13, fontWeight: on ? 600 : 500, width: 132, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', opacity: on ? 1 : 0.8 }}>{lv.title}</span>
            <BasicsMeter floor={f} on={on} />
          </button>
        )
      })}
    </div>
  )
}

function Btn({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return <button className="d-btn" aria-label={label} title={label} onClick={onClick} style={{ all: 'unset', width: 40, height: 38, display: 'grid', placeItems: 'center', cursor: 'pointer', color: T.ink, borderRadius: 9 }}>{children}</button>
}
const glyph = (d: string) => <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>

// Inside a floor: switch between the 3D view and a flat floor plan seen from
// straight above. The label names the view you switch to.
export function PlanToggle({ flat, onToggle }: { flat: boolean; onToggle: () => void }) {
  const label = flat ? 'Show the 3D view' : 'Show the floor plan'
  return (
    <button onClick={onToggle} aria-label={label} title={label}
      style={{ all: 'unset', ...panel, width: 46, height: 40, display: 'grid', placeItems: 'center', cursor: 'pointer', fontWeight: 900, fontSize: 14, color: T.lampInk, background: T.lamp, border: 'none' }}>
      {flat ? '3D' : '2D'}
    </button>
  )
}

export function ViewButtons({ bearing, onRotate, onZoom, onReset }: { bearing: number; onRotate: (d: number) => void; onZoom: (d: number) => void; onReset: () => void }) {
  return (
    <div style={{ ...panel, display: 'flex', flexDirection: 'column', padding: 3 }}>
      <Btn label="Zoom in" onClick={() => onZoom(0.6)}>{glyph('M12 5v14M5 12h14')}</Btn>
      <Btn label="Zoom out" onClick={() => onZoom(-0.6)}>{glyph('M5 12h14')}</Btn>
      <div style={{ height: 1, background: T.line, margin: '3px 6px' }} />
      <Btn label="Turn left" onClick={() => onRotate(-45)}>{glyph('M4 12a8 8 0 1 0 2.5-5.8M4 4v4.5h4.5')}</Btn>
      <Btn label="Reset view" onClick={onReset}>
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" style={{ transform: `rotate(${-bearing}deg)` }}><path d="M12 3l4 9h-8z" fill={T.lamp} /><path d="M12 21l-4-9h8z" fill={T.muted} /></svg>
      </Btn>
      <Btn label="Turn right" onClick={() => onRotate(45)}>{glyph('M20 12a8 8 0 1 1-2.5-5.8M20 4v4.5h-4.5')}</Btn>
    </div>
  )
}

const sheet: React.CSSProperties = { ...panel, position: 'absolute', left: 12, right: 12, bottom: 64, zIndex: 3, maxWidth: 400, padding: 16, borderRadius: 16 }

function basicsLine(floor: number, type: FacilityType) {
  const fs = FACILITIES.filter((f) => f.floor === floor && f.type === type)
  if (fs.length === 0) return floorProgress(floor).find((p) => p.type === type)?.known ? { text: 'None on this level', state: null } : { text: 'Not checked yet', state: 'unknown' as State }
  const bad = fs.filter((f) => f.state === 'not-working').length
  const ok = fs.filter((f) => f.state === 'working').length
  if (bad) return { text: `${bad} of ${fs.length} out of order`, state: 'not-working' as State }
  if (ok) return { text: fs.length === 1 ? 'Working' : `${ok} of ${fs.length} working`, state: 'working' as State }
  return { text: 'Not checked yet', state: 'unknown' as State }
}

export function OverviewSheet({ focus, onEnter }: { focus: number | null; onEnter: () => void }) {
  if (focus === null) {
    const counts = (['working', 'not-working', 'unknown'] as State[]).map((st) => [st, FACILITIES.filter((f) => f.state === st).length] as const)
    return (
      <div style={sheet} className="d-sheet">
        <div style={{ fontWeight: 800, fontSize: 18 }}>Orion Hall</div>
        <div style={{ color: T.muted, fontSize: 13, marginTop: 2 }}>{LEVELS.length} levels, {FACILITIES.length} tracked facilities</div>
        <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 10 }}>
          {counts.map(([st, n]) => (
            <span key={st} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 13 }}>
              <span style={{ width: 8, height: 8, borderRadius: 99, background: STATE[st].color }} />
              <span style={{ fontWeight: 700 }}>{n}</span>
              <span style={{ color: T.muted }}>{STATE[st].label.toLowerCase()}</span>
            </span>
          ))}
        </div>
        <div style={{ marginTop: 10, color: T.muted, fontSize: 12 }}>Point at or tap a floor to preview it, then click or tap it to go in.</div>
      </div>
    )
  }
  const rooms = ROOMS.filter((r) => r.floor === focus && r.code && !['store', 'lift', 'stairs', 'toilet'].includes(r.kind)).length
  return (
    <div style={sheet} className="d-sheet">
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
        <span key={focus} className="d-num" style={{ fontFamily: SIGN_FONT, fontWeight: 900, fontSize: 46, lineHeight: 0.9, color: T.lamp, minWidth: 34, }}>{LEVELS[focus].name}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontFamily: SIGN_FONT, fontWeight: 800, fontSize: 18, lineHeight: 1.05 }}>{LEVELS[focus].title}</div>
          <div style={{ color: T.muted, fontSize: 13, marginTop: 2 }}>{rooms} rooms you can use</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px 14px', marginTop: 14 }}>
        {BASIC_TYPES.map((t) => {
          const b = basicsLine(focus, t)
          return (
            <div key={t} style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <span style={{ color: b.state ? STATE[b.state].color : T.muted, display: 'grid' }}><Icon type={t} /></span>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{FACILITY_LABEL[t]}</div>
                <div style={{ fontSize: 12, color: T.muted, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{b.text}</div>
              </div>
            </div>
          )
        })}
      </div>
      <button className="d-primary" onClick={onEnter}
        style={{ all: 'unset', boxSizing: 'border-box', marginTop: 14, width: '100%', textAlign: 'center', cursor: 'pointer', padding: '11px 0', borderRadius: 11, background: T.lamp, color: T.lampInk, fontWeight: 700, fontSize: 15 }}>
        Go inside level {LEVELS[focus].name}
      </button>
      <div className="d-hint" style={{ marginTop: 8, color: T.muted, fontSize: 12, textAlign: 'center' }}>Click the floor to go in. Move to an empty area to see the whole building.</div>
    </div>
  )
}

function StateLine({ state, minutesAgo, big = false }: { state: State; minutesAgo: number | null; big?: boolean }) {
  const s = STATE[state]
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
      <span style={{ width: big ? 10 : 8, height: big ? 10 : 8, borderRadius: 99, background: s.color, boxShadow: `0 0 10px ${s.color}` }} />
      <span style={{ fontWeight: 600, fontSize: big ? 17 : 13, color: s.color }}>{s.label}</span>
      {minutesAgo !== null && <span style={{ color: T.muted, fontSize: big ? 13 : 12 }}>{minutesAgo} min ago</span>}
    </span>
  )
}

export function FloorSheet({ floor, room, facility, onClose }: { floor: number; room: Room | null; facility: Facility | null; onClose: () => void }) {
  if (facility) {
    const r = roomOf(facility)
    const s = STATE[facility.state]
    return (
      <div style={sheet} className="d-sheet">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ width: 44, height: 44, borderRadius: 12, display: 'grid', placeItems: 'center', color: s.color, background: `color-mix(in srgb, ${s.color} 14%, transparent)`, border: `1px solid color-mix(in srgb, ${s.color} 40%, transparent)` }}><Icon type={facility.type} size={24} /></span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: SIGN_FONT, fontWeight: 800, fontSize: 18, lineHeight: 1.05 }}>{facility.name}</div>
            <div style={{ color: T.muted, fontSize: 13 }}>{r?.name}{r?.code ? `, ${r.code}` : ''}</div>
          </div>
          <Close onClose={onClose} />
        </div>
        <div style={{ marginTop: 14, padding: '10px 12px', borderRadius: 10, background: T.raised }}>
          <StateLine state={facility.state} minutesAgo={facility.minutesAgo} big />
        </div>
        <button disabled style={{ marginTop: 12, width: '100%', padding: '11px 0', borderRadius: 11, border: `1px dashed ${T.line}`, background: 'transparent', color: T.muted, fontWeight: 600, fontSize: 14, fontFamily: UI_FONT }}>Report a change (comes in Stage 2)</button>
      </div>
    )
  }
  if (room) {
    const facs = FACILITIES.filter((f) => f.roomId === room.id)
    const info = roomDetails(room)
    return (
      <div style={sheet} className="d-sheet">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ width: 44, height: 44, borderRadius: 12, background: TILE[room.kind], boxShadow: 'inset 0 0 0 3px rgba(255,255,255,0.35)' }} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontFamily: SIGN_FONT, fontWeight: 800, fontSize: 19, lineHeight: 1.05 }}>{room.code || room.name}</div>
            <div style={{ color: T.muted, fontSize: 13 }}>{room.code ? `${room.name}, ` : ''}{KIND_LABEL[room.kind].toLowerCase()}, level {LEVELS[room.floor].name}</div>
          </div>
          <Close onClose={onClose} />
        </div>
        {info && (
          <>
            <div style={{ display: 'grid', gridTemplateColumns: info.seats ? '1fr 2fr' : '1fr', gap: 8, marginTop: 12 }}>
              {info.seats && <Stat label="Seats" value={`About ${info.seats}`} />}
              <Stat label="Open" value={info.hours} />
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
              {info.features.map((x) => <span key={x} style={{ fontSize: 12, fontWeight: 600, padding: '3px 9px', borderRadius: 99, background: T.raised, color: T.ink }}>{x}</span>)}
            </div>
          </>
        )}
        {facs.length > 0 ? (
          <div style={{ marginTop: 12, display: 'grid', gap: 6 }}>
            {facs.map((f) => (
              <div key={f.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 10, background: T.raised }}>
                <span style={{ color: STATE[f.state].color, display: 'grid' }}><Icon type={f.type} /></span>
                <span style={{ fontWeight: 600, fontSize: 14 }}>{FACILITY_LABEL[f.type]}</span>
                <span style={{ marginLeft: 'auto' }}><StateLine state={f.state} minutesAgo={f.minutesAgo} /></span>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ marginTop: 10, color: T.muted, fontSize: 12 }}>No tracked facilities in this room.</div>
        )}
        <div style={{ marginTop: 8, color: T.muted, fontSize: 11 }}>Demo details, made up for the prototype.</div>
      </div>
    )
  }
  const facs = FACILITIES.filter((f) => f.floor === floor)
  return (
    <div style={sheet} className="d-sheet">
      <div style={{ fontFamily: SIGN_FONT, fontWeight: 800, fontSize: 16 }}>{facs.length} facilities on this level</div>
      <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', marginTop: 8 }}>
        {(['working', 'not-working', 'unknown'] as State[]).map((s) => (
          <span key={s} style={{ display: 'inline-flex', alignItems: 'center', gap: 7, fontSize: 13 }}>
            <span style={{ width: 8, height: 8, borderRadius: 99, background: STATE[s].color, boxShadow: `0 0 8px ${STATE[s].color}` }} />
            <span style={{ fontWeight: 600 }}>{facs.filter((f) => f.state === s).length}</span>
            <span style={{ color: T.muted }}>{STATE[s].label.toLowerCase()}</span>
          </span>
        ))}
      </div>
      <div style={{ marginTop: 8, color: T.muted, fontSize: 12 }}>The light on each object shows its state. Tap one to see when it was last checked.</div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ padding: '8px 10px', borderRadius: 10, background: T.raised }}>
      <div style={{ fontSize: 11, color: T.muted }}>{label}</div>
      <div style={{ fontSize: 14, fontWeight: 700 }}>{value}</div>
    </div>
  )
}

function Close({ onClose }: { onClose: () => void }) {
  return (
    <button className="d-btn" aria-label="Close" onClick={onClose} style={{ all: 'unset', cursor: 'pointer', width: 32, height: 32, borderRadius: 16, background: T.raised, display: 'grid', placeItems: 'center', color: T.muted }}>
      {glyph('M6 6l12 12M18 6 6 18')}
    </button>
  )
}

// Focus rings, hover states and a short entrance motion for the panels.
export const TOWER_CSS = `
.d-root button:focus-visible, .d-root input:focus-visible { outline: 2px solid ${T.lamp}; outline-offset: 2px; }
.d-input { outline: none; }
.d-input::placeholder { color: ${T.muted}; opacity: 0.85; }
.d-btn:hover { background: ${T.raised} !important; }
.d-row:not([aria-pressed="true"]):hover { background: ${T.raised} !important; }
.d-primary:hover { filter: brightness(1.08); }
.d-sheet { animation: d-rise 0.32s cubic-bezier(.2,.8,.2,1); }
.d-num { animation: d-num 0.28s cubic-bezier(.2,.8,.2,1); display: inline-block; }
@keyframes d-rise { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }
@keyframes d-num { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
@media (max-width: 600px) { .rail-title, .d-hint, .d-viewbtns { display: none } .d-side { top: 150px !important; transform: none !important; } }
@media (prefers-reduced-motion: reduce) { .d-sheet, .d-num { animation: none; } }
`
