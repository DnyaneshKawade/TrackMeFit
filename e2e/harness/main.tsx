// The real app screens with in-memory stores, for browser tests (T-054).
// Not part of the app build: only e2e/vite.config.ts serves it.

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/inter/wght.css'
import '@fontsource-variable/sora/wght.css'
import '../../src/index.css'
import { AppShell } from '../../src/App'
import { memoryAuth } from './memoryAuth'
import { memoryWorld } from './world'

const auth = memoryAuth()
// Accounts share one world, so a coach and a client can meet (T-183).
const world = memoryWorld()
auth.onChange((a) => world.signedIn(a))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppShell auth={auth} {...world.shell} />
  </StrictMode>,
)
