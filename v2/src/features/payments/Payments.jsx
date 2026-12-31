import { orderedCardKeys } from '../dashboard/cardReorder'
import { useState, useMemo, useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import PaymentsHistory from './PaymentsHistory'
import EditTransactionModal from './EditTransactionModal'
import AddTransactionButton from '../common/AddTransactionButton'
import PeriodSelector from './PeriodSelector'
import { formatLargeNumber } from '../../utils/formatLargeNumber'
import { useFinancials } from '../../hooks/useFinancials'
import { calculateStats } from '../../services/financialCalculations'
import theme, { componentStyles } from '../../theme'
import * as DataRepository from '../../repositories/dataRepository'
import { LuLandmark, LuBanknote, LuCreditCard, LuArrowDownLeft, LuArrowUpRight } from 'react-icons/lu'
import { confirmDialog } from '../common/ui'
import { showToast } from '../common/Toast'

/** Icon and card colours for each account tab */
const ACCOUNT_LOOK = {
  bank: { Icon: LuLandmark, card: theme.accountCards.bank },
  bank2: { Icon: LuLandmark, card: theme.accountCards.bank2 },
  cash: { Icon: LuBanknote, card: theme.accountCards.cash },
  credit: { Icon: LuCreditCard, card: theme.accountCards.credit }
}

/** Payment tabs in the same order as the dashboard cards */
function sortMethods(methods, settings) {
  const enabled = { bank: true, bank2: !!settings?.isBank2Enabled, credit: !!settings?.isCreditEnabled, cash: !!settings?.isCashEnabled }
  const order = orderedCardKeys(settings?.cardOrder, enabled)
  return [...methods].sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type))
}

