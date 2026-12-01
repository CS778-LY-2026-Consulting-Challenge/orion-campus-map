// PROTOTYPE (#120): product-style screen parts shared by variants D and E, so
// the two only differ in how the 3D floor is drawn (MapLibre vs Three.js).
// States and update times are made up for the demo.
import { useMemo, useState } from 'react'
import { FLOORS, KIND_COLOUR, ROOMS, type FloorName, type Room, type RoomKind } from './data'

export const BRAND = '#1f4e79'
const INK = '#13263a'
const MUTED = '#5b6f82'

export const BUILDING_NAME = 'Prototype Hall'

const KIND_LABEL: Record<RoomKind, string> = {
  teaching: 'Teaching',
  lab: 'Lab',
  study: 'Study',
  toilet: 'Toilets',
  lift: 'Lift',
  stairs: 'Stairs',
  corridor: 'Corridor',
}

const KIND_SHORT: Record<RoomKind, string> = {
  teaching: 'T',
  lab: 'L',
  study: 'S',
  toilet: 'WC',
  lift: '⇅',
  stairs: '≡',
  corridor: '',
}

export type RoomState = 'working' | 'not-working' | 'unknown'

// Deterministic fake states so every reload shows the same demo.
export function mockState(room: Room): { state: RoomState; minutesAgo: number | null } {
  if (room.kind === 'corridor') return { state: 'unknown', minutesAgo: null }
  if (room.id % 7 === 0) return { state: 'not-working', minutesAgo: (room.id * 3) % 40 + 4 }
  if (room.id % 3 === 0) return { state: 'unknown', minutesAgo: null }
  return { state: 'working', minutesAgo: (room.id * 11) % 90 + 2 }
}

const STATE_STYLE: Record<RoomState, { label: string; bg: string; fg: string }> = {
  working: { label: 'Working', bg: '#e3f5e8', fg: '#1d6b35' },
  'not-working': { label: 'Not working', bg: '#fde8e8', fg: '#a3242a' },
  unknown: { label: 'Unknown', bg: '#eef1f4', fg: '#4d5d6c' },
}

const FACILITIES: Record<RoomKind, string[]> = {
  teaching: ['Projector', 'Whiteboard', 'Power outlets'],
  lab: ['Computers', 'Printer', 'Power outlets'],
  study: ['Quiet', 'Power outlets', 'Wi-Fi'],
  toilet: ['Accessible cubicle', 'Baby change'],
  lift: ['Step-free access'],
  stairs: [],
  corridor: [],
}

export function roomById(id: number | null): Room | null {
  return id === null ? null : ROOMS.find((r) => r.id === id) ?? null
}

export function toSelected(room: Room | null) {
  return room ? { id: room.id, code: room.code, name: room.name, kind: room.kind, floor: room.floor } : null
}

const card: React.CSSProperties = {
  background: '#ffffff',
  borderRadius: 14,
  boxShadow: '0 4px 18px rgba(19, 38, 58, 0.14)',
}

export function KindBadge({ kind, size = 26 }: { kind: RoomKind; size?: number }) {
  return (
    <span
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        borderRadius: size / 3,
        background: KIND_COLOUR[kind],
        color: '#ffffff',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: size * 0.42,
        fontWeight: 800,
        flex: 'none',
      }}
    >
      {KIND_SHORT[kind]}
    </span>
  )
}

export function StateChip({ room }: { room: Room }) {
  const { state, minutesAgo } = mockState(room)
  const s = STATE_STYLE[state]
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
      <span style={{ background: s.bg, color: s.fg, borderRadius: 999, padding: '3px 10px', fontSize: 13, fontWeight: 700 }}>
        {state === 'working' ? '● ' : state === 'not-working' ? '✕ ' : '? '}
        {s.label}
      </span>
      <span style={{ color: MUTED, fontSize: 12 }}>{minutesAgo === null ? 'No reports yet' : `Last updated ${minutesAgo} min ago`}</span>
    </span>
  )
}

