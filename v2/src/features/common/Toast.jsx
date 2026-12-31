import { useState, useEffect, useRef } from 'react'
import theme from '../../theme'

let showToastFn = null

// showToast('Saved') or showToast('Could not save', 'error'). Types: 'success' (default), 'error', 'info'.
export function showToast(message, type = 'success') {
  if (showToastFn) showToastFn(message, type)
}

const TONES = {
  success: { bar: 'var(--income)', label: 'Done' },
  error: { bar: 'var(--expense)', label: 'Problem' },
  info: { bar: 'var(--info)', label: 'Note' }
}

export default function Toast() {
  const [toast, setToast] = useState(null)
  const timer = useRef(null)

  useEffect(() => {
    showToastFn = (message, type = 'success') => {
      clearTimeout(timer.current)
      setToast({ message, type, id: Date.now() })
      // Errors stay longer so they can be read
      timer.current = setTimeout(() => setToast(null), type === 'error' ? 6000 : 2600)
    }
    return () => {
      showToastFn = null
      clearTimeout(timer.current)
    }
  }, [])

  if (!toast) return null
  const tone = TONES[toast.type] || TONES.success

  return (
    <div
      role={toast.type === 'error' ? 'alert' : 'status'}
      aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
      style={{
        position: 'fixed',
        left: '50%',
        bottom: `calc(${theme.layout.bottomNavHeight} + 16px)`,
        transform: 'translateX(-50%)',
        width: 'calc(100% - 32px)',
        maxWidth: 420,
        display: 'flex',
        alignItems: 'stretch',
        gap: 0,
        background: 'var(--ink)',
        color: 'var(--surface)',
        borderRadius: theme.borderRadius.lg,
        boxShadow: theme.shadows.strong,
        overflow: 'hidden',
        zIndex: 10000
      }}
    >
      <span style={{ width: 4, background: tone.bar, flexShrink: 0 }} />
      <span style={{ flex: 1, padding: '12px 16px', fontSize: theme.typography.bodySmall, lineHeight: 1.4 }}>{toast.message}</span>
      <button
        type="button"
        onClick={() => setToast(null)}
        aria-label="Dismiss message"
        style={{ background: 'transparent', border: 0, color: 'var(--surface)', opacity: 0.7, padding: '0 16px', fontSize: 18, lineHeight: 1 }}
      >
        ×
      </button>
    </div>
  )
}
