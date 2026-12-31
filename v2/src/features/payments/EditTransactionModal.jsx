import { useState } from 'react'
import { createPortal } from 'react-dom'
import { LuX, LuTrash2 } from 'react-icons/lu'
import { SaveButton, Button, Field } from '../common/ui'
import theme from '../../theme'

export default function EditTransactionModal({ transaction, categories, onSave, onClose, onDelete }) {
  const [amount, setAmount] = useState(transaction.amount.toString())
  const [categoryId, setCategoryId] = useState(transaction.categoryId || '')
  const [date, setDate] = useState(transaction.date)
  const [note, setNote] = useState(transaction.note || '')

  const filteredCategories = categories.filter(c => c.type === transaction.type && !c.isDeleted)
  const isBalanceTransaction = transaction.note?.startsWith('Balance of ')
  const canSave = amount > 0 && (isBalanceTransaction || categoryId)
  const isIncome = transaction.type === 'income'

  const handleSave = () => {
    const category = categoryId ? categories.find(c => c.id === categoryId) : null
    return onSave({
      ...transaction,
      amount: parseFloat(amount),
      categoryId: categoryId || null,
      date,
      note: note.trim() || null,
      classification: category?.classification || null
    })
  }

  const inputStyle = { width: '100%', boxSizing: 'border-box', minHeight: 48, padding: `0 ${theme.spacing.md}`, fontSize: theme.typography.h6 }

  return createPortal(
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'var(--scrim)', zIndex: 300 }} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="edit-transaction-title"
        style={{
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          background: 'var(--surface)',
          borderRadius: `${theme.borderRadius.xxxl} ${theme.borderRadius.xxxl} 0 0`,
          padding: `${theme.spacing.md} ${theme.spacing.xl} ${theme.spacing.xl}`,
          zIndex: 301,
          maxWidth: theme.layout.maxWidth,
          margin: '0 auto',
          maxHeight: '90vh',
          overflowY: 'auto',
          boxShadow: 'var(--shadow-3)'
        }}
      >
        <div style={{ width: 40, height: 4, background: 'var(--rule-strong)', borderRadius: 2, margin: `0 auto ${theme.spacing.md}` }} />

        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: theme.spacing.lg }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: theme.spacing.sm }}>
            <h3 id="edit-transaction-title" style={{ margin: 0, fontFamily: 'var(--font-display)', fontSize: theme.typography.h4, fontWeight: 600, color: 'var(--ink)' }}>
              Edit transaction
            </h3>
            <span className={`chip ${isIncome ? 'chip--income' : 'chip--expense'}`}>{isIncome ? 'Income' : 'Expense'}</span>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <LuX size={20} aria-hidden="true" />
          </button>
        </div>

        <div style={{ background: 'var(--surface-2)', border: '1px solid var(--rule)', borderRadius: theme.borderRadius.lg, padding: `${theme.spacing.md} ${theme.spacing.lg} ${theme.spacing.lg}`, marginBottom: theme.spacing.lg }}>
          <label className="field-label" htmlFor="edit-amount">Amount</label>
          <input
            id="edit-amount"
            className="money"
            type="number"
            inputMode="decimal"
            value={amount}
            onChange={e => setAmount(e.target.value)}
            placeholder="0"
            style={{
              ...inputStyle,
              minHeight: 60,
              padding: 0,
              border: 'none',
              background: 'transparent',
              fontSize: theme.typography.h2,
              fontWeight: 600,
              color: isIncome ? 'var(--income)' : 'var(--expense)'
            }}
          />
        </div>

        <Field label={isBalanceTransaction ? 'Category (optional for balance transactions)' : 'Category'} htmlFor="edit-category">
          <select id="edit-category" value={categoryId} onChange={e => setCategoryId(e.target.value)} style={inputStyle}>
            {isBalanceTransaction && <option value="">No category</option>}
            {filteredCategories.map(cat => (
              <option key={cat.id} value={cat.id}>{cat.name}</option>
            ))}
          </select>
        </Field>

        <Field label="Date" htmlFor="edit-date">
          <input id="edit-date" type="date" value={date} onChange={e => setDate(e.target.value)} style={inputStyle} />
        </Field>

        <Field label="Note (optional)" htmlFor="edit-note">
          <input id="edit-note" type="text" value={note} onChange={e => setNote(e.target.value)} placeholder="e.g. California burrito" style={inputStyle} />
        </Field>

        <div style={{ display: 'flex', flexDirection: 'column', gap: theme.spacing.sm }}>
          <SaveButton onClick={handleSave} disabled={!canSave} label="Save changes" />
          <div style={{ display: 'flex', gap: theme.spacing.sm }}>
            <Button variant="secondary" block onClick={onClose}>Cancel</Button>
            {onDelete ? (
              <Button variant="danger" block onClick={() => onDelete(transaction)}>
                <LuTrash2 size={18} aria-hidden="true" />
                Delete
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </>,
    document.body
  )
}
