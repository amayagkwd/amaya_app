import { todayKey } from '../../utils/formatDate'
import { useState, useEffect, useRef, useId } from 'react'
import { LuX, LuLandmark, LuBanknote, LuCreditCard, LuPlus, LuCheck, LuArrowDownLeft, LuArrowUpRight } from 'react-icons/lu'
import { showToast } from './Toast'
import { SaveButton } from './ui'
import { getCurrencyByCountry } from '../../utils/countries'
import uuidv4 from '../../utils/uuid'
import theme from '../../theme'
import * as DataRepository from '../../repositories/dataRepository'

// How long the "Saved" confirmation shows before the sheet closes
const CLOSE_DELAY_MS = 700
// Show this many category chips first, the rest sit behind "More"
const VISIBLE_CATEGORY_CHIPS = 9

const dayFromToday = (offset) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return todayKey(d)
}

// Local sheet styles. Everything resolves to theme tokens.
const sheetCss = `
@keyframes bs-fade { from { opacity: 0 } to { opacity: 1 } }
@keyframes bs-rise { from { transform: translateY(24px); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
.bs-backdrop { animation: bs-fade var(--dur-short) var(--ease-out) both; }
.bs-sheet { animation: bs-rise var(--dur-short) var(--ease-out) both; }
.bs-choice {
  display: inline-flex; align-items: center; justify-content: center; gap: var(--space-2);
  min-height: 44px; padding: 0 var(--space-4);
  border: 1px solid var(--rule-strong); border-radius: var(--radius-control);
  background: var(--surface); color: var(--ink);
  font-size: 14px; font-weight: 500; white-space: nowrap;
  transition: background-color var(--dur-micro) var(--ease-out), border-color var(--dur-micro) var(--ease-out), color var(--dur-micro) var(--ease-out), transform var(--dur-micro) var(--ease-out);
}
.bs-choice:hover { background: var(--surface-2); }
.bs-choice:active { transform: scale(0.98); }
.bs-choice[aria-checked='true'], .bs-choice[aria-pressed='true'] {
  background: var(--accent-soft); border-color: var(--accent); color: var(--accent-deep); font-weight: 600;
}
.bs-choice--dashed { border-style: dashed; color: var(--accent); background: transparent; }
.bs-field {
  width: 100%; min-height: 44px; padding: 0 var(--space-4);
  border: 1px solid var(--rule-strong); border-radius: var(--radius-control);
  background: var(--surface); color: var(--ink); font-size: 15px;
}
.bs-switch {
  position: relative; width: 48px; height: 28px; flex-shrink: 0; border-radius: 14px;
  border: 1px solid var(--rule-strong); background: var(--surface-3); padding: 0;
  transition: background-color var(--dur-short) var(--ease-out), border-color var(--dur-short) var(--ease-out);
}
.bs-switch::after {
  content: ''; position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 50%;
  background: var(--surface); box-shadow: var(--shadow-1);
  transition: transform var(--dur-short) var(--ease-out);
}
.bs-switch[aria-checked='true'] { background: var(--accent); border-color: var(--accent); }
.bs-switch[aria-checked='true']::after { transform: translateX(20px); }
`

const labelStyle = { display: 'block', marginBottom: theme.spacing.sm, fontSize: theme.typography.caption, fontWeight: theme.typography.medium, color: 'var(--ink-2)' }
const groupStyle = { marginBottom: theme.spacing.xl }

// Accounts use the names they were given, such as the bank's name
const given = (settings, mode, fallback, generic) => {
  const v = settings?.accountNames?.[mode]
  return v && v !== generic ? v : fallback
}

const accountOptions = (settings) => [
  { id: 'bank', label: given(settings, 'bank', 'Bank', 'Bank'), icon: LuLandmark, card: theme.accountCards.bank },
  ...(settings?.isBank2Enabled ? [{ id: 'bank2', label: given(settings, 'bank2', 'Bank two', 'Bank Two'), icon: LuLandmark, card: theme.accountCards.bank2 }] : []),
  ...(settings?.isCashEnabled ? [{ id: 'cash', label: 'Cash', icon: LuBanknote, card: theme.accountCards.cash }] : []),
  ...(settings?.isCreditEnabled ? [{ id: 'credit', label: given(settings, 'credit', 'Credit card', 'Credit Card'), icon: LuCreditCard, card: theme.accountCards.credit }] : [])
]

