import { useState } from 'react'
import { getCurrencyByCountry } from '../../utils/countries'
import { formatCurrency } from '../../utils/formatCurrency'
import theme from '../../theme'
import { Button, SaveButton } from '../common/ui'

const inputStyle = {
  width: '100%',
  height: 52,
  padding: '0 16px',
  border: 'none',
  borderRadius: 14,
  background: 'var(--surface-2)',
  boxShadow: 'inset 0 0 0 1px var(--rule)',
  color: 'var(--ink)',
  fontSize: 16,
  fontFamily: 'var(--font-body)',
  outline: 'none',
}

/**
 * First run: the user names their bank and enters what is in it.
 * The card above the form previews the bank card they will see on the dashboard.
 */
export default function InitialBalanceModal({ onComplete, onSkip, country }) {
  const [amount, setAmount] = useState('')
  const [bankName, setBankName] = useState('')
  const currencySymbol = getCurrencyByCountry(country)

  const value = parseFloat(amount)
  const canSave = bankName.trim() !== '' && amount !== '' && value >= 0
  const isNegative = amount !== '' && value < 0
  const card = theme.accountCards.bank

  const handleSave = () => {
    if (canSave) onComplete(value, bankName.trim())
  }

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'var(--paper)',
        zIndex: 1000,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        padding: theme.spacing.lg,
        overflowY: 'auto',
      }}
    >
      <form
        role="dialog"
        aria-labelledby="initial-balance-title"
        onSubmit={(e) => {
          e.preventDefault()
          handleSave()
        }}
        style={{ width: '100%', maxWidth: 420 }}
      >
        <h2 id="initial-balance-title" style={{ fontSize: 26, fontWeight: 600, letterSpacing: '-0.02em', textAlign: 'center' }}>
          Add your bank
        </h2>
        <p style={{ marginTop: 6, marginBottom: theme.spacing.xl, fontSize: theme.typography.body, color: 'var(--muted)', textAlign: 'center' }}>
          Name your bank and enter what is in it today
        </p>

        {/* Live preview of the card */}
        <div
          aria-hidden="true"
          style={{
            position: 'relative',
            overflow: 'hidden',
            aspectRatio: '16 / 10',
            borderRadius: 20,
            padding: theme.spacing.xl,
            marginBottom: theme.spacing.xl,
            background: `linear-gradient(150deg, ${card.from}, ${card.to})`,
            color: card.ink,
            boxShadow: '0 18px 40px rgba(28, 47, 168, 0.28)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
          }}
        >
          <span style={{ position: 'absolute', right: -70, bottom: -90, width: 240, height: 240, borderRadius: '50%', background: 'rgba(255,255,255,0.08)' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'relative' }}>
            <span style={{ fontSize: 16, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {bankName.trim() || 'Your bank'}
            </span>
            <span style={{ fontSize: 12, color: card.dim }}>Bank account</span>
          </div>
          <div style={{ position: 'relative' }}>
            <div style={{ fontSize: 12, color: card.dim }}>Balance</div>
            <div className="money" style={{ fontSize: 34, fontWeight: 600, letterSpacing: '-0.02em' }}>
              {formatCurrency(isNaN(value) ? 0 : Math.max(0, value), country)}
            </div>
          </div>
        </div>

        <div style={{ display: 'grid', gap: theme.spacing.md }}>
          <div>
            <label htmlFor="initial-bank-name" className="field-label">Bank name</label>
            <input
              id="initial-bank-name"
              type="text"
              autoComplete="off"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              autoFocus
              maxLength={40}
              placeholder="For example, HDFC Bank"
              style={inputStyle}
            />
          </div>

          <div>
            <label htmlFor="initial-balance-amount" className="field-label">Current balance</label>
            <div style={{ position: 'relative' }}>
              <span aria-hidden="true" style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)', fontSize: 16, fontWeight: 600 }}>
                {currencySymbol}
              </span>
              <input
                id="initial-balance-amount"
                className="money"
                type="number"
                inputMode="decimal"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0"
                aria-invalid={isNegative || undefined}
                aria-describedby="initial-balance-hint"
                style={{ ...inputStyle, paddingLeft: 36, fontWeight: 600 }}
              />
            </div>
            {isNegative ? (
              <p id="initial-balance-hint" className="field-error" role="alert">Enter zero or more</p>
            ) : (
              <p id="initial-balance-hint" className="field-hint">You can change both later</p>
            )}
          </div>
        </div>

        <div style={{ display: 'grid', gap: theme.spacing.sm, marginTop: theme.spacing.xl }}>
          <SaveButton onClick={handleSave} disabled={!canSave} label="Add bank" />
          <Button variant="ghost" block onClick={onSkip}>Skip for now</Button>
        </div>
      </form>
    </div>
  )
}
