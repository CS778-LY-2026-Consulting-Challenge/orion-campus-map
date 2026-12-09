import { useState, type Ref } from 'react'
import type { CampusBuilding } from '../../map/adapter'
import { Icon, kiwiMascot } from '../../shared/brand'
import type { BuildingData } from '../../shared/types'
import { placeName } from '../filter/filter'
import { looksLikeRoomCode, searchRooms } from './roomSearch'

type Props = {
  ref?: Ref<HTMLInputElement>
  buildings: CampusBuilding[]
  loading: boolean
  onOpenMe: () => void
  /** The pilot building's rooms, for room-code search (#159); null while they load. */
  pilot: BuildingData | null
  pilotFailed: boolean
  /** Open a room's floor in 3D with the room selected. */
  onOpenRoom: (roomId: string) => void
  onOpenBuilding: (code: string) => void
}

export function SearchBar({ ref, buildings, loading, onOpenMe, pilot, pilotFailed, onOpenRoom, onOpenBuilding }: Props) {
  const [query, setQuery] = useState('')
  const [focused, setFocused] = useState(false)
  const normalized = query.trim().toLocaleLowerCase()
  const matches = normalized
    ? buildings.filter(({ name, code }) => `${name} ${code}`.toLocaleLowerCase().includes(normalized)).slice(0, 8)
    : []
  const roomSearch = looksLikeRoomCode(normalized)
  const rooms = pilot && roomSearch ? searchRooms(pilot, normalized) : []
  // A code like "303" may be a building: say "no room" only when nothing else matches.
  const showRooms = roomSearch && (rooms.length > 0 || !pilot || matches.length === 0)
  const openRoom = (roomId: string) => {
    setFocused(false)
    onOpenRoom(roomId)
  }
  const openBuilding = (code: string) => {
    setFocused(false)
    onOpenBuilding(code)
  }

  return (
    // Focus can move from the field to a room result without closing the results.
    <div className="app-search"
      onFocus={() => setFocused(true)}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && focused && normalized) {
          event.preventDefault()
          event.stopPropagation()
          event.currentTarget.querySelector('input')?.focus()
          setFocused(false)
        }
      }}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}>
      <div className="app-search-field">
        <img src={kiwiMascot} alt="" />
        <Icon name="search" size={19} className="app-search-symbol" />
        <input ref={ref} type="search" value={query} placeholder="Search the campus"
          aria-label="Search the campus"
          onChange={(event) => { setQuery(event.target.value); setFocused(true) }}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
            // A building code wins over the same digits used as a local room code.
            const exactBuilding = matches.find(building => building.code.toLocaleLowerCase() === normalized)
            if (exactBuilding || (!rooms[0]?.exact && matches[0])) {
              event.preventDefault()
              openBuilding((exactBuilding ?? matches[0]).code)
            } else if (rooms[0]?.exact) {
              event.preventDefault()
              openRoom(rooms[0].room.id)
            }
          }} />
        {query ? (
          <button type="button" className="app-search-clear" aria-label="Clear search"
            onClick={() => { setQuery(''); setFocused(false) }}>
            <Icon name="close" size={18} />
          </button>
        ) : (
          <button type="button" className="app-search-me" aria-label="Open Me" onClick={onOpenMe}>
            <Icon name="me" size={18} />
          </button>
        )}
      </div>
      {focused && normalized && (
        // Pressing a result keeps the focus, so Safari does not close the results first.
        <div className="app-search-results" id="app-search-results" role="status" onMouseDown={(event) => event.preventDefault()}>
          {showRooms && (
            <>
              <strong>Matching rooms{pilot ? ` in ${pilot.building.name}` : ''}</strong>
              {!pilot ? <p>{pilotFailed ? 'Rooms could not be loaded. Check your connection and reload the page.' : 'Loading rooms…'}</p> : rooms.length ? (
                <ul>{rooms.map(({ room, floorName }) => (
                  <li key={room.id}>
                    <button type="button" className="app-search-room" onClick={() => openRoom(room.id)}>
                      <Icon name="floors" size={18} />
                      <span>{room.code}<small>{placeName(room)} · Floor {floorName}</small></span>
                    </button>
                  </li>
                ))}</ul>
              ) : <p>No room matches “{query}”.</p>}
            </>
          )}
          {(!showRooms || matches.length > 0) && <strong>Matching buildings</strong>}
          {loading ? <p>Loading campus buildings…</p> : matches.length ? (
            <ul>{matches.map((building) => (
              <li key={building.code}>
                <button type="button" className="app-search-place" onClick={() => openBuilding(building.code)}>
                  <Icon name="building" size={18} />
                  <span>{building.name}<small>Building {building.code}</small></span>
                </button>
              </li>
            ))}</ul>
          ) : !showRooms && <p>No building matches “{query}”.</p>}
          <small>Select a building to locate it and view its details. Room codes work in {pilot?.building.name ?? 'the pilot building'}.</small>
        </div>
      )}
    </div>
  )
}
