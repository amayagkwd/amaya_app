import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// v2 runs on its own port so it can sit alongside the old app (5173).
// No service worker or app cache: nothing is stored in the browser.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5180,
    strictPort: true
  },
  preview: {
    port: 4180,
    strictPort: true
  }
})
