import { Icon } from '../../shared/brand'
import { savedPlaces, useSavedPlaces, type SavedPlace } from './savedPlaces'
import './saved.css'

/**
 * Save or unsave a building, room or facility in one tap (#341). A screen
 * reader hears "Save, toggle button, pressed" once it is saved.
 */
export function SaveToggle({ place, className = '' }: { place: SavedPlace; className?: string }) {
  const saved = useSavedPlaces().some((other) => other.kind === place.kind && other.id === place.id)
  return (
    <button type="button" className={`save-toggle${saved ? ' is-saved' : ''} ${className}`.trim()} aria-pressed={saved}
      title={saved ? `Saved. Tap to remove ${place.name} from Saved places` : `Save ${place.name} to Saved places`}
      onClick={() => savedPlaces().toggle(place)}>
      <Icon name="bookmark" size={18} /><span>{saved ? 'Saved' : 'Save'}</span>
    </button>
  )
}
