import { Icon } from '../../shared/brand'
import { facilityTypeLabels } from '../../shared/placeLabels'
import type { FacilityType } from '../../shared/types'

const types: FacilityType[] = ['water', 'microwave', 'study', 'toilet']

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
      {types.map((id) => (
        <button key={id} type="button" className={selected === id ? 'is-active' : ''}
          data-type={id} aria-pressed={selected === id}
          onClick={() => onSelect(selected === id ? null : id)}>
          <Icon name={id} size={17} />{facilityTypeLabels[id]}
        </button>
      ))}
    </div>
  )
}
