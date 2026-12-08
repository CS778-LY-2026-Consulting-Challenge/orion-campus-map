import { buildingProfiles } from './buildingProfiles'

export function BuildingAbout({ code }: { code: string }) {
  const information = buildingProfiles[code]
  return <section className="building-about" aria-label="About this building">
    <h3>About this building</h3>
    {information ? <>
      <p>{information.description}</p>
      <a href={information.source} target="_blank" rel="noreferrer">University building information ↗</a>
    </> : <p>Detailed building information has not been added yet.</p>}
  </section>
}
