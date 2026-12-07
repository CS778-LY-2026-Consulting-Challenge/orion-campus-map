import { Icon } from '../../shared/brand'
import { facilityTypeLabels } from '../../shared/placeLabels'
import type { FacilityType } from '../../shared/types'

const types: FacilityType[] = ['water', 'microwave', 'study', 'toilet']

type Props = {
  /** Several types can be on at once (#160). */
  selected: FacilityType[]
  onToggle: (type: FacilityType) => void
  onAsk: () => void
}

export function FacilityTypeChips({ selected, onToggle, onAsk }: Props) {
  return (
    <div className="app-category-chips" role="group" aria-label="Facility types">
      <button type="button" className="app-ask-chip" onClick={onAsk}>
        <Icon name="star" size={17} />Ask Map
      </button>
      {types.map((id) => (
        <button key={id} type="button" className={selected.includes(id) ? 'is-active' : ''}
          data-type={id} aria-pressed={selected.includes(id)}
          onClick={() => onToggle(id)}>
          <Icon name={id} size={17} />{facilityTypeLabels[id]}
        </button>
      ))}
    </div>
  )
}
