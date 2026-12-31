import { useState, useMemo, useEffect } from 'react'
import { LuListFilter, LuX, LuTrash2, LuLandmark, LuBanknote, LuCreditCard, LuSearchX, LuReceipt } from 'react-icons/lu'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatDate } from '../../utils/formatDate'
import { Button, Field, EmptyState, Skeleton, confirmDialog } from '../common/ui'
import theme from '../../theme'

const TYPE_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'income', label: 'Income' },
  { value: 'expense', label: 'Expense' },
  { value: 'balance', label: 'Balance' }
]
const CLASSIFICATION_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'need', label: 'Needs' },
  { value: 'want', label: 'Wants' }
]
const OPERATOR_OPTIONS = [
  { value: 'more', label: '>', name: 'More than' },
  { value: 'less', label: '<', name: 'Less than' },
  { value: 'equal', label: '=', name: 'Equal to' }
]
const QUICK_FILTER_LABELS = { income: 'Income only', expense: 'Expenses only', balance: 'Balance entries' }

/** The icon and card colours for the account a transaction belongs to */
function modeLook(mode) {
  switch (mode) {
    case 'cash': return { Icon: LuBanknote, card: theme.accountCards.cash }
    case 'credit': return { Icon: LuCreditCard, card: theme.accountCards.credit }
    case 'bank2': return { Icon: LuLandmark, card: theme.accountCards.bank2 }
    case 'bank':
    default: return { Icon: LuLandmark, card: theme.accountCards.bank }
  }
}

/** Work out what a row shows: its name, whether a category name is missing, and the signed amount */
function describeTransaction(t, category) {
  const isBalanceTransaction = t.note?.startsWith('Balance of ')
  const isBalanceUpdate = t.isBalanceUpdate || false
  const isMonthBalance = t.categoryId === 'month-balance'
  const isInitialBalance = t.categoryId === 'initial-balance'
  const isCashBalance = t.categoryId === 'cash-balance'
  const isCashBalanceUpdate = t.categoryId === 'cash-balance-update'
  const isBank2Balance = t.categoryId === 'bank2-balance'
  const isBank2BalanceUpdate = t.categoryId === 'bank2-balance-update'

  let name
  let needsCategory = false
  if (t.isCarryForward) {
    // Balance carried in from the previous month. Not something the user typed.
    name = t.category || 'Balance brought forward'
  } else if (isInitialBalance) {
    name = 'Initial balance'
  } else if (isMonthBalance) {
    name = t.category || 'Balance'
  } else if (isCashBalanceUpdate) {
    name = 'Cash balance updated'
  } else if (isCashBalance) {
    name = 'Cash balance'
  } else if (isBank2BalanceUpdate) {
    name = 'Bank 2 balance update'
  } else if (isBank2Balance) {
    name = 'Bank 2 balance'
  } else if (isBalanceTransaction) {
    name = 'Balance transaction'
  } else if (isBalanceUpdate) {
    name = 'Balance updated'
  } else if (!category && t.categoryId) {
    // Has a category id but no category name: the user can add the name
    name = 'Category name missing'
    needsCategory = true
  } else {
    name = category?.name || 'Unknown'
  }

  // Initial balance and month balance: always shown as money in.
  // Manual balance updates: sign follows the change. Everything else follows its type.
  const isManualBalanceUpdate = isBalanceUpdate && t.categoryId === 'balance-update'
  const isManualCashBalanceUpdate = isCashBalanceUpdate || isBank2BalanceUpdate

  const positive = (isMonthBalance || isInitialBalance || isCashBalance || isBank2Balance)
    ? true
    : (isManualBalanceUpdate || isManualCashBalanceUpdate)
    ? t.balanceChange >= 0
    : t.type === 'income'

  const amountToShow = (isBalanceUpdate || isMonthBalance || isInitialBalance || isCashBalance || isCashBalanceUpdate || isBank2Balance)
    ? Math.abs(t.balanceChange || t.amount)
    : t.amount

  return { name, needsCategory, positive, amountToShow }
}

const chipButton = (selected, disabled) => ({
  minHeight: 36,
  padding: `0 ${theme.spacing.md}`,
  borderRadius: 'var(--radius-pill)',
  border: `1px solid ${selected ? 'transparent' : 'var(--rule-strong)'}`,
  background: selected ? 'var(--accent-soft)' : 'var(--surface)',
  color: selected ? 'var(--accent-deep)' : 'var(--ink-2)',
  fontFamily: 'inherit',
  fontSize: theme.typography.bodySmall,
  fontWeight: 500,
  cursor: disabled ? 'not-allowed' : 'pointer',
  opacity: disabled ? 0.45 : 1
})

