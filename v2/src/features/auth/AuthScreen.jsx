/**
 * Authentication Screen
 *
 * Handles login and signup in a unified interface.
 * Layout follows the original: one centred card, the product name above it, plain fields.
 */

import { useState, useEffect, useId } from 'react'
import { LuEye, LuEyeOff, LuTriangleAlert, LuX } from 'react-icons/lu'
import { useAuth } from '../../contexts/AuthContext'
import theme from '../../theme'
import { Button } from '../common/ui'

const fieldStyle = (hasError) => ({
  width: '100%',
  height: 52,
  padding: '0 16px',
  border: `1.5px solid ${hasError ? 'var(--expense)' : 'transparent'}`,
  borderRadius: 14,
  background: 'var(--surface-2)',
  boxShadow: 'inset 0 0 0 1px var(--rule)',
  color: 'var(--ink)',
  fontSize: 16,
  fontFamily: 'var(--font-body)',
  outline: 'none',
})

/** The product mark: two account cards, one resting on the other */
function Mark() {
  return (
    <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true">
      <rect width="56" height="56" rx="16" fill="var(--accent)" />
      <rect x="15" y="14" width="26" height="17" rx="4" fill="#ffffff" opacity="0.45" />
      <rect x="12" y="21" width="32" height="21" rx="5" fill="#ffffff" />
      <rect x="16" y="26" width="7" height="5" rx="1.5" fill="var(--accent)" opacity="0.55" />
      <rect x="16" y="35" width="14" height="2.5" rx="1.25" fill="var(--accent)" opacity="0.35" />
    </svg>
  )
}

function ErrorText({ id, children }) {
  if (!children) return null
  return (
    <div id={id} role="alert" style={{ color: 'var(--expense)', fontSize: theme.typography.caption, marginTop: 6, paddingLeft: 4 }}>
      {children}
    </div>
  )
}

