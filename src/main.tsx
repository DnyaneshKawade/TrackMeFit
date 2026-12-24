import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/sora/wght.css'
import './index.css'
import App from './App.tsx'
import { ErrorScreen } from './ErrorScreen'
import { reloadOnStaleFiles } from './staleFiles'
import { registerServiceWorker } from './registerSw'
import { applyTheme, readTheme } from './settings/theme'
import { applyMotion, listenForTaps, readMotion } from './settings/motion'
import { listenForInstall } from './install/install'

// Set the look first, so the page never flashes the wrong colours.
applyTheme(readTheme())
applyMotion(readMotion())
// Catch the install event before the app draws (T-226).
listenForInstall()
// A tiny buzz when a main button is pressed (T-251).
listenForTaps()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorScreen>
      <App />
    </ErrorScreen>
  </StrictMode>,
)

reloadOnStaleFiles()
registerServiceWorker()