export default function BottomSheet({ isOpen, onClose, categories, onSave, data, updateStore, mode = 'transaction', initialType = null, initialPaymentMode = null }) {
  const [type, setType] = useState('expense')
  const [amount, setAmount] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [date, setDate] = useState(todayKey())
  const [note, setNote] = useState('')
  const [paymentMode, setPaymentMode] = useState('bank') // 'bank', 'bank2', 'cash', 'credit'

  // Reminder-specific fields
  const [reminderName, setReminderName] = useState('')
  const [reminderCategory, setReminderCategory] = useState('')
  const [remindDaysBefore, setRemindDaysBefore] = useState(1)
  const [recurMonthly, setRecurMonthly] = useState(false)

  const dialogRef = useRef(null)
  const saveRef = useRef(null)
  const savedRef = useRef(false)
  const closeTimer = useRef(null)
  const titleId = useId()

  useEffect(() => {
    if (isOpen) {
      // Use initialType if provided, otherwise default based on mode
      const defaultType = initialType || (mode === 'settleup' ? 'owed' : 'expense')
      setType(defaultType)
      setAmount('')
      setCategoryId('')
      setDate(todayKey())
      setNote('')
      setPaymentMode(initialPaymentMode || 'bank')

      // Reset reminder fields
      setReminderName('')
      setReminderCategory('')
      setRemindDaysBefore(1)
      setRecurMonthly(false)

      savedRef.current = false
    }
  }, [isOpen, mode, initialType, initialPaymentMode])

  // While open: Escape closes, Tab stays inside, the page behind does not scroll, focus returns afterwards
  useEffect(() => {
    if (!isOpen) return undefined
    const previouslyFocused = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const onKey = (e) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        onClose()
        return
      }
      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = [...dialogRef.current.querySelectorAll('button, input, select, textarea, [href], [tabindex]:not([tabindex="-1"])')].filter((el) => !el.disabled && el.offsetParent !== null)
        if (focusable.length === 0) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (!dialogRef.current.contains(document.activeElement)) {
          e.preventDefault()
          first.focus()
        } else if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previousOverflow
      clearTimeout(closeTimer.current)
      if (previouslyFocused && typeof previouslyFocused.focus === 'function') previouslyFocused.focus()
    }
  }, [isOpen, onClose])

  // Get current month's date range
  const currentDate = new Date(date)
  const currentMonth = currentDate.getMonth()
  const currentYear = currentDate.getFullYear()

  // Count category usage in the selected month
  const categoryUsageCount = {}
  data.payments.transactions.forEach(transaction => {
    const transactionDate = new Date(transaction.date)
    if (transactionDate.getMonth() === currentMonth && transactionDate.getFullYear() === currentYear) {
      categoryUsageCount[transaction.categoryId] = (categoryUsageCount[transaction.categoryId] || 0) + 1
    }
  })

  // Filter and sort categories by usage count
  const filteredCategories = categories
    .filter(c => c.type === type && !c.isDeleted)
    .sort((a, b) => {
      const countA = categoryUsageCount[a.id] || 0
      const countB = categoryUsageCount[b.id] || 0
      return countB - countA // Descending order (most used first)
    })

  const canSave = mode === 'reminder'
    ? reminderName.trim() && reminderCategory && date
    : amount > 0 && (mode === 'settleup' || categoryId)

  // Get expense categories for reminders
  const expenseCategories = categories.filter(c => c.type === 'expense' && !c.isDeleted)

  const currencySymbol = getCurrencyByCountry(data.profile?.country)

  const handleSave = async () => {
    if (savedRef.current) return
    if (mode === 'reminder') {
      const category = categories.find(c => c.id === reminderCategory)
      await onSave({
        name: reminderName.trim(),
        category: category?.name || '',
        categoryId: reminderCategory,
        date,
        remindDaysBefore: parseInt(remindDaysBefore),
        recurMonthly,
        note: note.trim() || null
      })
      showToast(`Reminder set for ${reminderName}`)
    } else {
      const category = categories.find(c => c.id === categoryId)

      // For settle-up mode, always use bank (no payment mode)
      const transactionData = {
        type,
        amount: parseFloat(amount),
        categoryId,
        category: category?.name || null,
        date,
        note: note.trim() || null,
        classification: category?.classification || null
      }

      // Add payment mode only for regular transactions (not settle-up)
      if (mode !== 'settleup') {
        transactionData.paymentMode = paymentMode
      }

      await onSave(transactionData)
      showToast(`Logged ${currencySymbol}${amount} · ${category?.name || 'Transaction'}`)
    }
    // Let "Saved" show for a moment, then close
    savedRef.current = true
    closeTimer.current = setTimeout(onClose, CLOSE_DELAY_MS)
  }

  const changeType = (next) => {
    if (next === type) return
    setType(next)
    setCategoryId('') // a category belongs to one type, so a new type needs a new choice
  }

  const submitOnEnter = (e) => {
    if (e.key === 'Enter' && canSave) {
      e.preventDefault()
      saveRef.current?.click()
    }
  }

  if (!isOpen) return null

  const isReminder = mode === 'reminder'
  const isSettle = mode === 'settleup'
  const incomeType = isSettle ? 'owed' : 'income'
  const expenseType = isSettle ? 'debt' : 'expense'
  const moneyIn = type === incomeType
  const tint = moneyIn ? 'var(--income)' : 'var(--expense)'
  const title = isReminder ? 'New reminder' : isSettle ? 'Settle up' : 'Add transaction'
  const accounts = accountOptions(data.settings)

  const missing = isReminder
    ? !reminderName.trim() ? 'Give the reminder a name' : !reminderCategory ? 'Choose a category' : ''
    : !(amount > 0) ? 'Enter an amount' : !isSettle && !categoryId ? 'Choose a category' : ''

  const dateChips = isReminder
    ? [{ label: 'Today', value: dayFromToday(0) }, { label: 'Tomorrow', value: dayFromToday(1) }, { label: 'In a week', value: dayFromToday(7) }]
    : [{ label: 'Today', value: dayFromToday(0) }, { label: 'Yesterday', value: dayFromToday(-1) }]
  const dateIsChip = dateChips.some(c => c.value === date)

  return (
    <>
      <style>{sheetCss}</style>
      <div
        className="bs-backdrop"
        onClick={onClose}
        aria-hidden="true"
        style={{ position: 'fixed', inset: 0, background: 'var(--scrim)', zIndex: 300 }}
      />
      <div
        ref={dialogRef}
        className="bs-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 301,
          maxWidth: theme.layout.maxWidth,
          margin: '0 auto',
          maxHeight: '92vh',
          display: 'flex',
          flexDirection: 'column',
          background: 'var(--surface)',
          borderRadius: `var(--radius-sheet) var(--radius-sheet) 0 0`,
          border: '1px solid var(--rule)',
          borderBottom: 'none',
          boxShadow: 'var(--shadow-3)'
        }}
      >
        <style>{`@supports (height: 1dvh) { .bs-sheet { max-height: 92dvh !important; } }`}</style>

        {/* Header: drag handle, title, close */}
        <div style={{ padding: `${theme.spacing.sm} ${theme.spacing.sm} 0 ${theme.spacing.xl}`, flexShrink: 0 }}>
          <div aria-hidden="true" style={{ width: 40, height: 4, background: 'var(--rule-strong)', borderRadius: 2, margin: `0 auto ${theme.spacing.xs}` }} />
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 id={titleId} style={{ fontSize: theme.typography.h4, color: 'var(--ink)' }}>{title}</h3>
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
              <LuX size={20} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrollable body */}
        <div style={{ flex: 1, minHeight: 0, overflowY: 'auto', overscrollBehavior: 'contain', padding: `${theme.spacing.md} ${theme.spacing.xl} ${theme.spacing.sm}` }}>
          {isReminder ? (
            <>
              <div style={groupStyle}>
                <label htmlFor="bs-reminder-name" style={labelStyle}>Name</label>
                <input
                  id="bs-reminder-name"
                  className="bs-field"
                  type="text"
                  value={reminderName}
                  onChange={e => setReminderName(e.target.value)}
                  onKeyDown={submitOnEnter}
                  autoFocus
                  placeholder="e.g. Pay electricity bill"
                />
              </div>

              <div style={groupStyle}>
                <span style={labelStyle}>Category</span>
                <CategoryPicker
                  value={reminderCategory}
                  onChange={setReminderCategory}
                  options={expenseCategories}
                  type="expense"
                  updateStore={updateStore}
                />
              </div>

              <DatePicker date={date} setDate={setDate} chips={dateChips} dateIsChip={dateIsChip} />

              <div style={groupStyle}>
                <span style={labelStyle}>Remind me before</span>
                <div role="radiogroup" aria-label="Days before" style={{ display: 'flex', flexWrap: 'wrap', gap: theme.spacing.sm }}>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(days => (
                    <button
                      key={days}
                      type="button"
                      role="radio"
                      aria-checked={remindDaysBefore === days}
                      className="bs-choice"
                      onClick={() => setRemindDaysBefore(days)}
                    >
                      {days} {days === 1 ? 'day' : 'days'}
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ ...groupStyle, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.md, padding: `${theme.spacing.sm} ${theme.spacing.md}`, border: '1px solid var(--rule)', borderRadius: 'var(--radius-control)', background: 'var(--surface-2)' }}>
                <div>
                  <div id="bs-repeat-label" style={{ fontSize: theme.typography.body, fontWeight: theme.typography.medium }}>Repeat monthly</div>
                  <div className="field-hint" style={{ marginTop: 0 }}>The reminder comes back each month.</div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={recurMonthly}
                  aria-labelledby="bs-repeat-label"
                  className="bs-switch"
                  onClick={() => setRecurMonthly(!recurMonthly)}
                />
              </div>

              <div style={groupStyle}>
                <label htmlFor="bs-note" style={labelStyle}>Notes (optional)</label>
                <input
                  id="bs-note"
                  className="bs-field"
                  type="text"
                  value={note}
                  onChange={e => setNote(e.target.value)}
                  onKeyDown={submitOnEnter}
                  placeholder="Add any additional details"
                />
              </div>
            </>
          ) : (
            <>
              {/* Income and expense (or owed and debt) */}
              <div role="radiogroup" aria-label={isSettle ? 'Direction' : 'Type'} style={{ display: 'flex', padding: 4, gap: 4, background: 'var(--surface-3)', borderRadius: 'var(--radius-card)', marginBottom: theme.spacing.xl }}>
                {[
                  { value: incomeType, label: isSettle ? 'Owed' : 'Income', icon: LuArrowDownLeft, colour: 'var(--income)' },
                  { value: expenseType, label: isSettle ? 'Debt' : 'Expense', icon: LuArrowUpRight, colour: 'var(--expense)' }
                ].map(opt => {
                  const Icon = opt.icon
                  const selected = type === opt.value
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => changeType(opt.value)}
                      style={{
                        flex: 1,
                        minHeight: 44,
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: theme.spacing.sm,
                        border: 'none',
                        borderRadius: 'var(--radius-control)',
                        background: selected ? 'var(--surface)' : 'transparent',
                        boxShadow: selected ? 'var(--shadow-1)' : 'none',
                        color: selected ? opt.colour : 'var(--muted)',
                        fontSize: theme.typography.body,
                        fontWeight: selected ? 600 : 500,
                        transition: theme.transitions.fast
                      }}
                    >
                      <Icon size={18} aria-hidden="true" />
                      {opt.label}
                    </button>
                  )
                })}
              </div>

              {/* Amount: the focus of the sheet */}
              <div style={{ ...groupStyle, textAlign: 'center' }}>
                <label htmlFor="bs-amount" style={{ ...labelStyle, marginBottom: theme.spacing.xs }}>Amount</label>
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: theme.spacing.xs }}>
                  <span className="money" aria-hidden="true" style={{ fontSize: 32, fontWeight: 600, color: amount ? tint : 'var(--faint)' }}>{currencySymbol}</span>
                  <input
                    id="bs-amount"
                    className="money"
                    type="number"
                    inputMode="decimal"
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    onKeyDown={submitOnEnter}
                    autoFocus
                    placeholder="0"
                    style={{
                      width: `${Math.min(Math.max(String(amount).length, 1), 10) + 1}ch`,
                      minWidth: '2.5ch',
                      maxWidth: '70%',
                      border: 'none',
                      background: 'transparent',
                      padding: 0,
                      fontSize: 48,
                      fontWeight: 600,
                      lineHeight: 1.2,
                      color: tint,
                      textAlign: 'left',
                      outline: 'none'
                    }}
                  />
                </div>
                <div className="ledger-rule" aria-hidden="true" style={{ width: 160, margin: `${theme.spacing.xs} auto 0` }} />
              </div>

              {/* Account */}
              {!isSettle && (
                <div style={groupStyle}>
                  <span style={labelStyle}>Account</span>
                  <div role="radiogroup" aria-label="Account" style={{ display: 'grid', gridTemplateColumns: `repeat(${accounts.length}, minmax(0, 1fr))`, gap: theme.spacing.sm }}>
                    {accounts.map(acc => {
                      const Icon = acc.icon
                      return (
                        <button
                          key={acc.id}
                          type="button"
                          role="radio"
                          aria-checked={paymentMode === acc.id}
                          className="bs-choice"
                          onClick={() => setPaymentMode(acc.id)}
                          style={{ flexDirection: 'column', gap: theme.spacing.xs, padding: `${theme.spacing.sm} ${theme.spacing.xs}`, minHeight: 68 }}
                        >
                          <span style={{ display: 'grid', placeItems: 'center', width: 32, height: 22, borderRadius: 5, background: `linear-gradient(135deg, ${acc.card.from}, ${acc.card.to})`, color: acc.card.ink }}>
                            <Icon size={14} aria-hidden="true" />
                          </span>
                          <span style={{ maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{acc.label}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}

              {/* Category */}
              {!isSettle && (
                <div style={groupStyle}>
                  <span style={labelStyle}>Category</span>
                  <CategoryPicker
                    value={categoryId}
                    onChange={setCategoryId}
                    options={filteredCategories}
                    type={type}
                    updateStore={updateStore}
                  />
                </div>
              )}

              <DatePicker date={date} setDate={setDate} chips={dateChips} dateIsChip={dateIsChip} />

              <div style={groupStyle}>
                <label htmlFor="bs-note" style={labelStyle}>Note (optional)</label>
                <input
                  id="bs-note"
                  className="bs-field"
                  type="text"
                  value={note}
                  onChange={e => setNote(e.target.value)}
                  onKeyDown={submitOnEnter}
                  placeholder="e.g. California burrito"
                />
              </div>
            </>
          )}
        </div>

        {/* Footer: always visible, clear of the home indicator */}
        <div style={{ flexShrink: 0, padding: `${theme.spacing.md} ${theme.spacing.xl} calc(${theme.spacing.lg} + env(safe-area-inset-bottom))`, borderTop: '1px solid var(--rule)', background: 'var(--surface)' }}>
          {!canSave && missing ? (
            <p className="field-hint" role="status" style={{ marginTop: 0, marginBottom: theme.spacing.sm, textAlign: 'center' }}>{missing} to save.</p>
          ) : null}
          <SaveButton ref={saveRef} onClick={handleSave} disabled={!canSave} />
        </div>
      </div>
    </>
  )
}

function DatePicker({ date, setDate, chips, dateIsChip }) {
  return (
    <div style={groupStyle}>
      <label htmlFor="bs-date" style={labelStyle}>Date</label>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: theme.spacing.sm }}>
        {chips.map(chip => (
          <button
            key={chip.label}
            type="button"
            className="bs-choice"
            aria-pressed={date === chip.value}
            onClick={() => setDate(chip.value)}
          >
            {chip.label}
          </button>
        ))}
        <input
          id="bs-date"
          className="bs-field"
          type="date"
          value={date}
          onChange={e => setDate(e.target.value)}
          aria-label="Pick another date"
          style={{
            flex: '1 1 140px',
            width: 'auto',
            minWidth: 0,
            ...(dateIsChip ? {} : { borderColor: 'var(--accent)', background: 'var(--accent-soft)', color: 'var(--accent-deep)', fontWeight: 600 })
          }}
        />
      </div>
    </div>
  )
}

function CategoryPicker({ value, onChange, options, type, updateStore }) {
  const [showAll, setShowAll] = useState(false)
  const [isAddingCategory, setIsAddingCategory] = useState(false)

  const selectedHidden = !showAll && options.findIndex(o => o.id === value) >= VISIBLE_CATEGORY_CHIPS
  const visible = showAll ? options : options.slice(0, VISIBLE_CATEGORY_CHIPS)
  const shown = selectedHidden ? [...visible, options.find(o => o.id === value)] : visible
  const hiddenCount = options.length - shown.length

  const handleSelect = (optionId) => {
    onChange(optionId)
    setIsAddingCategory(false)
  }

  return (
    <div>
      <div role="radiogroup" aria-label="Category" style={{ display: 'flex', flexWrap: 'wrap', gap: theme.spacing.sm }}>
        {shown.map(option => (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={value === option.id}
            className="bs-choice"
            onClick={() => handleSelect(option.id)}
          >
            {value === option.id ? <LuCheck size={16} aria-hidden="true" /> : null}
            {option.name}
          </button>
        ))}
        {hiddenCount > 0 && (
          <button type="button" className="bs-choice" onClick={() => setShowAll(true)}>
            {hiddenCount} more
          </button>
        )}
        {!isAddingCategory && (
          <button type="button" className="bs-choice bs-choice--dashed" onClick={() => setIsAddingCategory(true)}>
            <LuPlus size={16} aria-hidden="true" />
            New category
          </button>
        )}
      </div>
      {options.length === 0 && !isAddingCategory ? (
        <p className="field-hint">No categories yet. Add one to continue.</p>
      ) : null}
      {isAddingCategory && (
        <AddCategoryForm
          onClose={() => setIsAddingCategory(false)}
          onSelect={handleSelect}
          type={type}
          updateStore={updateStore}
        />
      )}
    </div>
  )
}

function AddCategoryForm({ onClose, onSelect, type, updateStore }) {
  const [newName, setNewName] = useState('')
  const [classification, setClassification] = useState('need')
  const inputRef = useRef(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const handleAdd = async () => {
    if (!newName.trim()) return

    const newCategory = {
      id: uuidv4(),
      name: newName.trim(),
      type,
      classification: type === 'expense' ? classification : null,
      isDefault: false
    }

    // Save to Supabase
    try {
      await DataRepository.addCategory(newCategory)
    } catch (error) {
      console.error('Error adding category to Supabase:', error)
    }

    updateStore(current => ({
      ...current,
      payments: {
        ...current.payments,
        categories: [...current.payments.categories, newCategory]
      }
    }))

    onSelect(newCategory.id)
    onClose()
  }

  return (
    <div style={{ marginTop: theme.spacing.md, padding: theme.spacing.md, border: '1px dashed var(--rule-strong)', borderRadius: 'var(--radius-control)', background: 'var(--surface-2)' }}>
      <label htmlFor="bs-new-category" style={labelStyle}>New {type} category</label>
      <input
        id="bs-new-category"
        ref={inputRef}
        className="bs-field"
        type="text"
        value={newName}
        onChange={e => setNewName(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); handleAdd() }
          if (e.key === 'Escape') { e.preventDefault(); onClose() }
        }}
        placeholder="Category name"
        style={{ marginBottom: theme.spacing.md }}
      />

      {type === 'expense' && (
        <div role="radiogroup" aria-label="Need or want" style={{ display: 'flex', gap: theme.spacing.sm, marginBottom: theme.spacing.md }}>
          {[{ id: 'need', label: 'Need' }, { id: 'want', label: 'Want' }].map(opt => (
            <button
              key={opt.id}
              type="button"
              role="radio"
              aria-checked={classification === opt.id}
              className="bs-choice"
              onClick={() => setClassification(opt.id)}
              style={{ flex: 1 }}
            >
              {opt.label}
            </button>
          ))}
        </div>
      )}

      <div style={{ display: 'flex', gap: theme.spacing.sm }}>
        <button type="button" className="btn btn--secondary" style={{ flex: 1 }} onClick={onClose}>
          Cancel
        </button>
        <button type="button" className="btn btn--primary" style={{ flex: 1 }} onClick={handleAdd} disabled={!newName.trim()}>
          Add category
        </button>
      </div>
    </div>
  )
}
