import { Icon, type IconName } from '../../shared/brand'
import type { FacilityType } from '../../shared/types'

const types: { id: FacilityType; label: string; icon: IconName }[] = [
  { id: 'water', label: 'Water', icon: 'water' },
  { id: 'microwave', label: 'Microwave', icon: 'microwave' },
  { id: 'study', label: 'Study space', icon: 'study' },
  { id: 'toilet', label: 'Toilet', icon: 'toilet' },
]

type Props = {
  selected: FacilityType | null
  onSelect: (type: FacilityType | null) => void
  onAsk: () => void
}

export function FacilityTypeChips({ selected, onSelect, onAsk }: Props) {
  return (
    <div className="app-category-chips" role="group" aria-label="Facility types">
      <button type="button" className="app-ask-chip" onClick={onAsk}>
        <Icon name="star" size={17} />Ask Map
      </button>
      {types.map(({ id, label, icon }) => (
        <button key={id} type="button" className={selected === id ? 'is-active' : ''}
          data-type={id} aria-pressed={selected === id}
          onClick={() => onSelect(selected === id ? null : id)}>
          <Icon name={icon} size={17} />{label}
        </button>
      ))}
    </div>
  )
}
