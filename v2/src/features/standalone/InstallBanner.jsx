import { useState, useEffect } from 'react'
import { LuX, LuDownload, LuShare, LuSquarePlus } from 'react-icons/lu'
import theme from '../../theme'

// A quiet card that asks once about installing. inline puts it in the page flow so it never covers content;
// otherwise it floats, and aboveNav={false} is for screens that have no bottom navigation (sign-up).
export default function InstallBanner({ aboveNav = true, inline = false }) {
  const [deferredPrompt, setDeferredPrompt] = useState(null)
  const [showInstallBtn, setShowInstallBtn] = useState(false)
  const [showIOSInstallHint, setShowIOSInstallHint] = useState(false)
  const [iosPopup, setIosPopup] = useState(false)

  useEffect(() => {
    // Detect iOS
    const ua = window.navigator.userAgent.toLowerCase()
    const isIOSDevice = /iphone|ipad|ipod/.test(ua)

    // Check if already installed
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches ||
                         window.navigator.standalone === true

    // Don't show anything if already installed
    if (isStandalone) {
      return
    }

    // Show iOS hint if on iOS and not already installed
    if (isIOSDevice) {
      setShowIOSInstallHint(true)
      return
    }

    // Android/Desktop - Listen for beforeinstallprompt event
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault() // Prevent the mini-infobar from appearing
      setDeferredPrompt(e) // Save the event to trigger later
      setShowInstallBtn(true) // Show our custom install button
    }

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt)

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt)
    }
  }, [])

  useEffect(() => {
    if (!iosPopup) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') setIosPopup(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [iosPopup])

  const installPWA = async () => {
    if (!deferredPrompt) {
      return
    }

    deferredPrompt.prompt() // Show the install prompt

    await deferredPrompt.userChoice

    setDeferredPrompt(null)
    setShowInstallBtn(false)
  }

  const closeInstallBanner = () => {
    setShowInstallBtn(false)
    setShowIOSInstallHint(false)
    setIosPopup(false)
  }

  const openIosPopup = (e) => {
    e.stopPropagation()
    setIosPopup(true)
  }

  const closeIosPopup = () => {
    setIosPopup(false)
  }

  // The floating card. Android and desktop get an Install button, iOS gets a "How" button that opens the steps.
  const bar = (actionLabel, onAction, hint) => (
    <div
      style={inline ? { padding: '0 ' + theme.spacing.lg, marginTop: theme.spacing.lg } : {
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: aboveNav
          ? `calc(${theme.layout.bottomNavHeight} + 84px + env(safe-area-inset-bottom))`
          : `calc(${theme.spacing.lg} + env(safe-area-inset-bottom))`,
        maxWidth: theme.layout.maxWidth,
        margin: '0 auto',
        padding: `0 ${theme.spacing.lg}`,
        zIndex: 60,
        pointerEvents: 'none'
      }}
    >
      <div
        role="region"
        aria-label="Install the app"
        style={{
          pointerEvents: 'auto',
          display: 'flex',
          alignItems: 'center',
          gap: theme.spacing.md,
          padding: `${theme.spacing.sm} ${theme.spacing.xs} ${theme.spacing.sm} ${theme.spacing.md}`,
          background: 'var(--surface)',
          border: '1px solid var(--rule)',
          borderRadius: 'var(--radius-card)',
          boxShadow: inline ? 'none' : 'var(--shadow-2)'
        }}
      >
        <span style={{ display: 'grid', placeItems: 'center', width: 36, height: 36, flexShrink: 0, borderRadius: 'var(--radius-control)', background: 'var(--accent-soft)', color: 'var(--accent-deep)' }}>
          <LuDownload size={18} aria-hidden="true" />
        </span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: theme.typography.bodySmall, fontWeight: theme.typography.semiBold, color: 'var(--ink)' }}>Install Tracker</div>
          <div style={{ fontSize: theme.typography.small, color: 'var(--muted)' }}>{hint}</div>
        </div>
        <button type="button" className="btn btn--primary btn--small" onClick={onAction}>
          {actionLabel}
        </button>
        <button type="button" className="icon-btn" onClick={closeInstallBanner} aria-label="Dismiss install message">
          <LuX size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  )

  return (
    <>
      {/* Android/Desktop - Install Button (only shows when beforeinstallprompt fires) */}
      {showInstallBtn && bar('Install', installPWA, 'Open it from your home screen')}

      {/* iOS - hint banner, opens the steps */}
      {showIOSInstallHint && bar('How', openIosPopup, 'Add it to your home screen')}

      {/* iOS - Instruction Popup */}
      {iosPopup && (
        <>
          <div
            onClick={closeIosPopup}
            aria-hidden="true"
            style={{ position: 'fixed', inset: 0, background: 'var(--scrim)', zIndex: 10002 }}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-title"
            style={{
              position: 'fixed',
              bottom: 0,
              left: 0,
              right: 0,
              maxWidth: theme.layout.maxWidth,
              margin: '0 auto',
              background: 'var(--surface)',
              borderRadius: 'var(--radius-sheet) var(--radius-sheet) 0 0',
              boxShadow: 'var(--shadow-3)',
              padding: `${theme.spacing.lg} ${theme.spacing.xl} calc(${theme.spacing.xl} + env(safe-area-inset-bottom))`,
              zIndex: 10003,
              maxHeight: '80vh',
              overflowY: 'auto'
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: theme.spacing.sm }}>
              <h3 id="install-title" style={{ fontSize: theme.typography.h4 }}>Install App</h3>
              <button type="button" className="icon-btn" onClick={closeIosPopup} aria-label="Close">
                <LuX size={20} aria-hidden="true" />
              </button>
            </div>

            <p style={{ color: 'var(--muted)', fontSize: theme.typography.body, marginBottom: theme.spacing.lg }}>
              Install this app on your device to access it easily anytime.
            </p>

            <ol style={{ listStyle: 'none', display: 'grid', gap: theme.spacing.sm }}>
              {[
                { icon: LuShare, before: 'Tap the ', strong: 'Share', after: ' button in Safari' },
                { icon: LuDownload, before: 'Select ', strong: 'View More', after: '' },
                { icon: LuSquarePlus, before: 'Select ', strong: 'Add to Home Screen', after: '' }
              ].map((step, i) => {
                const Icon = step.icon
                return (
                  <li key={step.strong} style={{ display: 'flex', alignItems: 'center', gap: theme.spacing.md, padding: theme.spacing.md, background: 'var(--surface-2)', border: '1px solid var(--rule)', borderRadius: 'var(--radius-control)' }}>
                    <span className="money" style={{ display: 'grid', placeItems: 'center', width: 28, height: 28, flexShrink: 0, borderRadius: '50%', background: 'var(--accent-soft)', color: 'var(--accent-deep)', fontSize: theme.typography.bodySmall, fontWeight: 600 }}>{i + 1}</span>
                    <span style={{ flex: 1, fontSize: theme.typography.body }}>
                      {step.before}<strong style={{ fontWeight: 600 }}>{step.strong}</strong>{step.after}
                    </span>
                    <Icon size={20} aria-hidden="true" style={{ color: 'var(--muted)' }} />
                  </li>
                )
              })}
            </ol>
          </div>
        </>
      )}
    </>
  )
}
