import { Icon, type IconName } from '../../shared/brand'
import type { FacilityState } from '../../shared/types'

type StateValue = FacilityState['condition'] | FacilityState['presence']
type Props =
  /** For a group, not working means some were found not working, not all of them. */
  | { label: 'Condition'; value: FacilityState['condition']; group?: boolean }
  | { label: 'Presence'; value: FacilityState['presence']; group?: never }

const groupLabels: Partial<Record<StateValue, string>> = {
  working: 'All working',
  'not-working': 'Some not working',
}

const labels: Record<StateValue, string> = {
  unknown: 'Unknown',
  working: 'Working',
  partial: 'Partly available',
  'not-working': 'Not working',
  present: 'Present',
  absent: 'Absent',
}

const icons: Record<StateValue, IconName> = {
  unknown: 'unknown',
  working: 'working',
  partial: 'partial',
  'not-working': 'notWorking',
  present: 'present',
  absent: 'absent',
}

export function StatusLabel({ label, value, group = false }: Props) {
  const text = (group && groupLabels[value]) || labels[value]
  return (
    <div className={`place-state place-state--${value}`} aria-label={`${label}: ${text}`}>
      <span className="place-state-icon"><Icon name={icons[value]} size={21} /></span>
      <span><small>{label}</small><strong>{text}</strong></span>
    </div>
  )
}
