import { useEffect, useState } from 'react'
import { LuLandmark, LuBanknote, LuCreditCard, LuChevronRight, LuX } from 'react-icons/lu'
import { getCurrencyByCountry } from '../../utils/countries'
import theme from '../../theme'
import { Button, SaveButton } from '../common/ui'

const sheetInput = {
  width: '100%',
  boxSizing: 'border-box',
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

/** A bottom sheet: scrim, grab handle, title and a close button. Escape closes it. */
export function Sheet({ title, subtitle, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <>
      <div className="bs-backdrop" onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'var(--scrim)', zIndex: 300 }} />
      <div
        className="bs-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          maxWidth: theme.layout.maxWidth,
          maxHeight: '92dvh',
          overflowY: 'auto',
          margin: '0 auto',
          boxSizing: 'border-box',
          padding: `12px 20px calc(20px + env(safe-area-inset-bottom))`,
          background: 'var(--surface)',
          borderRadius: '24px 24px 0 0',
          boxShadow: 'var(--shadow-3)',
          zIndex: 301,
        }}
      >
        <div aria-hidden="true" style={{ width: 40, height: 4, borderRadius: 2, background: 'var(--rule-strong)', margin: '0 auto 16px' }} />
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, marginBottom: 20 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 20, fontWeight: 600, color: 'var(--ink)' }}>{title}</h3>
            {subtitle && <p style={{ margin: '4px 0 0', fontSize: 14, color: 'var(--muted)' }}>{subtitle}</p>}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <LuX size={20} aria-hidden="true" />
          </button>
        </div>
        {children}
      </div>
    </>
  )
}

function Label({ htmlFor, children, hint }) {
  return (
    <label htmlFor={htmlFor} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 600, color: 'var(--ink-2)', marginBottom: 6 }}>
      <span>{children}</span>
      {hint && <span style={{ fontWeight: 400, color: 'var(--faint)' }}>{hint}</span>}
    </label>
  )
}

function MoneyInput({ id, value, onChange, country, autoFocus }) {
  return (
    <div style={{ position: 'relative' }}>
      <span aria-hidden="true" style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)', fontSize: 16, fontWeight: 600 }}>
        {getCurrencyByCountry(country)}
      </span>
      <input
        id={id}
        className="money"
        type="number"
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoFocus={autoFocus}
        placeholder="0"
        style={{ ...sheetInput, paddingLeft: 36, fontWeight: 600 }}
      />
    </div>
  )
}

/** Day of the month, 1 to 31, as a select */
function DaySelect({ id, value, onChange, placeholder }) {
  return (
    <select id={id} value={value ?? ''} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)} style={{ ...sheetInput, appearance: 'auto', color: value ? 'var(--ink)' : 'var(--faint)' }}>
      <option value="">{placeholder}</option>
      {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
        <option key={d} value={d}>
          {d}
        </option>
      ))}
    </select>
  )
}

const KIND = {
  bank2: { icon: LuLandmark, title: 'Bank account', hint: 'A second bank account', card: theme.accountCards.bank2 },
  credit: { icon: LuCreditCard, title: 'Credit card', hint: 'Track what you owe and when it is due', card: theme.accountCards.credit },
  cash: { icon: LuBanknote, title: 'Cash', hint: 'The cash you carry', card: theme.accountCards.cash },
}

/** Step one of adding a card: pick what kind */
export function AddCardChooser({ options, onPick, onClose }) {
  return (
    <Sheet title="Add a card" subtitle="What would you like to track?" onClose={onClose}>
      <div style={{ display: 'grid', gap: 8 }}>
        {options.map((kind) => {
          const k = KIND[kind]
          const Icon = k.icon
          return (
            <button
              key={kind}
              type="button"
              onClick={() => onPick(kind)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                width: '100%',
                minHeight: 72,
                padding: '12px 14px',
                border: 'none',
                borderRadius: 16,
                background: 'var(--surface-2)',
                boxShadow: 'inset 0 0 0 1px var(--rule)',
                textAlign: 'left',
                cursor: 'pointer',
                color: 'var(--ink)',
              }}
            >
              <span aria-hidden="true" style={{ display: 'grid', placeItems: 'center', width: 52, height: 34, borderRadius: 7, background: `linear-gradient(150deg, ${k.card.from}, ${k.card.to})`, color: k.card.ink, flexShrink: 0 }}>
                <Icon size={16} />
              </span>
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', fontSize: 16, fontWeight: 600 }}>{k.title}</span>
                <span style={{ display: 'block', fontSize: 13, color: 'var(--muted)', marginTop: 2 }}>{k.hint}</span>
              </span>
              <LuChevronRight size={18} aria-hidden="true" style={{ color: 'var(--faint)' }} />
            </button>
          )
        })}
      </div>
    </Sheet>
  )
}

