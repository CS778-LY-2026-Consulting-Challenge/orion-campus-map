// Time of day and weather for the 3D diorama. Each change eases in over a few
// seconds in the scene (see diorama/atmosphere.ts).
import { Icon, type IconName } from '../../shared/brand'
import type { TimeOfDay, Weather } from './diorama/atmosphere'

const TIMES: { id: TimeOfDay; label: string; icon: IconName }[] = [
  { id: 'day', label: 'Day', icon: 'sun' },
  { id: 'night', label: 'Night', icon: 'moon' },
]
const WEATHER: { id: Weather; label: string; icon: IconName }[] = [
  { id: 'clear', label: 'Clear', icon: 'sun' },
  { id: 'cloudy', label: 'Cloudy', icon: 'cloud' },
  { id: 'rain', label: 'Rain', icon: 'rain' },
  { id: 'snow', label: 'Snow', icon: 'snow' },
]

type Props = { time: TimeOfDay; weather: Weather; onTime: (time: TimeOfDay) => void; onWeather: (weather: Weather) => void }

export function SceneControls({ time, weather, onTime, onWeather }: Props) {
  return (
    <div className="b3d-scene" role="group" aria-label="Time and weather">
      <div className="b3d-segment" role="group" aria-label="Time of day">
        {TIMES.map((t) => (
          <button key={t.id} type="button" aria-pressed={time === t.id} aria-label={t.label} title={t.label} onClick={() => onTime(t.id)}>
            <Icon name={t.icon} size={16} /><span>{t.label}</span>
          </button>
        ))}
      </div>
      <div className="b3d-segment" role="group" aria-label="Weather">
        {WEATHER.map((w) => (
          <button key={w.id} type="button" aria-pressed={weather === w.id} aria-label={w.label} title={w.label} onClick={() => onWeather(w.id)}>
            <Icon name={w.icon} size={16} /><span>{w.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
