import { Icon, kiwiMascot } from '../shared/brand'
import './building-transition.css'

type Props = {
  failed: boolean
  revealing: boolean
  onBack: () => void
}

export function BuildingTransition({ failed, revealing, onBack }: Props) {
  return (
    <section className={`building-transition${revealing ? ' is-revealing' : ''}`} inert={revealing}
      role="dialog" aria-modal="true" aria-labelledby="building-transition-title"
      onKeyDown={(event) => {
        event.stopPropagation()
        if (event.key === 'Escape') onBack()
      }}>
      <div className="building-transition-card">
        <div className={`building-transition-kiwi${failed ? '' : ' is-waiting'}`}>
          <img src={kiwiMascot} alt="" />
        </div>
        <div role={failed ? 'alert' : 'status'}>
          <h1 id="building-transition-title">{failed ? 'The building could not be loaded.' : 'Just a moment…'}</h1>
          <p>{failed ? 'Check your connection and try again.' : 'Getting the 3D floors ready.'}</p>
        </div>
        {!failed && <div className="building-transition-dots" aria-hidden="true"><span /><span /><span /></div>}
        <button type="button" className="building-transition-back" onClick={onBack} autoFocus>
          <Icon name="back" size={18} /> Back to the campus map
        </button>
      </div>
    </section>
  )
}
