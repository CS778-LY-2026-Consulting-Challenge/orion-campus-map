import { useEffect, type CSSProperties } from 'react'
import { Icon } from '../../shared/brand'
import './contribution-celebration.css'

const particles = Array.from({ length: 18 }, (_, index) => {
  const angle = ((index * 137.5) % 360) * Math.PI / 180
  const distance = 65 + (index % 4) * 17
  return {
    '--x': `${Math.cos(angle) * distance}px`,
    '--y': `${Math.sin(angle) * distance - 28}px`,
    '--turn': `${index % 2 ? 160 : -120}deg`,
    '--delay': `${index % 3 * 35}ms`,
  } as CSSProperties
})

type Props = { kind: 'added' | 'updated'; onDone: () => void }

/** One local brand moment after a confirmed save. It never blocks input or claims a reward. */
export function ContributionCelebration({ kind, onDone }: Props) {
  useEffect(() => {
    const timer = window.setTimeout(onDone, 2400)
    return () => window.clearTimeout(timer)
  }, [onDone])

  return (
    <div className="contribution-celebration">
      <div className="contribution-sparkles" aria-hidden="true">
        {particles.map((style, index) => <span key={index} className={`contribution-particle contribution-particle--${index % 3}`} style={style}>
          {index % 3 === 0 && <Icon name="star" size={14} strokeWidth={1.6} />}
        </span>)}
      </div>
      <div className="contribution-thanks" role="status">
        <span className="contribution-thanks-icon"><Icon name="contribute" size={25} /></span>
        <span><strong>{kind === 'added' ? 'A little help, now on the map.' : 'A fresh update. A little kindness.'}</strong>
          <small>Saved. Thanks for helping the next person.</small></span>
      </div>
    </div>
  )
}
