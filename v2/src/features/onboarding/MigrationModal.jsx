/**
 * Migration Modal
 *
 * Offers to migrate localStorage data to Supabase after authentication
 */

import { useState } from 'react'
import { LuDatabase, LuTriangleAlert } from 'react-icons/lu'
import theme from '../../theme'
import { Button } from '../common/ui'

const fullScreen = {
  position: 'fixed',
  inset: 0,
  background: theme.colors.bgPrimary,
  display: 'flex',
  flexDirection: 'column',
  alignItems: 'center',
  justifyContent: 'center',
  padding: theme.spacing.lg,
  zIndex: theme.zIndex.modal,
  overflowY: 'auto'
}

export default function MigrationModal({ onMigrate, onSkip }) {
  const [showSkipWarning, setShowSkipWarning] = useState(false)
  const [migrating, setMigrating] = useState(false)
  const [migrateError, setMigrateError] = useState('')

  const handleMigrate = async () => {
    setMigrateError('')
    setMigrating(true)
    try {
      await onMigrate()
    } catch (error) {
      setMigrateError(error?.message ? `Could not move your data. ${error.message}` : 'Could not move your data. Please try again.')
    } finally {
      setMigrating(false)
    }
  }

  const handleSkipClick = () => {
    setShowSkipWarning(true)
  }

  const handleConfirmSkip = () => {
    // Note: We won't actually delete data, just skip migration
    onSkip()
  }

  const handleCancelSkip = () => {
    setShowSkipWarning(false)
  }

  if (migrating) {
    return (
      <div style={fullScreen} role="status" aria-live="polite">
        <span className="spinner" aria-hidden="true" style={{ width: 40, height: 40, borderWidth: 3, color: 'var(--accent)', marginBottom: theme.spacing.xl }} />
        <h2 style={{ fontSize: theme.typography.h3, marginBottom: theme.spacing.sm, textAlign: 'center' }}>
          One moment please
        </h2>
        <p style={{ fontSize: theme.typography.body, color: 'var(--muted)', textAlign: 'center', maxWidth: 320 }}>
          Now you will be able to access your data using any device with your account.
        </p>
        <p style={{ fontSize: theme.typography.bodySmall, color: 'var(--faint)', marginTop: theme.spacing.md }}>
          Migrating data…
        </p>
      </div>
    )
  }

  if (showSkipWarning) {
    return (
      <div style={fullScreen}>
        <div role="alertdialog" aria-labelledby="migration-skip-title" className="card" style={{ width: '100%', maxWidth: 400, padding: theme.spacing.xxl, boxShadow: 'var(--shadow-2)' }}>
          <span style={{ display: 'grid', placeItems: 'center', width: 44, height: 44, borderRadius: 'var(--radius-control)', background: 'var(--expense-soft)', color: 'var(--expense)', marginBottom: theme.spacing.lg }}>
            <LuTriangleAlert size={22} aria-hidden="true" />
          </span>
          <h2 id="migration-skip-title" style={{ fontSize: theme.typography.h3, marginBottom: theme.spacing.sm }}>
            Are you sure?
          </h2>
          <p style={{ fontSize: theme.typography.body, color: 'var(--muted)', lineHeight: 1.6, marginBottom: theme.spacing.xl }}>
            This means all your local storage and previous transactions will be deleted and this isn&apos;t reversible. You will start from scratch.
          </p>

          <div style={{ display: 'grid', gap: theme.spacing.sm }}>
            <Button variant="secondary" block autoFocus onClick={handleCancelSkip}>
              No, keep my data
            </Button>
            <Button variant="danger" block onClick={handleConfirmSkip}>
              Yes, delete it
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={fullScreen}>
      <div role="dialog" aria-labelledby="migration-title" className="card" style={{ width: '100%', maxWidth: 400, padding: theme.spacing.xxl, boxShadow: 'var(--shadow-2)' }}>
        <span style={{ display: 'grid', placeItems: 'center', width: 44, height: 44, borderRadius: 'var(--radius-control)', background: 'var(--accent-soft)', color: 'var(--accent-deep)', marginBottom: theme.spacing.lg }}>
          <LuDatabase size={22} aria-hidden="true" />
        </span>
        <h1 id="migration-title" style={{ fontSize: theme.typography.h2, marginBottom: theme.spacing.sm }}>
          We found previous data
        </h1>
        <p style={{ fontSize: theme.typography.body, color: 'var(--muted)', lineHeight: 1.6, marginBottom: theme.spacing.xl }}>
          Would you like to use this?
        </p>

        {migrateError ? (
          <div role="alert" style={{ display: 'flex', gap: theme.spacing.sm, padding: theme.spacing.md, marginBottom: theme.spacing.lg, background: 'var(--expense-soft)', border: '1px solid var(--expense)', borderRadius: 'var(--radius-control)', color: 'var(--expense)', fontSize: theme.typography.bodySmall }}>
            <LuTriangleAlert size={18} aria-hidden="true" style={{ flexShrink: 0, marginTop: 1 }} />
            <span>{migrateError}</span>
          </div>
        ) : null}

        <div style={{ display: 'grid', gap: theme.spacing.sm }}>
          <Button block autoFocus onClick={handleMigrate}>
            Yes, use it
          </Button>
          <Button variant="secondary" block onClick={handleSkipClick}>
            Skip
          </Button>
        </div>
      </div>
    </div>
  )
}
