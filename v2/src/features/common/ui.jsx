// Shared building blocks for the Ledger system. Use these before writing a new control.
// Styles live in index.css (.btn, .card, .chip) so focus and hover states come for free.
import { useEffect, useRef, useState } from 'react'
import { LuCheck, LuTriangleAlert } from 'react-icons/lu'
import theme from '../../theme'
import { formatCurrency } from '../../utils/formatCurrency'
import { showToast } from './Toast'

/** variant: primary | secondary | ghost | danger | danger-solid. size: md | small. block: full width. */
export function Button({ variant = 'primary', size = 'md', block = false, loading = false, className = '', children, disabled, type = 'button', ...rest }) {
  const classes = ['btn', `btn--${variant}`, size === 'small' ? 'btn--small' : '', block ? 'btn--block' : '', className]
    .filter(Boolean)
    .join(' ')
  return (
    <button type={type} className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading ? <span className="spinner" aria-hidden="true" /> : null}
      {children}
    </button>
  )
}

/**
 * A save button that shows what is happening: Save, Saving..., Saved, or Try again.
 * onClick may return a promise. If it throws, the button says so and an error message appears.
 * If onClick returns nothing the button still confirms briefly with "Saved".
 */
export function SaveButton({
  onClick,
  disabled = false,
  label = 'Save',
  savingLabel = 'Saving…',
  savedLabel = 'Saved',
  errorMessage = 'Could not save. Please try again.',
  variant = 'primary',
  block = true,
  className = '',
  ...rest
}) {
  const [phase, setPhase] = useState('idle') // idle | saving | saved | failed
  const timer = useRef(null)
  useEffect(() => () => clearTimeout(timer.current), [])

  const handleClick = async (event) => {
    if (phase === 'saving') return
    setPhase('saving')
    try {
      await onClick?.(event)
      setPhase('saved')
      timer.current = setTimeout(() => setPhase('idle'), 1600)
    } catch (error) {
      setPhase('failed')
      showToast(error?.message ? `${errorMessage} (${error.message})` : errorMessage, 'error')
      timer.current = setTimeout(() => setPhase('idle'), 2500)
    }
  }

  const text = { idle: label, saving: savingLabel, saved: savedLabel, failed: 'Try again' }[phase]
  const classes = ['btn', `btn--${phase === 'saved' ? 'primary' : variant}`, phase === 'saved' ? 'btn--saved' : '', block ? 'btn--block' : '', className]
    .filter(Boolean)
    .join(' ')

  return (
    <button type="button" className={classes} disabled={disabled || phase === 'saving'} onClick={handleClick} aria-live="polite" {...rest}>
      {phase === 'saving' ? <span className="spinner" aria-hidden="true" /> : null}
      {phase === 'saved' ? <LuCheck size={18} aria-hidden="true" /> : null}
      {text}
    </button>
  )
}

export function Card({ as: Tag = 'div', padded = true, style, children, ...rest }) {
  return (
    <Tag className="card" style={{ padding: padded ? theme.spacing.lg : 0, ...style }} {...rest}>
      {children}
    </Tag>
  )
}

/** A money figure in tabular numerals. tone: income | expense | neutral | muted. Shows the sign when sign is true. */
export function Money({ value, country, tone = 'neutral', sign = false, size = 16, weight = 600, style }) {
  const colour = { income: 'var(--income)', expense: 'var(--expense)', neutral: 'var(--ink)', muted: 'var(--muted)' }[tone] || 'var(--ink)'
  const prefix = sign ? (value < 0 ? '−' : '+') : value < 0 ? '−' : ''
  return (
    <span className="money" style={{ color: colour, fontSize: size, fontWeight: weight, ...style }}>
      {prefix}
      {formatCurrency(value, country)}
    </span>
  )
}

/** A section heading above a group of rows. Sentence case, no tracking. */
export function SectionTitle({ children, action, style }) {
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', margin: `${theme.spacing.xl} 0 ${theme.spacing.sm}`, ...style }}>
      <h3 style={{ fontSize: theme.typography.h5, fontWeight: 600, color: 'var(--ink)', margin: 0 }}>{children}</h3>
      {action}
    </div>
  )
}

/** Label + control + hint or error. Pass the input as children. */
export function Field({ label, htmlFor, hint, error, children, style }) {
  return (
    <div style={{ marginBottom: theme.spacing.lg, ...style }}>
      {label ? (
        <label className="field-label" htmlFor={htmlFor}>
          {label}
        </label>
      ) : null}
      {children}
      {error ? <p className="field-error">{error}</p> : hint ? <p className="field-hint">{hint}</p> : null}
    </div>
  )
}

