// Serves the browser-test page (e2e/harness) on port 5199 (T-054).
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { askPack } from '../build/askPack'

export default defineConfig({
  root: fileURLToPath(new URL('./harness', import.meta.url)),
  plugins: [react(), askPack()],
  define: { __APP_VERSION__: JSON.stringify('test') },
  server: { port: 5199, strictPort: true, fs: { allow: [fileURLToPath(new URL('..', import.meta.url))] } },
  // The speed check (T-260) times a real production build, not the dev server.
  build: { outDir: fileURLToPath(new URL('../dist-e2e', import.meta.url)), emptyOutDir: true },
  preview: { port: 5198, strictPort: true },
})
