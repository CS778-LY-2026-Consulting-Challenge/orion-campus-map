import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './theme/tokens.css'
import './index.css'
import App from './App.tsx'
import { FpsMeter } from './dev/FpsMeter'

// `?fps` in the address shows a frame-rate readout, for checking phones (#124).
const showFps = new URLSearchParams(window.location.search).has('fps')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
    {showFps && <FpsMeter />}
  </StrictMode>,
)