export default function Payments({ data, updateStore, onDelete, onOpenBottomSheet }) {
  const location = useLocation()
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [isYearly, setIsYearly] = useState(false)
  const [editingTransaction, setEditingTransaction] = useState(null)
  const [activeFilter, setActiveFilter] = useState(null)
  const [appliedCategoryFilter, setAppliedCategoryFilter] = useState(null)
  const [appliedClassificationFilter, setAppliedClassificationFilter] = useState(null)
  const [appliedTypeFilter, setAppliedTypeFilter] = useState(null)
  const [currentPaymentIndex, setCurrentPaymentIndex] = useState(0)
  const paymentCarouselRef = useRef(null)
  
  // Handle navigation state from Insights page
  useEffect(() => {
    if (location.state) {
      const { filterType, filterValue, categoryId, isYearly: navIsYearly, selectedDate: navDate, selectedYear: navYear } = location.state
      
      // Reset all filters first
      setAppliedTypeFilter(null)
      setAppliedCategoryFilter(null)
      setAppliedClassificationFilter(null)
      
      // Set period
      if (navIsYearly !== undefined) {
        setIsYearly(navIsYearly)
      }
      if (navDate) {
        setSelectedDate(new Date(navDate))
      }
      if (navYear) {
        setSelectedYear(navYear)
      }
      
      // Apply filters based on chart type - set category/classification filters only
      if (filterType === 'expense') {
        setAppliedTypeFilter('expense')
        if (categoryId) {
          setAppliedCategoryFilter(categoryId)
        }
      } else if (filterType === 'income') {
        setAppliedTypeFilter('income')
        if (categoryId) {
          setAppliedCategoryFilter(categoryId)
        }
      } else if (filterType === 'needs-wants') {
        setAppliedTypeFilter('expense') // Needs/wants are expense classifications
        if (filterValue === 'Needs') {
          setAppliedClassificationFilter('need')
        } else if (filterValue === 'Wants') {
          setAppliedClassificationFilter('want')
        }
      }
      
      // Clear navigation state after processing
      window.history.replaceState({}, document.title)
    }
  }, [location.state, location.key]) // Add location.key to trigger on every navigation
  
  // Use centralized financial calculations
  const bankFinancials = useFinancials(data.payments.transactions, {
    year: isYearly ? selectedYear : selectedDate.getFullYear(),
    month: isYearly ? undefined : selectedDate.getMonth(),
    isYearly: isYearly,
    paymentMode: 'bank',
    categories: data.payments.categories
  })

  const cashFinancials = useFinancials(data.payments.transactions, {
    year: isYearly ? selectedYear : selectedDate.getFullYear(),
    month: isYearly ? undefined : selectedDate.getMonth(),
    isYearly: isYearly,
    paymentMode: 'cash',
    categories: data.payments.categories
  })

  const bank2Financials = useFinancials(data.payments.transactions, {
    year: isYearly ? selectedYear : selectedDate.getFullYear(),
    month: isYearly ? undefined : selectedDate.getMonth(),
    isYearly: isYearly,
    paymentMode: 'bank2',
    categories: data.payments.categories
  })

  const creditFinancials = useFinancials(data.payments.transactions, {
    year: isYearly ? selectedYear : selectedDate.getFullYear(),
    month: isYearly ? undefined : selectedDate.getMonth(),
    isYearly: isYearly,
    paymentMode: 'credit',
    categories: data.payments.categories
  })

  // For yearly view, keep all transactions for display but exclude month-balance from stats
  const allTransactions = bankFinancials.filteredTransactions

  // Recalculate stats for yearly view without month-balance
  const stats = useMemo(() => {
    if (isYearly) {
      // Already the year view (opening balance + year movements), see useFinancials
      const filtered = allTransactions
      return calculateStats(filtered, 'bank')
    }
    return bankFinancials.stats
  }, [isYearly, allTransactions, bankFinancials.stats])
  
  const cashStats = useMemo(() => {
    if (isYearly) {
      const filteredCash = cashFinancials.filteredTransactions
      return calculateStats(filteredCash, 'cash')
    }
    return cashFinancials.stats
  }, [isYearly, cashFinancials.filteredTransactions, cashFinancials.stats])

  const bank2Stats = useMemo(() => {
    if (isYearly) {
      const filteredBank2 = bank2Financials.filteredTransactions
      return calculateStats(filteredBank2, 'bank2')
    }
    return bank2Financials.stats
  }, [isYearly, bank2Financials.filteredTransactions, bank2Financials.stats])
  
  const creditStats = useMemo(() => {
    if (isYearly) {
      const filteredCredit = creditFinancials.filteredTransactions
      return calculateStats(filteredCredit, 'credit')
    }
    return creditFinancials.stats
  }, [isYearly, creditFinancials.filteredTransactions, creditFinancials.stats])

  // Determine which payment methods to show
  const paymentMethods = useMemo(() => {
    // Use the names the accounts were given, such as the bank's name
    const n = data.settings?.accountNames || {}
    const named = (value, fallback, generic) => (value && value !== generic ? value : fallback)
    const methods = [{ type: 'bank', label: named(n.bank, 'Bank account', 'Bank') }]
    if (data.settings?.isBank2Enabled) {
      methods.push({ type: 'bank2', label: named(n.bank2, 'Bank two', 'Bank Two') })
    }
    if (data.settings?.isCreditEnabled) {
      methods.push({ type: 'credit', label: named(n.credit, 'Credit card', 'Credit Card') })
    }
    if (data.settings?.isCashEnabled) {
      methods.push({ type: 'cash', label: 'Cash' })
    }
    return sortMethods(methods, data.settings)
  }, [data.settings])

  // The history list follows the payment method tab that is showing
  const activeMode = paymentMethods[currentPaymentIndex]?.type || 'bank'
  const listTransactions =
    activeMode === 'bank2' ? bank2Financials.filteredTransactions
    : activeMode === 'cash' ? cashFinancials.filteredTransactions
    : activeMode === 'credit' ? creditFinancials.filteredTransactions
    : allTransactions

  const handlePaymentScroll = () => {
    if (paymentCarouselRef.current) {
      const scrollLeft = paymentCarouselRef.current.scrollLeft
      const containerWidth = paymentCarouselRef.current.offsetWidth
      const index = Math.round(scrollLeft / containerWidth)
      setCurrentPaymentIndex(index)
    }
  }

  const scrollToPayment = (index) => {
    if (paymentCarouselRef.current) {
      const containerWidth = paymentCarouselRef.current.offsetWidth
      paymentCarouselRef.current.scrollTo({
        left: index * containerWidth,
        behavior: 'smooth'
      })
    }
  }
  
  const handleEdit = (transaction) => {
    setEditingTransaction(transaction)
  }
  
  const handleSaveEdit = async (updatedTransaction) => {
    // Save to Supabase
    try {
      await DataRepository.updateTransaction(updatedTransaction.id, updatedTransaction)
    } catch (error) {
      console.error('Error updating transaction in Supabase:', error)
    }
    
    updateStore(current => ({
      ...current,
      payments: {
        ...current.payments,
        transactions: current.payments.transactions.map(t =>
          t.id === updatedTransaction.id 
            ? { ...updatedTransaction, timestamp: t.timestamp || Date.now() } 
            : t
        )
      }
    }))
    setEditingTransaction(null)
  }
  
  const handleAddCategory = async (categoryId, categoryName, transaction) => {
    try {
      // 1. Create category in categories table with the existing categoryId
      const newCategory = {
        id: categoryId,
        name: categoryName,
        type: transaction.type, // income or expense
        classification: transaction.classification || null,
        isDefault: false
      }
      
      await DataRepository.addCategory(newCategory)
      
      // 2. Update ALL transactions with this category_id to have the category name (bulk update)
      const updatedCount = await DataRepository.updateTransactionsCategoryName(categoryId, categoryName)
      console.log(`✅ Updated ${updatedCount} transactions with category name "${categoryName}"`)
      
      // 3. Update local store - update ALL transactions with this categoryId
      updateStore(current => ({
        ...current,
        payments: {
          ...current.payments,
          categories: [...current.payments.categories, newCategory],
          transactions: current.payments.transactions.map(t =>
            t.categoryId === categoryId 
              ? { ...t, category: categoryName }
              : t
          )
        }
      }))
      
      console.log('✅ Category created and all transactions updated')
    } catch (error) {
      console.error('Error adding category:', error)
      showToast('Could not add the category. ' + (error?.message || 'Please try again.'), 'error')
    }
  }
  
  const handleStatCardClick = (filterType) => {
    setActiveFilter(activeFilter === filterType ? null : filterType)
  }

  // Deleting from inside the edit sheet asks first, then closes the sheet
  const handleDeleteFromModal = async (transaction) => {
    const ok = await confirmDialog({
      title: 'Delete this transaction?',
      message: 'It will be removed from your history and your balances will be recalculated. This cannot be undone.',
      confirmLabel: 'Delete',
      destructive: true
    })
    if (ok) {
      onDelete(transaction.id)
      setEditingTransaction(null)
    }
  }

  return (
    <div style={{
      position: 'fixed',
      top: theme.layout.topBarHeight,
      left: 0,
      right: 0,
      bottom: theme.layout.bottomNavHeight,
      maxWidth: theme.layout.maxWidth,
      margin: '0 auto',
      display: 'flex',
      flexDirection: 'column',
      overflow: 'hidden'
    }}>
      {/* Fixed header: title, period, account switch and summary card */}
      <div style={{
        flexShrink: 0,
        zIndex: 5,
        background: 'var(--paper)',
        padding: `${theme.spacing.lg} ${theme.spacing.lg} ${theme.spacing.md}`,
        borderBottom: '1px solid var(--rule)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: theme.spacing.md, marginBottom: theme.spacing.md }}>
          <h2 style={componentStyles.pageHeaderSimple}>Payments</h2>

          <PeriodSelector
            selectedDate={selectedDate}
            onDateChange={setSelectedDate}
            selectedYear={selectedYear}
            onYearChange={setSelectedYear}
            isYearly={isYearly}
            onYearlyToggle={setIsYearly}
          />
        </div>

        {/* Account switch: a chip per account, in the colour of its card */}
        {paymentMethods.length > 1 && (
          <div role="tablist" aria-label="Account" className="no-scrollbar" style={{ display: 'flex', gap: theme.spacing.sm, overflowX: 'auto', margin: `0 -${theme.spacing.lg} ${theme.spacing.md}`, padding: `0 ${theme.spacing.lg}`, scrollPaddingInline: theme.spacing.lg }}>
            {paymentMethods.map((method, index) => {
              const selected = currentPaymentIndex === index
              const look = ACCOUNT_LOOK[method.type]
              return (
                <button
                  key={method.type}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => { setCurrentPaymentIndex(index); scrollToPayment(index) }}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: theme.spacing.sm,
                    minHeight: 40,
                    padding: `0 ${theme.spacing.md}`,
                    borderRadius: 'var(--radius-pill)',
                    border: `1px solid ${selected ? 'var(--accent)' : 'var(--rule-strong)'}`,
                    background: selected ? 'var(--accent-soft)' : 'var(--surface)',
                    color: selected ? 'var(--accent-deep)' : 'var(--ink-2)',
                    fontFamily: 'inherit',
                    fontSize: theme.typography.bodySmall,
                    fontWeight: selected ? 600 : 500,
                    whiteSpace: 'nowrap',
                    cursor: 'pointer',
                    flexShrink: 0
                  }}
                >
                  <span aria-hidden="true" style={{ width: 12, height: 12, borderRadius: 4, background: `linear-gradient(135deg, ${look.card.from}, ${look.card.to})`, border: '1px solid var(--rule-strong)' }} />
                  {method.label}
                </button>
              )
            })}
          </div>
        )}

        {/* Swipeable summary cards, one per account */}
        <div
          ref={paymentCarouselRef}
          onScroll={handlePaymentScroll}
          className="no-scrollbar"
          style={{
            display: 'flex',
            overflowX: 'scroll',
            scrollSnapType: 'x mandatory',
            gap: theme.spacing.md
          }}
        >
          {paymentMethods.map((method) => {
            let currentStats
            if (method.type === 'bank2') {
              currentStats = bank2Stats
            } else if (method.type === 'cash') {
              currentStats = cashStats
            } else if (method.type === 'credit') {
              currentStats = creditStats
            } else {
              currentStats = stats // bank
            }
            const look = ACCOUNT_LOOK[method.type]
            const { Icon, card } = look
            const ruleColour = theme.alpha(card.ink, 55)

            return (
              <div
                key={method.type}
                style={{
                  minWidth: '100%',
                  boxSizing: 'border-box',
                  scrollSnapAlign: 'start',
                  scrollSnapStop: 'always',
                  background: `linear-gradient(135deg, ${card.from}, ${card.to})`,
                  color: card.ink,
                  borderRadius: theme.borderRadius.xxl,
                  padding: `${theme.spacing.lg} ${theme.spacing.lg} ${theme.spacing.md}`,
                  boxShadow: 'var(--shadow-2)'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: card.dim, fontSize: theme.typography.bodySmall, fontWeight: 500 }}>
                  <span>{method.label}</span>
                  <Icon size={20} aria-hidden="true" />
                </div>

                <button
                  type="button"
                  onClick={() => handleStatCardClick('balance')}
                  aria-pressed={activeFilter === 'balance'}
                  aria-label={`Balance ${formatLargeNumber(currentStats.balance, data.profile.country)}. Show balance entries`}
                  className="money"
                  style={{
                    display: 'block',
                    width: '100%',
                    minHeight: 44,
                    margin: `${theme.spacing.xs} 0 ${theme.spacing.sm}`,
                    padding: 0,
                    background: 'none',
                    border: 'none',
                    textAlign: 'left',
                    cursor: 'pointer',
                    color: card.ink,
                    fontFamily: 'var(--font-display)',
                    fontSize: theme.typography.h1,
                    fontWeight: 600,
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    textDecoration: activeFilter === 'balance' ? 'underline' : 'none',
                    textUnderlineOffset: 6
                  }}
                >
                  {formatLargeNumber(currentStats.balance, data.profile.country)}
                </button>

                <div className="ledger-rule" style={{ borderTopColor: ruleColour, borderBottomColor: ruleColour, opacity: 1 }} />

                <div style={{ display: 'flex', gap: theme.spacing.sm, marginTop: theme.spacing.sm }}>
                  <StatButton
                    label="Income"
                    Icon={LuArrowDownLeft}
                    value={formatLargeNumber(currentStats.income, data.profile.country)}
                    onClick={() => handleStatCardClick('income')}
                    isActive={activeFilter === 'income'}
                    card={card}
                  />
                  <StatButton
                    label="Expenses"
                    Icon={LuArrowUpRight}
                    value={formatLargeNumber(currentStats.expenses, data.profile.country)}
                    onClick={() => handleStatCardClick('expense')}
                    isActive={activeFilter === 'expense'}
                    card={card}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Scrollable ledger */}
      <div style={{
        flex: 1,
        overflowY: 'auto',
        overflowX: 'hidden',
        padding: `${theme.spacing.md} ${theme.spacing.lg} ${theme.spacing.xxxl}`,
        position: 'relative',
        zIndex: 1
      }}>
        <PaymentsHistory
          allTransactions={listTransactions}
          categories={data.payments.categories}
          country={data.profile.country}
          onDelete={onDelete}
          onEdit={handleEdit}
          onAddCategory={handleAddCategory}
          onAdd={onOpenBottomSheet}
          quickFilter={activeFilter}
          onClearQuickFilter={() => setActiveFilter(null)}
          appliedCategoryFilter={appliedCategoryFilter}
          appliedClassificationFilter={appliedClassificationFilter}
          appliedTypeFilter={appliedTypeFilter}
        />
      </div>

      {editingTransaction && (
        <EditTransactionModal
          transaction={editingTransaction}
          categories={data.payments.categories}
          onSave={handleSaveEdit}
          onClose={() => setEditingTransaction(null)}
          onDelete={handleDeleteFromModal}
        />
      )}

      <AddTransactionButton onClick={onOpenBottomSheet} />
    </div>
  )
}

/** Income or expenses for the period; tapping it filters the history to match */
function StatButton({ label, value, Icon, onClick, isActive, card }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={isActive}
      style={{
        flex: 1,
        minWidth: 0,
        minHeight: 48,
        display: 'flex',
        alignItems: 'center',
        gap: theme.spacing.sm,
        padding: `0 ${theme.spacing.md}`,
        borderRadius: theme.borderRadius.lg,
        border: `1px solid ${isActive ? card.ink : theme.alpha(card.ink, 28)}`,
        background: isActive ? theme.alpha(card.ink, 18) : theme.alpha(card.ink, 8),
        color: card.ink,
        fontFamily: 'inherit',
        textAlign: 'left',
        cursor: 'pointer'
      }}
    >
      <Icon size={18} aria-hidden="true" style={{ flexShrink: 0 }} />
      <span style={{ minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: theme.typography.small, color: card.dim }}>{label}</span>
        <span className="money" style={{ display: 'block', fontSize: theme.typography.body, fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{value}</span>
      </span>
    </button>
  )
}
