import { useState, type Ref } from 'react'
import type { CampusBuilding } from '../../map/adapter'
import { Icon, kiwiMascot } from '../../shared/brand'

type Props = {
  ref?: Ref<HTMLInputElement>
  buildings: CampusBuilding[]
  loading: boolean
  onOpenMe: () => void
}

export function SearchBar({ ref, buildings, loading, onOpenMe }: Props) {
  const [query, setQuery] = useState('')
  const [focused, setFocused] = useState(false)
  const normalized = query.trim().toLocaleLowerCase()
  const matches = normalized
    ? buildings.filter(({ name, code }) => `${name} ${code}`.toLocaleLowerCase().includes(normalized)).slice(0, 8)
    : []

  return (
    <div className="app-search">
      <div className="app-search-field">
        <img src={kiwiMascot} alt="" />
        <Icon name="search" size={19} className="app-search-symbol" />
        <input ref={ref} type="search" value={query} placeholder="Search the campus"
          aria-label="Search the campus"
          onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
          onChange={(event) => setQuery(event.target.value)} />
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
        <div className="app-search-results" id="app-search-results" role="status">
          <strong>Matching buildings</strong>
          {loading ? <p>Loading campus buildings…</p> : matches.length ? (
            <ul>{matches.map((building) => (
              <li key={building.code}>
                <Icon name="building" size={18} />
                <span>{building.name}<small>Building {building.code}</small></span>
              </li>
            ))}</ul>
          ) : <p>No building matches “{query}”.</p>}
          <small>Tap a building on the map to view its details. Room-code search is coming later.</small>
        </div>
      )}
    </div>
  )
}
