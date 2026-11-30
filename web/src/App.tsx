import { useEffect, useState } from 'react'
import { getDemoBuildings, type DemoBuilding } from './api/demo'
import './App.css'

function App() {
  const [buildings, setBuildings] = useState<DemoBuilding[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    const controller = new AbortController()

    async function loadBuildings() {
      try {
        const result = await getDemoBuildings(controller.signal)
        if (!controller.signal.aborted) setBuildings(result)
      } catch {
        if (!controller.signal.aborted) setError(true)
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }

    void loadBuildings()
    return () => controller.abort()
  }, [])

  return (
    <main className="page">
      <header className="page-header">
        <span className="eyebrow">ORION · CAMPUS MAP</span>
        <h1>Find your place on campus</h1>
        <p>Explore buildings, floors and facilities in one place.</p>
      </header>

      <div className="layout">
        <section className="map-panel" aria-labelledby="map-title">
          <div className="panel-heading">
            <span className="panel-kicker">Map</span>
            <h2 id="map-title">Campus view</h2>
          </div>
          <div className="map-placeholder">
            <div className="building-shape" aria-hidden="true">
              <span />
              <span />
              <span />
            </div>
            <p>Interactive map preview coming next</p>
          </div>
        </section>

        <section className="places-panel" aria-labelledby="places-title">
          <div className="panel-heading">
            <span className="panel-kicker">Places</span>
            <h2 id="places-title">Buildings</h2>
          </div>
          {loading && <p role="status">Loading buildings…</p>}
          {error && <p role="alert">Buildings could not be loaded.</p>}
          {!loading && !error && (
            <ul className="building-list">
              {buildings.map((building) => (
                <li key={building.id} className="building-card">
                  <strong>{building.name}</strong>
                  <span>{building.code} · {building.floors} floors</span>
                </li>
              ))}
            </ul>
          )}
          <p className="sample-note">Sample data is shown while the pilot building and approved map source are chosen.</p>
        </section>
      </div>
    </main>
  )
}

export default App