export function TopBar({ onPick }: { onPick: (room: Room) => void }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const results = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/[\s-]/g, '')
    if (!q) return []
    return ROOMS.filter((r) => r.code && (r.code.toLowerCase().includes(q) || r.name.toLowerCase().replace(/\s/g, '').includes(q))).slice(0, 6)
  }, [query])

  return (
    <div style={{ position: 'absolute', top: 12, left: 12, right: 12, zIndex: 2, display: 'flex', flexDirection: 'column', gap: 8, pointerEvents: 'none' }}>
      <div style={{ ...card, display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', pointerEvents: 'auto', maxWidth: 520 }}>
        <span aria-hidden="true" style={{ width: 34, height: 34, borderRadius: 10, background: BRAND, color: '#fff', display: 'grid', placeItems: 'center', fontWeight: 800 }}>
          O
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontWeight: 800, color: INK, fontSize: 15, lineHeight: 1.2 }}>{BUILDING_NAME}</div>
          <div style={{ color: MUTED, fontSize: 12 }}>Made-up building · 3 floors</div>
        </div>
      </div>
      <div style={{ position: 'relative', pointerEvents: 'auto', maxWidth: 520 }}>
        <input
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search a room code or name, e.g. P104"
          aria-label="Search rooms"
          style={{ ...card, width: '100%', boxSizing: 'border-box', border: '1px solid #d4dde6', padding: '11px 14px', fontSize: 15, color: INK, outline: 'none' }}
        />
        {open && results.length > 0 && (
          <ul style={{ ...card, listStyle: 'none', margin: '6px 0 0', padding: 6, position: 'absolute', left: 0, right: 0 }}>
            {results.map((r) => (
              <li key={r.id}>
                <button
                  onClick={() => {
                    onPick(r)
                    setQuery('')
                    setOpen(false)
                  }}
                  style={{ all: 'unset', boxSizing: 'border-box', width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '8px 8px', borderRadius: 8, cursor: 'pointer' }}
                >
                  <KindBadge kind={r.kind} size={24} />
                  <span style={{ fontWeight: 700, color: INK }}>{r.code}</span>
                  <span style={{ color: MUTED, fontSize: 14 }}>{r.name}</span>
                  <span style={{ marginLeft: 'auto', color: MUTED, fontSize: 12 }}>Level {r.floor}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export function FloorPicker({ floor, onChange }: { floor: FloorName; onChange: (f: FloorName) => void }) {
  return (
    <div role="tablist" aria-label="Floor" style={{ ...card, display: 'flex', flexDirection: 'column-reverse', padding: 4, gap: 2 }}>
      {FLOORS.map((f) => (
        <button
          key={f}
          role="tab"
          aria-selected={f === floor}
          aria-label={`Level ${f}`}
          onClick={() => onChange(f)}
          style={{
            all: 'unset',
            width: 42,
            height: 42,
            borderRadius: 10,
            display: 'grid',
            placeItems: 'center',
            fontWeight: 800,
            fontSize: 16,
            cursor: 'pointer',
            background: f === floor ? BRAND : 'transparent',
            color: f === floor ? '#ffffff' : INK,
          }}
        >
          {f}
        </button>
      ))}
    </div>
  )
}

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      aria-label={label}
      title={label}
      onClick={onClick}
      style={{ all: 'unset', width: 42, height: 42, display: 'grid', placeItems: 'center', cursor: 'pointer', color: INK, fontSize: 18, fontWeight: 700 }}
    >
      {children}
    </button>
  )
}

export function ViewControls({
  bearing,
  is3d,
  onRotate,
  onReset,
  onToggle3d,
}: {
  bearing: number
  is3d: boolean
  onRotate: (deg: number) => void
  onReset: () => void
  onToggle3d: () => void
}) {
  return (
    <div style={{ ...card, display: 'flex', flexDirection: 'column', padding: 2 }}>
      <IconButton label="Rotate left" onClick={() => onRotate(-45)}>
        ⟲
      </IconButton>
      <IconButton label="Reset view" onClick={onReset}>
        <span style={{ display: 'inline-block', transform: `rotate(${-bearing}deg)`, color: '#c0392b' }}>▲</span>
      </IconButton>
      <IconButton label="Rotate right" onClick={() => onRotate(45)}>
        ⟳
      </IconButton>
      <div style={{ height: 1, background: '#e3e9ef', margin: '2px 6px' }} />
      <IconButton label={is3d ? 'Switch to 2D' : 'Switch to 3D'} onClick={onToggle3d}>
        <span style={{ fontSize: 13, fontWeight: 800 }}>{is3d ? '2D' : '3D'}</span>
      </IconButton>
    </div>
  )
}

export function Legend() {
  const kinds: RoomKind[] = ['teaching', 'lab', 'study', 'toilet', 'lift', 'stairs']
  return (
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
      {kinds.map((k) => (
        <span key={k} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#f3f6f9', borderRadius: 999, padding: '4px 10px 4px 5px', fontSize: 12, color: INK }}>
          <KindBadge kind={k} size={18} />
          {KIND_LABEL[k]}
        </span>
      ))}
    </div>
  )
}

export function RoomSheet({ room, floor, onClose }: { room: Room | null; floor: FloorName; onClose: () => void }) {
  return (
    <div
      style={{
        ...card,
        position: 'absolute',
        left: 12,
        right: 12,
        bottom: 64,
        zIndex: 2,
        padding: '14px 16px',
        maxWidth: 520,
        borderRadius: 18,
      }}
    >
      {room ? (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <KindBadge kind={room.kind} size={40} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 20, fontWeight: 800, color: INK, lineHeight: 1.1 }}>{room.code}</div>
              <div style={{ color: MUTED, fontSize: 14 }}>
                {room.name} · Level {room.floor}
              </div>
            </div>
            <button aria-label="Close" onClick={onClose} style={{ all: 'unset', cursor: 'pointer', width: 32, height: 32, borderRadius: 16, background: '#f0f3f6', display: 'grid', placeItems: 'center', color: MUTED }}>
              ✕
            </button>
          </div>
          <div style={{ marginTop: 10 }}>
            <StateChip room={room} />
          </div>
          {FACILITIES[room.kind].length > 0 && (
            <div style={{ marginTop: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {FACILITIES[room.kind].map((f) => (
                <span key={f} style={{ border: '1px solid #dbe3ea', borderRadius: 8, padding: '3px 8px', fontSize: 12, color: INK }}>
                  {f}
                </span>
              ))}
            </div>
          )}
          <button
            disabled
            title="Updating comes in Stage 2"
            style={{ marginTop: 12, width: '100%', padding: '10px 0', borderRadius: 10, border: 'none', background: '#dfe7ef', color: '#7a8b9b', fontWeight: 700, fontSize: 14 }}
          >
            Update state (Stage 2)
          </button>
        </div>
      ) : (
        <div>
          <div style={{ fontWeight: 700, color: INK, marginBottom: 8 }}>
            Level {floor} · tap a room to see its details
          </div>
          <Legend />
        </div>
      )}
    </div>
  )
}

// Shell shared by D and E: full screen, 3D underneath, controls on top.
export function ProductShell({
  children,
  floor,
  onFloor,
  room,
  onCloseRoom,
  onPick,
  controls,
}: {
  children: React.ReactNode
  floor: FloorName
  onFloor: (f: FloorName) => void
  room: Room | null
  onCloseRoom: () => void
  onPick: (room: Room) => void
  controls: React.ReactNode
}) {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: '#eaf0f5', fontFamily: 'system-ui, -apple-system, Segoe UI, sans-serif', overflow: 'hidden' }}>
      {children}
      <TopBar onPick={onPick} />
      <div style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', zIndex: 2, display: 'flex', flexDirection: 'column', gap: 10 }}>
        <FloorPicker floor={floor} onChange={onFloor} />
        {controls}
      </div>
      <RoomSheet room={room} floor={floor} onClose={onCloseRoom} />
    </div>
  )
}
