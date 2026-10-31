// The real app screens with in-memory stores, for browser tests (T-054).
// Not part of the app build: only e2e/vite.config.ts serves it.

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/dm-sans/wght.css'
import '../../src/index.css'
import { AppShell } from '../../src/App'
import { memoryAuth } from './memoryAuth'

const auth = memoryAuth()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppShell auth={auth} />
  </StrictMode>,
)
