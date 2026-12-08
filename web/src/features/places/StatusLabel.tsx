import { Icon, type IconName } from '../../shared/brand'
import type { FacilityState } from '../../shared/types'

type StateValue = FacilityState['condition'] | FacilityState['presence']
type Props =
  | { label: 'Condition'; value: FacilityState['condition'] }
  | { label: 'Presence'; value: FacilityState['presence'] }

const labels: Record<StateValue, string> = {
  unknown: 'Unknown',
  working: 'Working',
  'not-working': 'Not working',
  present: 'Present',
  absent: 'Absent',
}

const icons: Record<StateValue, IconName> = {
  unknown: 'unknown',
  working: 'working',
  'not-working': 'notWorking',
  present: 'present',
  absent: 'absent',
}

export function StatusLabel({ label, value }: Props) {
  return (
    <div className={`place-state place-state--${value}`} aria-label={`${label}: ${labels[value]}`}>
      <span className="place-state-icon"><Icon name={icons[value]} size={21} /></span>
      <span><small>{label}</small><strong>{labels[value]}</strong></span>
    </div>
  )
}
