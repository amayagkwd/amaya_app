import { useState } from 'react'
import { LuCheck, LuWallet, LuPiggyBank } from 'react-icons/lu'
import theme, { componentStyles } from '../../theme'
import * as DataRepository from '../../repositories/dataRepository'
import { Money, SaveButton, SectionTitle } from '../common/ui'
import { showToast } from '../common/Toast'

const MODES = [
  { id: 'spend', icon: LuWallet, title: 'Spending limit', description: 'A cap on what you spend each month' },
  { id: 'keep', icon: LuPiggyBank, title: 'Balance to keep', description: 'The least you want left in the bank' }
]

/** An accessible switch: 44px tall target, accent when on. */
function Switch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      style={{ display: 'grid', alignItems: 'center', width: 52, height: 44, background: 'transparent', border: 'none', padding: 0, flexShrink: 0 }}
    >
      <span
        style={{
          position: 'relative',
          width: 48,
          height: 28,
          borderRadius: 14,
          background: checked ? 'var(--accent)' : 'var(--surface-3)',
          border: `1px solid ${checked ? 'var(--accent)' : 'var(--rule-strong)'}`,
          transition: theme.transitions.normal,
          boxSizing: 'border-box'
        }}
      >
        <span
          style={{
            position: 'absolute',
            top: 3,
            left: 3,
            width: 20,
            height: 20,
            borderRadius: '50%',
            background: checked ? 'var(--accent-ink)' : 'var(--surface)',
            boxShadow: 'var(--shadow-1)',
            transform: checked ? 'translateX(20px)' : 'translateX(0)',
            transition: 'transform var(--dur-short) var(--ease-out)'
          }}
        />
      </span>
    </button>
  )
}

