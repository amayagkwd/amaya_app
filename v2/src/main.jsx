import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import './index.css'

// Stop the mouse wheel changing amounts. When a number box has focus and the wheel
// moves, drop the focus so the value stays as typed.
document.addEventListener(
  'wheel',
  () => {
    const el = document.activeElement
    if (el && el.tagName === 'INPUT' && el.type === 'number') el.blur()
  },
  { passive: true }
)

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

// No service worker. The app is installable from its manifest (public/manifest.webmanifest),
// and nothing is cached or intercepted. Remove any worker left by an earlier version,
// so it can't interfere with requests to Supabase.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    if (registrations.length === 0) return
    Promise.all(registrations.map((r) => r.unregister())).then(() => {
      // The page is still controlled by the old worker until it reloads
      if (navigator.serviceWorker.controller) window.location.reload()
    })
  })
}