function ChipGroup({ options, value, onChange, disabled, label }) {
  return (
    <div role="group" aria-label={label} style={{ display: 'flex', flexWrap: 'wrap', gap: theme.spacing.sm }}>
      {options.map(option => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          disabled={disabled}
          onClick={() => onChange(option.value)}
          style={chipButton(value === option.value, disabled)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

/** A steady colour per category name, from the chart colours */
function categoryHue(name) {
  let h = 0
  for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return `var(--cat-${(h % 6) + 1})`
}

export default function PaymentsHistory({
  allTransactions,
  categories,
  country,
  onDelete,
  onEdit,
  quickFilter,
  onClearQuickFilter,
  onAdd,
  appliedCategoryFilter,
  appliedClassificationFilter,
  appliedTypeFilter,
  onAddCategory
}) {
  const [showFilters, setShowFilters] = useState(false)
  const [typeFilter, setTypeFilter] = useState('all')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [classificationFilter, setClassificationFilter] = useState('all')
  const [amountOperator, setAmountOperator] = useState('more')
  const [amountValue, setAmountValue] = useState('')
  const [addCategoryModal, setAddCategoryModal] = useState(null) // { transaction, categoryId }

  // Update filters when navigation props change
  useEffect(() => {
    if (appliedTypeFilter || appliedCategoryFilter || appliedClassificationFilter) {
      setShowFilters(true)
      setTypeFilter(appliedTypeFilter || 'all')
      setCategoryFilter(appliedCategoryFilter || 'all')
      setClassificationFilter(appliedClassificationFilter || 'all')
    }
  }, [appliedTypeFilter, appliedCategoryFilter, appliedClassificationFilter])

  const transactions = useMemo(() => {
    let filtered = [...(allTransactions || [])]

    // Quick filter from stat cards or navigation (applies first)
    if (quickFilter) {
      if (quickFilter === 'income') {
        filtered = filtered.filter(t => t.type === 'income' && !t.isBalanceUpdate && t.categoryId !== 'month-balance' && t.categoryId !== 'initial-balance' && t.categoryId !== 'cash-balance')
      } else if (quickFilter === 'expense') {
        filtered = filtered.filter(t => t.type === 'expense' && !t.isBalanceUpdate && t.categoryId !== 'month-balance' && t.categoryId !== 'initial-balance' && t.categoryId !== 'cash-balance')
      } else if (quickFilter === 'balance') {
        filtered = filtered.filter(t => t.isBalanceUpdate || t.categoryId === 'month-balance' || t.categoryId === 'initial-balance' || t.categoryId === 'balance-update' || t.categoryId === 'cash-balance')
      }
      // Don't return early - apply additional filters below
    }

    // Type filter (only if no quickFilter)
    if (!quickFilter && typeFilter !== 'all') {
      if (typeFilter === 'balance') {
        filtered = filtered.filter(t => t.isBalanceUpdate || t.categoryId === 'month-balance' || t.categoryId === 'initial-balance' || t.categoryId === 'balance-update' || t.categoryId === 'cash-balance')
      } else {
        filtered = filtered.filter(t => t.type === typeFilter && !t.isBalanceUpdate && t.categoryId !== 'month-balance' && t.categoryId !== 'initial-balance' && t.categoryId !== 'cash-balance')
      }
    }

    // Category filter (applies after quick filter or type filter)
    if (categoryFilter !== 'all') {
      filtered = filtered.filter(t => t.categoryId === categoryFilter)
    }

    // Classification filter (needs/wants) (applies after other filters)
    if (classificationFilter !== 'all') {
      filtered = filtered.filter(t => t.classification === classificationFilter)
    }

    // Amount filter
    if (amountValue && !isNaN(parseFloat(amountValue))) {
      const amount = parseFloat(amountValue)
      filtered = filtered.filter(t => {
        if (amountOperator === 'more') return t.amount > amount
        if (amountOperator === 'less') return t.amount < amount
        if (amountOperator === 'equal') return t.amount === amount
        return true
      })
    }

    return filtered
  }, [allTransactions, typeFilter, categoryFilter, classificationFilter, amountOperator, amountValue, quickFilter])

  // Calculate filtered total (only for specific filters, not amount filters)
  const filteredTotal = useMemo(() => {
    const hasRelevantFilter = quickFilter || typeFilter !== 'all' || categoryFilter !== 'all' || classificationFilter !== 'all'
    if (!hasRelevantFilter) return null

    return transactions.reduce((sum, t) => {
      if (t.type === 'income' && !t.isBalanceUpdate && t.categoryId !== 'month-balance' && t.categoryId !== 'initial-balance' && t.categoryId !== 'cash-balance') {
        return sum + t.amount
      } else if (t.type === 'expense' && !t.isBalanceUpdate && t.categoryId !== 'month-balance' && t.categoryId !== 'initial-balance' && t.categoryId !== 'cash-balance') {
        return sum - t.amount
      } else if (t.isBalanceUpdate || t.categoryId === 'month-balance' || t.categoryId === 'initial-balance' || t.categoryId === 'balance-update' || t.categoryId === 'cash-balance') {
        return sum + (t.balanceChange || t.amount)
      }
      return sum
    }, 0)
  }, [transactions, quickFilter, typeFilter, categoryFilter, classificationFilter])

  // Determine the prefix for the total
  const getTotalDisplay = () => {
    if (filteredTotal === null) return null

    // For income filters
    if (quickFilter === 'income' || (typeFilter === 'income' && !quickFilter)) {
      return { prefix: '+', color: 'var(--income)' }
    }
    // For expense filters
    if (quickFilter === 'expense' || (typeFilter === 'expense' && !quickFilter)) {
      return { prefix: '−', color: 'var(--expense)' }
    }
    // For balance or mixed
    return { prefix: '', color: 'var(--ink)' }
  }

  const clearFilters = () => {
    setTypeFilter('all')
    setCategoryFilter('all')
    setClassificationFilter('all')
    setAmountValue('')
  }

  // Get available categories based on type filter
  const availableCategories = useMemo(() => {
    if (typeFilter === 'all') return categories
    return categories.filter(c => c.type === typeFilter && !c.isDeleted)
  }, [categories, typeFilter])

  // Check if classification filter should be enabled
  const isClassificationEnabled = typeFilter === 'expense' || typeFilter === 'all'

  // Reset dependent filters when type changes
  const handleTypeFilterChange = (newType) => {
    setTypeFilter(newType)
    setCategoryFilter('all')
    if (newType === 'income' || newType === 'balance') {
      setClassificationFilter('all')
    }
  }

  const handleCategoryFilterChange = (newCategory) => {
    setCategoryFilter(newCategory)
  }

  const handleClassificationFilterChange = (newClassification) => {
    if (isClassificationEnabled) {
      setClassificationFilter(newClassification)
    }
  }

  const handleAmountOperatorChange = (newOperator) => {
    setAmountOperator(newOperator)
  }

  const groupedTransactions = useMemo(() => {
    const groups = {}
    transactions
      .sort((a, b) => {
        // First sort by date (newest dates first)
        const dateCompare = new Date(b.date) - new Date(a.date)
        if (dateCompare !== 0) return dateCompare
        // Within same date, sort by timestamp (newest first)
        return (b.timestamp || 0) - (a.timestamp || 0)
      })
      .forEach(t => {
        if (!groups[t.date]) groups[t.date] = []
        groups[t.date].push(t)
      })
    return groups
  }, [transactions])

  const handleDelete = async (t, name, amountText) => {
    const ok = await confirmDialog({
      title: 'Delete this transaction?',
      message: `${name} for ${amountText} will be removed from your history and your balances will be recalculated. This cannot be undone.`,
      confirmLabel: 'Delete',
      destructive: true
    })
    if (ok) onDelete(t.id)
  }

  // Filters that are applied, shown as chips that can each be cleared
  const appliedChips = []
  if (quickFilter) {
    appliedChips.push({ key: 'quick', label: QUICK_FILTER_LABELS[quickFilter] || quickFilter, clear: () => onClearQuickFilter?.() })
  }
  if (typeFilter !== 'all' && !quickFilter) {
    appliedChips.push({ key: 'type', label: TYPE_OPTIONS.find(o => o.value === typeFilter)?.label, clear: () => handleTypeFilterChange('all') })
  }
  if (categoryFilter !== 'all') {
    appliedChips.push({ key: 'category', label: availableCategories.find(c => c.id === categoryFilter)?.name || 'Category', clear: () => handleCategoryFilterChange('all') })
  }
  if (classificationFilter !== 'all') {
    appliedChips.push({ key: 'class', label: CLASSIFICATION_OPTIONS.find(o => o.value === classificationFilter)?.label, clear: () => setClassificationFilter('all') })
  }
  if (amountValue && !isNaN(parseFloat(amountValue))) {
    appliedChips.push({ key: 'amount', label: `Amount ${OPERATOR_OPTIONS.find(o => o.value === amountOperator)?.label} ${amountValue}`, clear: () => setAmountValue('') })
  }
  const hasFilters = appliedChips.length > 0
  const clearEverything = () => {
    clearFilters()
    onClearQuickFilter?.()
  }

  const totalDisplay = getTotalDisplay()

  if (!allTransactions) {
    return (
      <div className="card" style={{ padding: theme.spacing.lg, display: 'flex', flexDirection: 'column', gap: theme.spacing.lg }} aria-busy="true">
        {[0, 1, 2, 3, 4].map(i => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: theme.spacing.md }}>
            <Skeleton width={40} height={40} />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: theme.spacing.xs }}>
              <Skeleton width="55%" height={14} />
              <Skeleton width="35%" height={12} />
            </div>
            <Skeleton width={64} height={16} />
          </div>
        ))}
      </div>
    )
  }

  const dayEntries = Object.entries(groupedTransactions)

  return (
    <div style={{ position: 'relative' }}>
      {/* Toolbar: how many rows, and the filter button */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: theme.spacing.sm }}>
        <span style={{ fontSize: theme.typography.bodySmall, color: 'var(--muted)' }}>
          {transactions.length} {transactions.length === 1 ? 'transaction' : 'transactions'}
        </span>
        <Button
          variant={showFilters || hasFilters ? 'secondary' : 'ghost'}
          size="small"
          onClick={() => setShowFilters(!showFilters)}
          aria-expanded={showFilters}
        >
          <LuListFilter size={18} aria-hidden="true" />
          Filter
          {hasFilters ? <span className="chip chip--accent" style={{ minHeight: 20, padding: '0 7px' }}>{appliedChips.length}</span> : null}
        </Button>
      </div>

      {/* Applied filters, each can be cleared on its own */}
      {hasFilters && (
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: theme.spacing.sm, marginBottom: theme.spacing.md }}>
          {appliedChips.map(chip => (
            <button
              key={chip.key}
              type="button"
              onClick={chip.clear}
              aria-label={`Remove filter ${chip.label}`}
              className="chip chip--accent"
              style={{ minHeight: 32, gap: theme.spacing.xs, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontWeight: 500 }}
            >
              {chip.label}
              <LuX size={14} aria-hidden="true" />
            </button>
          ))}
          <button type="button" onClick={clearEverything} style={{ minHeight: 32, background: 'none', border: 'none', color: 'var(--accent)', fontFamily: 'inherit', fontSize: theme.typography.bodySmall, fontWeight: 600, cursor: 'pointer' }}>
            Clear all
          </button>
        </div>
      )}

      {/* Filter panel */}
      {showFilters && (
        <div className="card" style={{ padding: theme.spacing.lg, marginBottom: theme.spacing.lg }}>
          <Field label="Type" style={{ marginBottom: theme.spacing.md }}>
            <ChipGroup label="Type" options={TYPE_OPTIONS} value={typeFilter} onChange={handleTypeFilterChange} />
          </Field>

          <Field label="Category" htmlFor="filter-category" style={{ marginBottom: theme.spacing.md }}>
            <select
              id="filter-category"
              value={categoryFilter}
              onChange={e => handleCategoryFilterChange(e.target.value)}
              style={{ width: '100%', boxSizing: 'border-box', minHeight: 44, padding: `0 ${theme.spacing.md}`, fontSize: theme.typography.body }}
            >
              <option value="all">All categories</option>
              {availableCategories.map(cat => (
                <option key={cat.id} value={cat.id}>{cat.name}</option>
              ))}
            </select>
          </Field>

          <Field
            label="Classification"
            hint={isClassificationEnabled ? undefined : 'Needs and wants apply to expenses only'}
            style={{ marginBottom: theme.spacing.md }}
          >
            <ChipGroup
              label="Classification"
              options={CLASSIFICATION_OPTIONS}
              value={classificationFilter}
              onChange={handleClassificationFilterChange}
              disabled={!isClassificationEnabled}
            />
          </Field>

          <Field label="Amount" htmlFor="filter-amount" style={{ marginBottom: theme.spacing.lg }}>
            <div style={{ display: 'flex', gap: theme.spacing.sm, alignItems: 'center' }}>
              <div role="group" aria-label="Amount comparison" style={{ display: 'flex', gap: theme.spacing.xs }}>
                {OPERATOR_OPTIONS.map(op => (
                  <button
                    key={op.value}
                    type="button"
                    aria-pressed={amountOperator === op.value}
                    aria-label={op.name}
                    onClick={() => handleAmountOperatorChange(op.value)}
                    style={{ ...chipButton(amountOperator === op.value), minWidth: 44, minHeight: 44, padding: 0, borderRadius: 'var(--radius-control)' }}
                  >
                    {op.label}
                  </button>
                ))}
              </div>
              <input
                id="filter-amount"
                className="money"
                type="number"
                inputMode="decimal"
                placeholder="0"
                value={amountValue}
                onChange={e => setAmountValue(e.target.value)}
                style={{ flex: 1, minWidth: 0, boxSizing: 'border-box', minHeight: 44, padding: `0 ${theme.spacing.md}`, fontSize: theme.typography.body }}
              />
            </div>
          </Field>

          <Button variant="secondary" block onClick={clearEverything} disabled={!hasFilters}>
            Clear filters
          </Button>
        </div>
      )}

      {dayEntries.length === 0 ? (
        <div className="card">
          {hasFilters ? (
            <EmptyState
              icon={LuSearchX}
              title="No transactions match"
              body="Nothing in this period fits the filters you have applied."
              actionLabel="Clear filters"
              onAction={clearEverything}
            />
          ) : (
            <EmptyState
              icon={LuReceipt}
              title="No transactions for this period"
              body="Money in and out of this account will appear here, newest first."
              actionLabel={onAdd ? 'Add a transaction' : undefined}
              onAction={onAdd}
            />
          )}
        </div>
      ) : (
        dayEntries.map(([date, txns]) => {
          const rows = txns.map(t => ({ t, category: categories.find(c => c.id === t.categoryId) }))
            .map(({ t, category }) => ({ t, ...describeTransaction(t, category) }))
          const dayNet = rows.reduce((sum, r) => sum + (r.positive ? r.amountToShow : -r.amountToShow), 0)

          return (
            <section key={date} style={{ marginBottom: theme.spacing.lg }}>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', padding: `0 52px ${theme.spacing.xs} ${theme.spacing.xs}` }}>
                <h3 style={{ margin: 0, fontSize: theme.typography.bodySmall, fontWeight: 600, color: 'var(--ink-2)' }}>{formatDate(date)}</h3>
                <span className="money" style={{ fontSize: theme.typography.caption, color: 'var(--muted)' }}>
                  {dayNet < 0 ? '−' : ''}{formatCurrency(Math.abs(dayNet), country)}
                </span>
              </div>

              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                {rows.map(({ t, name, needsCategory, positive, amountToShow }, index) => {
                  const { Icon, card } = modeLook(t.paymentMode || 'bank')
                  const amountText = `${positive ? '+' : '−'}${formatCurrency(amountToShow, country)}`
                  // Show the note only when it adds something to the name
                  const showNote = t.note && t.note.trim().toLowerCase() !== name.trim().toLowerCase()

                  return (
                    <div
                      key={t.id}
                      style={{ display: 'flex', alignItems: 'center', gap: theme.spacing.xs, borderTop: index === 0 ? 'none' : '1px solid var(--rule)', paddingRight: theme.spacing.xs }}
                    >
                      <button
                        type="button"
                        onClick={() => onEdit(t)}
                        aria-label={`Edit ${name}, ${amountText}`}
                        style={{
                          flex: 1,
                          minWidth: 0,
                          display: 'flex',
                          alignItems: 'center',
                          gap: theme.spacing.md,
                          minHeight: 60,
                          padding: `${theme.spacing.sm} 0 ${theme.spacing.sm} ${theme.spacing.md}`,
                          background: 'none',
                          border: 'none',
                          textAlign: 'left',
                          cursor: 'pointer',
                          fontFamily: 'inherit',
                          color: 'inherit'
                        }}
                      >
                        {t.isBalanceUpdate ? (
                          <span
                            aria-hidden="true"
                            style={{ display: 'grid', placeItems: 'center', width: 40, height: 40, borderRadius: 12, background: `linear-gradient(135deg, ${card.from}, ${card.to})`, color: card.ink, flexShrink: 0 }}
                          >
                            <Icon size={18} />
                          </span>
                        ) : (
                          <span
                            aria-hidden="true"
                            style={{ display: 'grid', placeItems: 'center', width: 40, height: 40, borderRadius: 12, background: `color-mix(in srgb, ${categoryHue(name)} 14%, var(--surface))`, color: categoryHue(name), fontSize: 15, fontWeight: 600, flexShrink: 0 }}
                          >
                            {String(name).trim().charAt(0).toUpperCase()}
                          </span>
                        )}
                        <span style={{ flex: 1, minWidth: 0 }}>
                          <span style={{ display: 'block', fontSize: theme.typography.body, fontWeight: 500, color: needsCategory ? 'var(--muted)' : 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {name}
                          </span>
                          {showNote ? (
                            <span style={{ display: 'block', fontSize: theme.typography.caption, color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {t.note}
                            </span>
                          ) : null}
                        </span>
                        <span className="money" style={{ fontSize: theme.typography.body, fontWeight: 600, color: positive ? 'var(--income)' : 'var(--ink)', flexShrink: 0 }}>
                          {amountText}
                        </span>
                      </button>

                      {needsCategory ? (
                        <Button variant="secondary" size="small" onClick={() => setAddCategoryModal({ transaction: t, categoryId: t.categoryId })}>
                          Add name
                        </Button>
                      ) : null}

                      <button
                        type="button"
                        className="icon-btn icon-btn--danger icon-btn--quiet"
                        onClick={() => handleDelete(t, name, amountText)}
                        aria-label={`Delete ${name}`}
                      >
                        <LuTrash2 size={16} aria-hidden="true" />
                      </button>
                    </div>
                  )
                })}
              </div>
            </section>
          )
        })
      )}

      {/* Total of what the filters show */}
      {filteredTotal !== null && totalDisplay && (
        <div
          className="card"
          style={{
            position: 'sticky',
            bottom: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: `${theme.spacing.md} ${theme.spacing.lg}`,
            boxShadow: 'var(--shadow-2)'
          }}
        >
          <span style={{ fontSize: theme.typography.bodySmall, color: 'var(--muted)' }}>Total of filtered</span>
          <span className="money" style={{ fontSize: theme.typography.h4, fontWeight: 600, color: totalDisplay.color }}>
            {totalDisplay.prefix}{formatCurrency(Math.abs(filteredTotal), country)}
          </span>
        </div>
      )}

      {/* Add Category Modal */}
      {addCategoryModal && (
        <AddCategoryModal
          categoryId={addCategoryModal.categoryId}
          transaction={addCategoryModal.transaction}
          onSave={(categoryName) => {
            onAddCategory(addCategoryModal.categoryId, categoryName, addCategoryModal.transaction)
            setAddCategoryModal(null)
          }}
          onClose={() => setAddCategoryModal(null)}
        />
      )}
    </div>
  )
}

// Add Category Modal Component
function AddCategoryModal({ onSave, onClose }) {
  const [categoryName, setCategoryName] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (categoryName.trim()) {
      onSave(categoryName.trim())
    }
  }

  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'var(--scrim)', zIndex: 300 }} />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-category-title"
        style={{
          position: 'fixed',
          top: '50%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: `calc(100% - ${theme.spacing.xxl})`,
          maxWidth: 400,
          boxSizing: 'border-box',
          background: 'var(--surface)',
          borderRadius: theme.borderRadius.xxxl,
          padding: theme.spacing.xl,
          boxShadow: theme.shadows.strong,
          zIndex: 301
        }}
      >
        <h2 id="add-category-title" style={{ margin: `0 0 ${theme.spacing.xs} 0`, fontFamily: 'var(--font-display)', fontSize: theme.typography.h4, fontWeight: 600, color: 'var(--ink)' }}>
          Add category name
        </h2>
        <p style={{ margin: `0 0 ${theme.spacing.lg} 0`, fontSize: theme.typography.bodySmall, color: 'var(--muted)', lineHeight: 1.5 }}>
          This transaction is missing a category name. Enter a name for this category.
        </p>

        <form onSubmit={handleSubmit}>
          <Field label="Category name" htmlFor="add-category-name">
            <input
              id="add-category-name"
              type="text"
              value={categoryName}
              onChange={(e) => setCategoryName(e.target.value)}
              placeholder="Category name"
              autoFocus
              style={{ width: '100%', boxSizing: 'border-box', minHeight: 48, padding: `0 ${theme.spacing.md}`, fontSize: theme.typography.body }}
            />
          </Field>

          <div style={{ display: 'flex', gap: theme.spacing.sm }}>
            <Button variant="secondary" block onClick={onClose}>Cancel</Button>
            <Button type="submit" block disabled={!categoryName.trim()}>Save</Button>
          </div>
        </form>
      </div>
    </>
  )
}