export default function BudgetSetup({ data, updateStore }) {
  const existingBudget = data.settings?.budget || null

  const [mode, setMode] = useState(existingBudget?.mode || 'spend')
  const [amount, setAmount] = useState(existingBudget?.amount?.toString() || '')
  const [isEnabled, setIsEnabled] = useState(existingBudget?.enabled || false)

  const saveBudget = async (enabled, budgetMode, budgetAmount) => {
    const updatedSettings = {
      ...data.settings,
      budget: {
        enabled: enabled,
        mode: budgetMode,
        amount: parseFloat(budgetAmount) || 0
      }
    }

    // Save to Supabase
    try {
      await DataRepository.updateSettings(updatedSettings)
    } catch (error) {
      console.error('Error updating budget in Supabase:', error)
    }

    updateStore(current => ({
      ...current,
      settings: updatedSettings
    }))
  }

  const amountNumber = parseFloat(amount) || 0
  const now = new Date()
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  const symbol = data.profile.country === 'India' ? '₹' : '$'

  return (
    <div style={componentStyles.pageContainer}>
      <h2 style={componentStyles.pageHeader}>Monthly budget</h2>

      <div className="card" style={{ display: 'flex', alignItems: 'center', gap: theme.spacing.md, padding: `${theme.spacing.md} ${theme.spacing.lg}`, minHeight: 64 }}>
        <span style={{ flex: 1 }}>
          <span style={{ display: 'block', fontSize: theme.typography.h5, fontWeight: 600 }}>Enable budget tracking</span>
          <span style={{ display: 'block', fontSize: theme.typography.bodySmall, color: 'var(--muted)', marginTop: 2 }}>Track your daily spending allowance</span>
        </span>
        <Switch
          checked={isEnabled}
          label="Enable budget tracking"
          onChange={(newValue) => {
            setIsEnabled(newValue)
            // Save immediately when toggling
            saveBudget(newValue, mode, amount)
            showToast(newValue ? 'Budget tracking is on' : 'Budget tracking is off', 'success')
          }}
        />
      </div>

      {isEnabled && (
        <>
          <SectionTitle>How should it work?</SectionTitle>
          <div role="radiogroup" aria-label="Budget mode" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: theme.spacing.md }}>
            {MODES.map(({ id, icon: Icon, title, description }) => {
              const selected = mode === id
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    setMode(id)
                    saveBudget(isEnabled, id, amount)
                    showToast(`Budget mode: ${title}`, 'success')
                  }}
                  style={{
                    position: 'relative',
                    textAlign: 'left',
                    padding: theme.spacing.lg,
                    minHeight: 130,
                    borderRadius: theme.borderRadius.lg,
                    border: `1.5px solid ${selected ? 'var(--accent)' : 'var(--rule)'}`,
                    background: selected ? 'var(--accent-soft)' : 'var(--surface)',
                    color: 'var(--ink)',
                    boxShadow: 'var(--shadow-1)',
                    transition: theme.transitions.normal
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Icon size={22} aria-hidden="true" style={{ color: selected ? 'var(--accent-deep)' : 'var(--ink-2)' }} />
                    {selected && (
                      <span style={{ display: 'grid', placeItems: 'center', width: 22, height: 22, borderRadius: '50%', background: 'var(--accent)', color: 'var(--accent-ink)' }}>
                        <LuCheck size={14} strokeWidth={3} aria-hidden="true" />
                      </span>
                    )}
                  </span>
                  <span style={{ display: 'block', marginTop: theme.spacing.md, fontSize: theme.typography.h5, fontWeight: 600 }}>{title}</span>
                  <span style={{ display: 'block', marginTop: 2, fontSize: theme.typography.bodySmall, color: 'var(--muted)', lineHeight: 1.35 }}>{description}</span>
                </button>
              )
            })}
          </div>

          <SectionTitle>{mode === 'spend' ? 'Monthly spend limit' : 'Savings goal balance'}</SectionTitle>
          <div className="card" style={{ padding: theme.spacing.lg }}>
            <label htmlFor="budget-amount" className="field-label">
              {mode === 'spend' ? 'The most you want to spend in a month' : 'The minimum balance you want to maintain'}
            </label>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: theme.spacing.sm, padding: `${theme.spacing.md} 0`, borderBottom: '1px solid var(--rule-strong)' }}>
              <span className="money" style={{ fontSize: theme.typography.h1, color: 'var(--muted)', fontWeight: 600 }}>{symbol}</span>
              <input
                id="budget-amount"
                type="number"
                inputMode="decimal"
                className="money"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                onBlur={(e) => saveBudget(isEnabled, mode, e.target.value)}
                onKeyDown={(e) => {
                  // Prevent arrow keys from changing the value
                  if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
                    e.preventDefault()
                  }
                }}
                onWheel={(e) => {
                  // Prevent scroll from changing the value
                  e.target.blur()
                }}
                placeholder="0"
                style={{
                  flex: 1,
                  minWidth: 0,
                  background: 'none',
                  border: 'none',
                  outline: 'none',
                  color: 'var(--ink)',
                  fontSize: theme.typography.h1,
                  fontWeight: 600
                }}
              />
            </div>

            {amountNumber <= 0 ? (
              <p className="field-error">Please enter a limit</p>
            ) : mode === 'spend' ? (
              <p className="field-hint">
                Spread evenly, <Money value={amountNumber / daysInMonth} country={data.profile.country} size={14} /> a day over the {daysInMonth} days of this month.
              </p>
            ) : (
              <p className="field-hint">
                Your daily allowance is what is left once <Money value={amountNumber} country={data.profile.country} size={14} /> is set aside.
              </p>
            )}

            <div style={{ marginTop: theme.spacing.lg }}>
              <SaveButton
                label="Save budget"
                disabled={amountNumber <= 0}
                onClick={async () => {
                  await saveBudget(isEnabled, mode, amount)
                  showToast('Budget saved', 'success')
                }}
              />
            </div>
          </div>

          <div className="card" style={{ marginTop: theme.spacing.md, padding: theme.spacing.lg, background: 'var(--surface-2)', boxShadow: 'none' }}>
            <h3 style={{ margin: `0 0 ${theme.spacing.xs}`, fontSize: theme.typography.h5, fontWeight: 600 }}>How it works</h3>
            <p style={{ margin: 0, fontSize: theme.typography.bodySmall, color: 'var(--muted)', lineHeight: 1.55 }}>
              {mode === 'spend'
                ? 'Your daily allowance is calculated by dividing your remaining budget by days left in the month. Overspending one day reduces your allowance for the rest of the month.'
                : 'Your daily allowance is based on current balance minus your savings goal. Getting extra income increases your daily allowance automatically.'}
            </p>
          </div>
        </>
      )}
    </div>
  )
}
