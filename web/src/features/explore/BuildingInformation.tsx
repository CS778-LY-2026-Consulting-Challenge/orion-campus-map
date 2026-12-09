import { BuildingAbout } from './BuildingAbout'

/** Building context is available on demand without another row in the mobile panel. */
export function BuildingInformation({ code }: { code: string }) {
  return <details className="building-information" onKeyDown={event => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      event.currentTarget.open = false
      event.currentTarget.querySelector('summary')?.focus()
    }
  }}>
    <summary aria-label="About this building"><span aria-hidden="true">ⓘ</span></summary>
    <div className="building-information-content"><BuildingAbout code={code} /></div>
  </details>
}
