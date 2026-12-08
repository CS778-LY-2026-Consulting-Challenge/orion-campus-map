import { Icon } from '../../shared/brand'
import type { FilterChoice } from '../filter/filter'
import { FILTER_OPTION_GROUPS } from '../filter/filterOptions'

type Props = {
  /** Several rooms and facility types can be on at once (#160). */
  filter: FilterChoice
  onChange: (filter: FilterChoice) => void
  onAsk: () => void
}

/** The filter's choices as chips on the home screen: rooms from the map data, then facilities students report. */
export function FacilityTypeChips({ filter, onChange, onAsk }: Props) {
  return (
    <div className="app-category-chips" role="group" aria-label="Filter places">
      <button type="button" className="app-ask-chip" onClick={onAsk}>
        <Icon name="star" size={17} />Ask Map
      </button>
      {FILTER_OPTION_GROUPS.map((group) => (
        <div key={group.key} className="app-category-group" role="group" aria-label={group.title}>
          {group.options.map((option) => (
            <button key={option.key} type="button" className={option.chosen(filter) ? 'is-active' : ''}
              data-type={option.key} aria-pressed={option.chosen(filter)}
              onClick={() => onChange(option.toggle(filter))}>
              <Icon name={option.key} size={17} />{option.label}
            </button>
          ))}
        </div>
      ))}
    </div>
  )
}