/** Says what belongs here and offers the one action that fills it. */
export function EmptyState({ title, body, actionLabel, onAction, icon: Icon, style }) {
  return (
    <div style={{ textAlign: 'center', padding: `${theme.spacing.xxxl} ${theme.spacing.lg}`, color: 'var(--muted)', ...style }}>
      {Icon ? (
        <div style={{ display: 'inline-grid', placeItems: 'center', width: 56, height: 56, borderRadius: theme.borderRadius.lg, background: 'var(--surface-3)', color: 'var(--ink-2)', marginBottom: theme.spacing.md }}>
          <Icon size={26} aria-hidden="true" />
        </div>
      ) : null}
      <h3 style={{ fontSize: theme.typography.h5, color: 'var(--ink)', marginBottom: theme.spacing.xs }}>{title}</h3>
      {body ? <p style={{ fontSize: theme.typography.bodySmall, maxWidth: 280, margin: '0 auto' }}>{body}</p> : null}
      {actionLabel ? (
        <div style={{ marginTop: theme.spacing.lg }}>
          <Button onClick={onAction}>{actionLabel}</Button>
        </div>
      ) : null}
    </div>
  )
}

export function Skeleton({ width = '100%', height = 16, style }) {
  return <div className="skeleton" style={{ width, height, ...style }} aria-hidden="true" />
}

/** A thin horizontal bar. value and max are numbers. tone: accent | expense | warn. */
export function ProgressBar({ value, max, tone = 'accent', height = 8, label }) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0
  const colour = { accent: 'var(--accent)', expense: 'var(--expense)', warn: 'var(--warn)' }[tone] || 'var(--accent)'
  return (
    <div role="progressbar" aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100} aria-label={label} style={{ height, borderRadius: height, background: 'var(--surface-3)', overflow: 'hidden' }}>
      <div style={{ width: `${pct}%`, height: '100%', background: colour, borderRadius: height, transition: 'width 0s' }} />
    </div>
  )
}

// ---------------------------------------------------------------------------
// Confirm dialog. Replaces the browser's confirm() and alert().
//   const ok = await confirmDialog({ title: 'Delete this transaction?', message: '...', confirmLabel: 'Delete', destructive: true })
// <ConfirmHost /> is mounted once in App.jsx.
// ---------------------------------------------------------------------------
let openDialog = null

export function confirmDialog(options) {
  if (!openDialog) return Promise.resolve(window.confirm(options?.message || options?.title || 'Are you sure?'))
  return new Promise((resolve) => openDialog({ ...options, resolve }))
}

export function ConfirmHost() {
  const [dialog, setDialog] = useState(null)
  const confirmRef = useRef(null)

  useEffect(() => {
    openDialog = setDialog
    return () => {
      openDialog = null
    }
  }, [])

  useEffect(() => {
    if (dialog) confirmRef.current?.focus()
  }, [dialog])

  if (!dialog) return null
  const close = (answer) => {
    dialog.resolve(answer)
    setDialog(null)
  }

  return (
    <div
      role="presentation"
      onClick={() => close(false)}
      onKeyDown={(e) => e.key === 'Escape' && close(false)}
      style={{ position: 'fixed', inset: 0, background: 'var(--scrim)', display: 'grid', placeItems: 'center', padding: theme.spacing.lg, zIndex: 20000 }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        onClick={(e) => e.stopPropagation()}
        style={{ width: '100%', maxWidth: 360, background: 'var(--surface)', borderRadius: theme.borderRadius.xxxl, padding: theme.spacing.xxl, boxShadow: theme.shadows.strong }}
      >
        <div style={{ display: 'flex', gap: theme.spacing.md, alignItems: 'flex-start' }}>
          {dialog.destructive ? (
            <span style={{ display: 'grid', placeItems: 'center', width: 36, height: 36, borderRadius: 10, background: 'var(--expense-soft)', color: 'var(--expense)', flexShrink: 0 }}>
              <LuTriangleAlert size={20} aria-hidden="true" />
            </span>
          ) : null}
          <div>
            <h3 id="confirm-title" style={{ fontSize: theme.typography.h5, color: 'var(--ink)' }}>
              {dialog.title || 'Are you sure?'}
            </h3>
            {dialog.message ? <p style={{ marginTop: theme.spacing.xs, fontSize: theme.typography.bodySmall, color: 'var(--muted)' }}>{dialog.message}</p> : null}
          </div>
        </div>
        <div style={{ display: 'flex', gap: theme.spacing.sm, marginTop: theme.spacing.xl }}>
          <Button variant="secondary" block onClick={() => close(false)}>
            {dialog.cancelLabel || 'Cancel'}
          </Button>
          <button
            ref={confirmRef}
            type="button"
            className={`btn btn--block ${dialog.destructive ? 'btn--danger-solid' : 'btn--primary'}`}
            onClick={() => close(true)}
          >
            {dialog.confirmLabel || 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  )
}