export default function AuthScreen() {
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState('login') // 'login' or 'signup'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [dob, setDob] = useState('')
  const [country, setCountry] = useState('India')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showForgotPassword, setShowForgotPassword] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [emailError, setEmailError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [emailTouched, setEmailTouched] = useState(false)
  const id = useId()

  const validateEmail = (value) => {
    if (value && !value.includes('@')) {
      setEmailError('Enter a valid email address')
      return false
    }
    setEmailError('')
    return true
  }

  const validatePassword = (value) => {
    if (value && value.length < 6) {
      setPasswordError('Use at least 6 characters')
      return false
    }
    setPasswordError('')
    return true
  }

  // Check if form is valid for submission
  const isLoginValid = email.includes('@') && password.length >= 6
  const isSignupValid = name.trim() !== '' && dob !== '' && email.includes('@') && password.length >= 6
  const canSubmit = mode === 'login' ? isLoginValid : isSignupValid

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      if (mode === 'login') {
        await signIn(email, password)
      } else {
        if (!name || !dob) {
          setError('Please fill in all fields')
          setLoading(false)
          return
        }
        await signUp(email, password, { name, dob, country })
      }
    } catch (err) {
      setError(err.message || 'An error occurred')
    } finally {
      setLoading(false)
    }
  }

  const switchMode = (next) => {
    setMode(next)
    setError('')
  }

  useEffect(() => {
    if (!showForgotPassword) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') setShowForgotPassword(false)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [showForgotPassword])

  return (
    <div
      style={{
        minHeight: '100dvh',
        background: 'var(--paper)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: `${theme.spacing.xxl} ${theme.spacing.lg}`,
      }}
    >
      <div style={{ maxWidth: 400, width: '100%' }}>
        {/* Logo and title */}
        <header style={{ textAlign: 'center', marginBottom: theme.spacing.xxl }}>
          <div style={{ display: 'inline-block', marginBottom: theme.spacing.lg }}>
            <Mark />
          </div>
          <h1 style={{ fontSize: 30, fontWeight: 600, color: 'var(--ink)', letterSpacing: '-0.02em' }}>Tracker</h1>
          <p style={{ marginTop: 6, fontSize: theme.typography.body, color: 'var(--muted)' }}>
            {mode === 'login' ? 'Sign in to see your accounts' : 'Create your account to get started'}
          </p>
        </header>

        <div
          style={{
            background: 'var(--surface)',
            borderRadius: 24,
            padding: theme.spacing.xxl,
            boxShadow: 'var(--shadow-2)',
          }}
        >
          {/* Mode toggle */}
          <div
            role="tablist"
            aria-label="Sign in or create an account"
            style={{ display: 'flex', padding: 4, background: 'var(--surface-3)', borderRadius: 14, marginBottom: theme.spacing.xl }}
          >
            {[
              { id: 'login', label: 'Login' },
              { id: 'signup', label: 'Sign up' },
            ].map((tab) => {
              const selected = mode === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => switchMode(tab.id)}
                  style={{
                    flex: 1,
                    height: 40,
                    border: 'none',
                    borderRadius: 10,
                    background: selected ? 'var(--surface)' : 'transparent',
                    boxShadow: selected ? 'var(--shadow-1)' : 'none',
                    color: selected ? 'var(--ink)' : 'var(--muted)',
                    fontSize: theme.typography.bodySmall,
                    fontWeight: 600,
                    cursor: 'pointer',
                    transition: 'background-color var(--dur-short) var(--ease-out), color var(--dur-short) var(--ease-out)',
                  }}
                >
                  {tab.label}
                </button>
              )
            })}
          </div>

          <form onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: theme.spacing.md }}>
            {mode === 'signup' && (
              <>
                <input
                  type="text"
                  aria-label="Name"
                  placeholder="Name"
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  style={fieldStyle(false)}
                />
                <div style={{ display: 'flex', gap: theme.spacing.md }}>
                  <input
                    type="date"
                    aria-label="Date of birth"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    required
                    style={{ ...fieldStyle(false), flex: 1.2, minWidth: 0, color: dob ? 'var(--ink)' : 'var(--faint)' }}
                  />
                  <select
                    aria-label="Country"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    style={{ ...fieldStyle(false), flex: 1, minWidth: 0, appearance: 'auto' }}
                  >
                    <option value="India">India</option>
                    <option value="United States">United States</option>
                    <option value="United Kingdom">United Kingdom</option>
                    <option value="Canada">Canada</option>
                    <option value="Australia">Australia</option>
                  </select>
                </div>
              </>
            )}

            <div>
              <input
                type="email"
                aria-label="Email"
                placeholder="Email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                onBlur={(e) => {
                  setEmailTouched(true)
                  validateEmail(e.target.value)
                }}
                aria-invalid={Boolean(emailTouched && emailError)}
                aria-describedby={emailTouched && emailError ? `${id}-email-error` : undefined}
                required
                style={fieldStyle(emailTouched && emailError)}
              />
              <ErrorText id={`${id}-email-error`}>{emailTouched ? emailError : ''}</ErrorText>
            </div>

            <div>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  aria-label="Password"
                  placeholder="Password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    validatePassword(e.target.value)
                  }}
                  onBlur={(e) => validatePassword(e.target.value)}
                  aria-invalid={Boolean(passwordError)}
                  aria-describedby={passwordError ? `${id}-password-error` : undefined}
                  required
                  minLength={6}
                  style={{ ...fieldStyle(passwordError), paddingRight: 52 }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  style={{
                    position: 'absolute',
                    right: 4,
                    top: 4,
                    width: 44,
                    height: 44,
                    display: 'grid',
                    placeItems: 'center',
                    border: 'none',
                    borderRadius: 10,
                    background: 'transparent',
                    color: 'var(--muted)',
                    cursor: 'pointer',
                  }}
                >
                  {showPassword ? <LuEyeOff size={18} aria-hidden="true" /> : <LuEye size={18} aria-hidden="true" />}
                </button>
              </div>
              <ErrorText id={`${id}-password-error`}>{passwordError}</ErrorText>
            </div>

            {mode === 'login' && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: -4 }}>
                <button
                  type="button"
                  onClick={() => setShowForgotPassword(true)}
                  style={{
                    border: 'none',
                    background: 'none',
                    padding: '6px 4px',
                    color: 'var(--accent)',
                    fontSize: theme.typography.caption,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Forgot password?
                </button>
              </div>
            )}

            {error && (
              <div
                role="alert"
                style={{
                  display: 'flex',
                  gap: theme.spacing.sm,
                  alignItems: 'flex-start',
                  padding: theme.spacing.md,
                  background: 'var(--expense-soft)',
                  borderRadius: 12,
                  color: 'var(--expense)',
                  fontSize: theme.typography.bodySmall,
                }}
              >
                <LuTriangleAlert size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 1 }} />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !canSubmit}
              style={{
                marginTop: theme.spacing.xs,
                width: '100%',
                height: 52,
                border: 'none',
                borderRadius: 14,
                background: 'var(--accent)',
                color: 'var(--accent-ink)',
                fontSize: 16,
                fontWeight: 600,
                fontFamily: 'var(--font-body)',
                cursor: loading || !canSubmit ? 'not-allowed' : 'pointer',
                opacity: loading || !canSubmit ? 0.45 : 1,
                transition: 'opacity var(--dur-short) var(--ease-out), transform var(--dur-micro) var(--ease-out)',
              }}
            >
              {loading ? (mode === 'login' ? 'Signing in…' : 'Creating account…') : mode === 'login' ? 'Login' : 'Create account'}
            </button>
          </form>
        </div>
      </div>

      {/* Forgot Password Modal */}
      {showForgotPassword && (
        <div
          onClick={() => setShowForgotPassword(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'var(--scrim)',
            display: 'grid',
            placeItems: 'center',
            padding: theme.spacing.lg,
            zIndex: 1000,
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby={`${id}-forgot`}
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: 340,
              background: 'var(--surface)',
              borderRadius: 24,
              padding: theme.spacing.xl,
              boxShadow: 'var(--shadow-3)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: theme.spacing.sm }}>
              <h2 id={`${id}-forgot`} style={{ fontSize: theme.typography.h4 }}>Forgot your password?</h2>
              <button type="button" className="icon-btn" onClick={() => setShowForgotPassword(false)} aria-label="Close">
                <LuX size={20} aria-hidden="true" />
              </button>
            </div>
            <p style={{ fontSize: theme.typography.body, color: 'var(--muted)', marginBottom: theme.spacing.lg }}>
              There is no password reset in the app yet. Please contact the person who set up your account to get back in.
            </p>
            <Button block autoFocus onClick={() => setShowForgotPassword(false)}>Close</Button>
          </div>
        </div>
      )}
    </div>
  )
}