/** Add a second bank account or cash: a name and what is in it today */
export function NewAccountSheet({ kind, country, onSave, onClose }) {
  const isCash = kind === 'cash'
  const [name, setName] = useState(isCash ? 'Cash' : '')
  const [amount, setAmount] = useState('')
  const value = parseFloat(amount)
  const valid = name.trim() !== '' && amount !== '' && value >= 0

  return (
    <Sheet title={isCash ? 'Add cash' : 'Add a bank account'} subtitle={isCash ? 'How much cash do you have on you?' : 'Name the bank and enter its balance today'} onClose={onClose}>
      <div style={{ display: 'grid', gap: 16 }}>
        {!isCash && (
          <div>
            <Label htmlFor="new-account-name">Bank name</Label>
            <input id="new-account-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="For example, ICICI Bank" maxLength={40} autoFocus style={sheetInput} />
          </div>
        )}
        <div>
          <Label htmlFor="new-account-amount">{isCash ? 'Cash in hand' : 'Current balance'}</Label>
          <MoneyInput id="new-account-amount" value={amount} onChange={setAmount} country={country} autoFocus={isCash} />
        </div>
        <SaveButton onClick={() => valid && onSave(name.trim(), value)} disabled={!valid} label={isCash ? 'Add cash' : 'Add bank account'} />
      </div>
    </Sheet>
  )
}

/**
 * Add or edit the credit card: its name, what is owed today, the statement (billing) day
 * and the payment due day.
 */
export function CreditCardSheet({ mode = 'add', initial = {}, country, onSave, onClose }) {
  const [name, setName] = useState(initial.name || '')
  const [owed, setOwed] = useState(initial.outstanding != null ? String(initial.outstanding) : '')
  const [billingDay, setBillingDay] = useState(initial.billingDay ?? null)
  const [dueDay, setDueDay] = useState(initial.dueDay ?? null)
  const owedValue = owed === '' ? 0 : parseFloat(owed)
  const valid = name.trim() !== '' && !isNaN(owedValue) && owedValue >= 0 && billingDay && dueDay

  return (
    <Sheet
      title={mode === 'add' ? 'Add a credit card' : 'Edit credit card'}
      subtitle={mode === 'add' ? 'Track what you owe and when the bill is due' : null}
      onClose={onClose}
    >
      <div style={{ display: 'grid', gap: 16 }}>
        <div>
          <Label htmlFor="credit-name">Card name</Label>
          <input id="credit-name" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="For example, HDFC Millennia" maxLength={40} autoFocus style={sheetInput} />
        </div>
        <div>
          <Label htmlFor="credit-owed" hint={mode === 'add' ? 'Optional' : null}>Outstanding today</Label>
          <MoneyInput id="credit-owed" value={owed} onChange={setOwed} country={country} />
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <Label htmlFor="credit-billing">Billing day</Label>
            <DaySelect id="credit-billing" value={billingDay} onChange={setBillingDay} placeholder="Day" />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <Label htmlFor="credit-due">Due day</Label>
            <DaySelect id="credit-due" value={dueDay} onChange={setDueDay} placeholder="Day" />
          </div>
        </div>
        <p style={{ margin: '-6px 0 0', fontSize: 13, color: 'var(--muted)' }}>
          The billing day is when your statement is made. The due day is the last day to pay it.
        </p>
        <SaveButton
          onClick={() => valid && onSave({ name: name.trim(), outstanding: owedValue, billingDay, dueDay })}
          disabled={!valid}
          label={mode === 'add' ? 'Add credit card' : 'Save'}
        />
        {mode === 'edit' && (
          <Button variant="ghost" block onClick={onClose}>
            Cancel
          </Button>
        )}
      </div>
    </Sheet>
  )
}
