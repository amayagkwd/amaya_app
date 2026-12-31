import { useState } from 'react'
import { LuX, LuBanknote } from 'react-icons/lu'
import { getCurrencyByCountry } from '../../utils/countries'
import { Button, Field } from '../common/ui'
import theme from '../../theme'

export default function Cash({ isOpen, onClose, onSave, country, label = 'Cash' }) {
  const [amount, setAmount] = useState('')
  const currencySymbol = getCurrencyByCountry(country)

  const canSave = amount && parseFloat(amount) >= 0

  const handleSave = () => {
    if (canSave) {
      onSave(parseFloat(amount))
    }
  }

  if (!isOpen) return null

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'var(--scrim)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: theme.spacing.xl }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cash-modal-title"
        style={{
          background: 'var(--surface)',
          borderRadius: theme.borderRadius.xxxl,
          padding: `${theme.spacing.xxl} ${theme.spacing.xl}`,
          maxWidth: 420,
          width: '100%',
          boxShadow: theme.shadows.strong,
          position: 'relative'
        }}
      >
        <button type="button" className="icon-btn" onClick={onClose} aria-label="Close" style={{ position: 'absolute', top: theme.spacing.sm, right: theme.spacing.sm }}>
          <LuX size={20} aria-hidden="true" />
        </button>

        <div style={{ textAlign: 'center', marginBottom: theme.spacing.xl }}>
          <div
            style={{ display: 'inline-grid', placeItems: 'center', width: 56, height: 56, borderRadius: theme.borderRadius.lg, background: 'var(--accent-soft)', color: 'var(--accent-deep)', marginBottom: theme.spacing.md }}
          >
            <LuBanknote size={26} aria-hidden="true" />
          </div>
          <h2 id="cash-modal-title" style={{ fontFamily: 'var(--font-display)', fontSize: theme.typography.h3, fontWeight: 600, color: 'var(--ink)', margin: `0 0 ${theme.spacing.xs} 0` }}>
            Add {label} amount
          </h2>
          <p style={{ fontSize: theme.typography.bodySmall, color: 'var(--muted)', margin: 0, lineHeight: 1.5 }}>
            You can now select {label} while adding new transactions
          </p>
        </div>

        <Field label={`${label} balance`} htmlFor="cash-balance-input">
          <div style={{ position: 'relative' }}>
            <input
              id="cash-balance-input"
              className="money"
              type="number"
              inputMode="decimal"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              autoFocus
              placeholder="0"
              style={{ width: '100%', boxSizing: 'border-box', minHeight: 56, padding: `0 ${theme.spacing.lg} 0 44px`, fontSize: theme.typography.h3, fontWeight: 600 }}
            />
            <span style={{ position: 'absolute', left: theme.spacing.lg, top: '50%', transform: 'translateY(-50%)', fontSize: theme.typography.h4, fontWeight: 600, color: 'var(--muted)' }}>
              {currencySymbol}
            </span>
          </div>
        </Field>

        <Button block onClick={handleSave} disabled={!canSave}>
          Save
        </Button>
      </div>
    </div>
  )
}
