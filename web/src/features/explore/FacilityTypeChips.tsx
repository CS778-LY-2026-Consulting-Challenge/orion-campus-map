import { useEffect, useRef, useState } from 'react'
import { Icon } from '../../shared/brand'
import type { FilterChoice } from '../filter/filter'
import { ALL_FILTER_OPTIONS, type FilterOption } from '../filter/filterOptions'

type Props = {
  filter: FilterChoice
  onChange: (filter: FilterChoice) => void
  onAsk: () => void
}

const COMMON = ['room:study', 'room:toilets', 'facility:water', 'facility:microwave', 'facility:printer'] as const satisfies readonly FilterOption['id'][]
const options = [
  ...COMMON.flatMap((key) => ALL_FILTER_OPTIONS.filter((option) => option.id === key)),
  ...ALL_FILTER_OPTIONS.filter((option) => !COMMON.some((key) => key === option.id)),
]

/** One scrollable row: everyday choices first, with every other type still available. */
export function FacilityTypeChips({ filter, onChange, onAsk }: Props) {
  const track = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ previous: false, next: true })
  useEffect(() => {
    const el = track.current
    if (!el) return
    const update = () => setEdges({ previous: el.scrollLeft > 2, next: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 })
    const observer = new ResizeObserver(update)
    observer.observe(el)
    el.addEventListener('scroll', update, { passive: true })
    update()
    return () => { observer.disconnect(); el.removeEventListener('scroll', update) }
  }, [])
  const scroll = (direction: number) => {
    const el = track.current
    el?.scrollBy({ left: direction * el.clientWidth * 0.75, behavior: 'smooth' })
  }

  return <div className="app-category-chips" role="group" aria-label="Filter places"
    data-can-previous={edges.previous} data-can-next={edges.next}>
    <div ref={track} className="app-chip-track">
      <button type="button" className="app-ask-chip" onClick={onAsk}>
        <Icon name="star" size={16} />Ask Map
      </button>
      {options.map((option) => <button key={option.id} type="button"
        className={option.chosen(filter) ? 'is-active' : ''} data-type={option.icon} data-option-id={option.id}
        aria-pressed={option.chosen(filter)} onClick={() => onChange(option.toggle(filter))}>
        <Icon name={option.icon} size={16} />{option.label}
      </button>)}
    </div>
    <div className="app-chip-scroll-controls">
      <button type="button" aria-label="Previous filter types" disabled={!edges.previous} onClick={() => scroll(-1)}><Icon name="back" size={16} /></button>
      <button type="button" aria-label="More filter types" disabled={!edges.next} onClick={() => scroll(1)}><Icon name="back" size={16} className="app-chip-next" /></button>
    </div>
  </div>
}
