import { orderedCardKeys } from './cardReorder'
import { todayKey, monthKeyOf } from '../../utils/formatDate'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getGreeting, getTodayDate } from '../../utils/formatDate'
import { formatCurrency } from '../../utils/formatCurrency'
import { useFinancials } from '../../hooks/useFinancials'
import * as FinancialCalcs from '../../services/financialCalculations'
import { useBudget } from '../../hooks/useBudget'
import AddTransactionButton from '../common/AddTransactionButton'
import { showToast } from '../common/Toast'
import uuidv4 from '../../utils/uuid'
import * as DataRepository from '../../repositories/dataRepository'
import theme from '../../theme'
import { LuChevronRight, LuReceipt, LuTrendingDown, LuTrendingUp, LuTarget, LuClock } from 'react-icons/lu'
import { Button, SaveButton, Money, Field, EmptyState } from '../common/ui'
import CardStack from './CardStack'
import { AccountFace, CreditFace, AddCardFace } from './AccountFaces'
import { Sheet, AddCardChooser, NewAccountSheet, CreditCardSheet } from './AccountSheets'

export default function Dashboard({ data, onOpenBottomSheet, updateStore }) {
  const navigate = useNavigate()
  const [deckIndex, setDeckIndex] = useState(0)
  const [addChooserOpen, setAddChooserOpen] = useState(false)
  const [newAccountKind, setNewAccountKind] = useState(null) // 'bank2' | 'cash'
  const [creditSheet, setCreditSheet] = useState(null)       // 'add' | 'edit'
  const [editedName, setEditedName] = useState('')
  // Enabled cards first (in the saved order), then the disabled ones
  const cardEnabled = { bank: true, bank2: !!data.settings?.isBank2Enabled, credit: !!data.settings?.isCreditEnabled, cash: !!data.settings?.isCashEnabled }
  const cardOrder = orderedCardKeys(data.settings?.cardOrder, cardEnabled)
  const [balanceEditOpen, setBalanceEditOpen] = useState(false)
  const [editedBalance, setEditedBalance] = useState('')
  const [balanceDate, setBalanceDate] = useState('')
  const [balanceNote, setBalanceNote] = useState('')
  const [isYearly, setIsYearly] = useState(false)
  const [cashBalanceEditOpen, setCashBalanceEditOpen] = useState(false)
  const [editedCashBalance, setEditedCashBalance] = useState('')
  const [cashBalanceDate, setCashBalanceDate] = useState('')
  const [cashBalanceNote, setCashBalanceNote] = useState('')
  const [bank2BalanceEditOpen, setBank2BalanceEditOpen] = useState(false)
  const [editedBank2Balance, setEditedBank2Balance] = useState('')
  const [bank2BalanceDate, setBank2BalanceDate] = useState('')
  const [bank2BalanceNote, setBank2BalanceNote] = useState('')
  
  // Get budget data (always uses current month, not affected by yearly toggle)
  const budgetData = useBudget(data)

  // Get settings
  const isBudgetEnabled = data.settings?.budget?.enabled || false
  const isPredictMonthEndEnabled = data.settings?.predictMonthEnd || false

  // Get current date info
  const now = new Date()
  const currentYear = now.getFullYear()
  const currentMonth = now.getMonth()

  // Calculate bank stats using centralized service
  const { stats, currentBalance } = useFinancials(data.payments.transactions, {
    year: isYearly ? currentYear : currentYear,
    month: isYearly ? undefined : currentMonth,
    isYearly: isYearly,
    paymentMode: 'bank'
  })

  // Calculate cash stats separately
  const cashFinancials = useFinancials(data.payments.transactions, {
    year: isYearly ? currentYear : currentYear,
    month: isYearly ? undefined : currentMonth,
    isYearly: isYearly,
    paymentMode: 'cash'
  })
  const cashStats = cashFinancials.stats
  // Calculate cash stats separately
  const bank2Financials = useFinancials(data.payments.transactions, {
    year: isYearly ? currentYear : currentYear,
    month: isYearly ? undefined : currentMonth,
    isYearly: isYearly,
    paymentMode: 'bank2'
  })
  const bank2Stats = bank2Financials.stats

  // Calculate credit stats separately
  const creditFinancials = useFinancials(data.payments.transactions, {
    year: isYearly ? currentYear : currentYear,
    month: isYearly ? undefined : currentMonth,
    isYearly: isYearly,
    paymentMode: 'credit'
  })
  const creditStats = creditFinancials.stats



  const forecast = useMemo(() => {
    const currentDay = now.getDate()
    const daysElapsed = currentDay

    // Check if we should show countdown (only once at app start)
    let hasSeenForecast = data.settings?.hasSeenForecast || false
    
    // Auto-set hasSeenForecast to true if user has transactions from previous months
    if (!hasSeenForecast) {
      const currentMonthStr = monthKeyOf(now) // "YYYY-MM"
      const hasPreviousMonthData = data.payments.transactions.some(t => {
        if (!t.date) return false
        return t.date < currentMonthStr + '-01'
      })
      
      if (hasPreviousMonthData) {
        hasSeenForecast = true
        const updatedSettings = {
          ...data.settings,
          hasSeenForecast: true
        }
        
        DataRepository.updateSettings(updatedSettings).catch(error => {
          console.error('Error updating hasSeenForecast in Supabase:', error)
        })
        
        updateStore(current => ({
          ...current,
          settings: updatedSettings
        }))
      }
    }
    
    // Show countdown only if: haven't seen it before AND less than 10 days
    if (!hasSeenForecast && daysElapsed < 10) {
      return {
        isCountdown: true,
        daysRemaining: 10 - daysElapsed
      }
    }
    
    // Mark as seen once we're past day 10
    if (!hasSeenForecast && daysElapsed >= 10) {
      const updatedSettings = {
        ...data.settings,
        hasSeenForecast: true
      }
      
      DataRepository.updateSettings(updatedSettings).catch(error => {
        console.error('Error updating hasSeenForecast in Supabase:', error)
      })
      
      updateStore(current => ({
        ...current,
        settings: updatedSettings
      }))
    }

    // Calculate forecast using centralized service
    const projection = FinancialCalcs.calculateMonthEndProjection(
      data.payments.transactions,
      currentBalance
    )

    return {
      isCountdown: false,
      ...projection
    }
  }, [data.payments.transactions, data.settings?.hasSeenForecast, currentBalance, updateStore, now])



  // Get last 4 transactions
  const recentTransactions = useMemo(() => {
    return [...data.payments.transactions]
      .sort((a, b) => {
        // Sort by timestamp first (most recent first)
        const timestampA = a.timestamp || 0
        const timestampB = b.timestamp || 0
        
        if (timestampA !== timestampB) {
          return timestampB - timestampA
        }
        
        // If timestamps are the same, fall back to date
        const dateA = new Date(a.date || 0)
        const dateB = new Date(b.date || 0)
        return dateB - dateA
      })
      .slice(0, 4)
  }, [data.payments.transactions])

  const handleBalanceClick = (e) => {
    e.stopPropagation()
    setEditedBalance(String(stats.balance))
    setBalanceDate(todayKey())
    setBalanceNote('')
    setBalanceEditOpen(true)
  }

  const handleBalanceSave = async () => {
    const newBalance = parseFloat(editedBalance)
    if (isNaN(newBalance)) return

    const difference = newBalance - stats.balance
    if (difference !== 0) {
      // Create a balance adjustment transaction
      const transaction = {
        id: uuidv4(),
        type: 'balance-update',
        amount: Math.abs(difference),
        category: 'Balance Updated',
        categoryId: 'balance-update',
        date: balanceDate,
        note: balanceNote.trim() || null,
        timestamp: Date.now(),
        isBalanceUpdate: true,
        balanceChange: difference
      }

      // Save to Supabase
      try {
        await DataRepository.addTransaction(transaction)
      } catch (error) {
        console.error('Error saving balance update to Supabase:', error)
      }

      updateStore(current => ({
        ...current,
        payments: {
          ...current.payments,
          transactions: [...current.payments.transactions, transaction]
        }
      }))

      showToast(`Balance updated by ${formatCurrency(Math.abs(difference), data.profile.country)}`)
    }

    setBalanceEditOpen(false)
  }

  const handleCashSave = async (amount, name = 'Cash') => {
    // Create initial cash balance transaction
    const transaction = {
      id: uuidv4(),
      type: 'cash-balance',
      amount: amount,
      category: 'Cash Balance',
      categoryId: 'cash-balance',
      date: todayKey(),
      note: 'Initial cash balance',
      timestamp: Date.now(),
      paymentMode: 'cash',
      isBalanceUpdate: true,
      balanceChange: amount
    }

    // Save to Supabase
    try {
      await DataRepository.addTransaction(transaction)
    } catch (error) {
      console.error('Error saving cash balance to Supabase:', error)
    }

    updateStore(current => ({
      ...current,
      payments: {
        ...current.payments,
        cashBalance: amount,
        transactions: [...current.payments.transactions, transaction]
      },
      settings: withAddedCard(current.settings, 'cash', name)
    }))

    showToast(`Cash added with ${formatCurrency(amount, data.profile.country)}`)
  }

  const handleCashBalanceClick = (e) => {
    e.stopPropagation()
    setEditedCashBalance(String(cashStats.balance))
    setCashBalanceDate(todayKey())
    setCashBalanceNote('')
    setCashBalanceEditOpen(true)
  }

  const handleCashBalanceSave = async () => {
    const newBalance = parseFloat(editedCashBalance)
    if (isNaN(newBalance)) return

    const difference = newBalance - cashStats.balance
    if (difference !== 0) {
      // Create a balance adjustment transaction for cash
      const transaction = {
        id: uuidv4(),
        type: 'cash-balance-update',
        amount: Math.abs(difference),
        category: 'Cash Balance Updated',
        categoryId: 'cash-balance-update',
        date: cashBalanceDate,
        note: cashBalanceNote.trim() || null,
        timestamp: Date.now(),
        paymentMode: 'cash',
        isBalanceUpdate: true,
        balanceChange: difference
      }

      // Save to Supabase
      try {
        await DataRepository.addTransaction(transaction)
      } catch (error) {
        console.error('Error saving cash balance update to Supabase:', error)
      }

      updateStore(current => ({
        ...current,
        payments: {
          ...current.payments,
          transactions: [...current.payments.transactions, transaction]
        }
      }))

      showToast(`Cash balance updated by ${formatCurrency(Math.abs(difference), data.profile.country)}`)
    }

    setCashBalanceEditOpen(false)
  }

  const handleBank2Save = async (amount, name = '') => {
    // Create initial cash balance transaction
    const transaction = {
      id: uuidv4(),
      type: 'bank2-balance',
      amount: amount,
      category: 'Bank Two Balance',
      categoryId: 'bank2-balance',
      date: todayKey(),
      note: 'Initial cash balance',
      timestamp: Date.now(),
      paymentMode: 'bank2',
      isBalanceUpdate: true,
      balanceChange: amount
    }

    // Save to Supabase
    try {
      await DataRepository.addTransaction(transaction)
    } catch (error) {
      console.error('Error saving cash balance to Supabase:', error)
    }

    updateStore(current => ({
      ...current,
      payments: {
        ...current.payments,
        bank2Balance: amount,
        transactions: [...current.payments.transactions, transaction]
      },
      settings: withAddedCard(current.settings, 'bank2', name)
    }))

    showToast(`${name || 'Bank two'} added with ${formatCurrency(amount, data.profile.country)}`)
  }

  const handleBank2BalanceClick = (e) => {
    e.stopPropagation()
    setEditedBank2Balance(String(bank2Stats.balance))
    setBank2BalanceDate(todayKey())
    setBank2BalanceNote('')
    setBank2BalanceEditOpen(true)
  }

  const handleBank2BalanceSave = async () => {
    const newBalance = parseFloat(editedBank2Balance)
    if (isNaN(newBalance)) return

    const difference = newBalance - bank2Stats.balance
    if (difference !== 0) {
      // Create a balance adjustment transaction for cash
      const transaction = {
        id: uuidv4(),
        type: 'bank2-balance-update',
        amount: Math.abs(difference),
        category: 'Bank Two Balance Updated',
        categoryId: 'bank2-balance-update',
        date: bank2BalanceDate,
        note: bank2BalanceNote.trim() || null,
        timestamp: Date.now(),
        paymentMode: 'bank2',
        isBalanceUpdate: true,
        balanceChange: difference
      }

      // Save to Supabase
      try {
        await DataRepository.addTransaction(transaction)
      } catch (error) {
        console.error('Error saving cash balance update to Supabase:', error)
      }

      updateStore(current => ({
        ...current,
        payments: {
          ...current.payments,
          transactions: [...current.payments.transactions, transaction]
        }
      }))

      showToast(`Bank Two balance updated by ${formatCurrency(Math.abs(difference), data.profile.country)}`)
    }

    setBank2BalanceEditOpen(false)
  }

  const country = data.profile.country
  const names = data.settings?.accountNames || {}
  const creditInfo = data.settings?.creditCard || {}
  const periodLabel = isYearly ? 'This year' : 'This month'
  const greeting = getGreeting(data.profile.name)

  // Default account names from the database read better as plain labels
  const displayName = {
    bank: names.bank && names.bank !== 'Bank' ? names.bank : 'Bank account',
    bank2: names.bank2 && names.bank2 !== 'Bank Two' ? names.bank2 : 'Bank two',
    cash: names.cash || 'Cash',
    credit: names.credit && names.credit !== 'Credit Card' ? names.credit : 'Credit card',
  }

  const saveName = (mode, value) => {
    const next = String(value || '').trim()
    if (!next || next === (names[mode] || '')) return
    updateStore(current => ({
      ...current,
      settings: { ...current.settings, accountNames: { ...(current.settings.accountNames || {}), [mode]: next } },
    }))
  }

  // The deck: accounts in the order they were added, then the add card
  const enabledKeys = cardOrder.filter(k => cardEnabled[k])
  const addable = ['bank2', 'credit', 'cash'].filter(k => !cardEnabled[k])
  const addHint = (() => {
    const words = addable.map(k => ({ bank2: 'bank account', credit: 'credit card', cash: 'cash' }[k]))
    const text = words.length > 1 ? `${words.slice(0, -1).join(', ')} or ${words[words.length - 1]}` : words[0] || ''
    return text.charAt(0).toUpperCase() + text.slice(1)
  })()

  const outstanding = -(creditFinancials.currentBalance ?? creditStats.balance)

  const renderFace = (key) => {
    if (key === 'credit') {
      return (
        <CreditFace
          name={displayName.credit}
          outstanding={outstanding}
          spent={creditStats.expenses}
          billingDay={creditInfo.billingDay}
          dueDay={creditInfo.dueDay}
          country={country}
          onEdit={() => setCreditSheet('edit')}
          onExpense={() => onOpenBottomSheet('transaction', 'expense', 'credit')}
          onPayment={() => onOpenBottomSheet('transaction', 'income', 'credit')}
        />
      )
    }
    const conf = {
      bank: { s: stats, edit: (e) => { setEditedName(displayName.bank === 'Bank account' ? '' : displayName.bank); handleBalanceClick(e) }, type: 'Bank account' },
      bank2: { s: bank2Stats, edit: (e) => { setEditedName(displayName.bank2 === 'Bank two' ? '' : displayName.bank2); handleBank2BalanceClick(e) }, type: 'Bank account' },
      cash: { s: cashStats, edit: handleCashBalanceClick, type: 'Cash' },
    }[key]
    return (
      <AccountFace
        kind={key}
        name={displayName[key]}
        typeLabel={key === 'bank' && displayName.bank === 'Bank account' ? 'Main account' : conf.type}
        period={periodLabel}
        balance={conf.s.balance}
        income={conf.s.income}
        expenses={conf.s.expenses}
        country={country}
        onEdit={conf.edit}
        onIncome={() => onOpenBottomSheet('transaction', 'income', key === 'bank' ? undefined : key)}
        onExpense={() => onOpenBottomSheet('transaction', 'expense', key === 'bank' ? undefined : key)}
      />
    )
  }

  const deckCards = [
    ...enabledKeys.map(key => ({ key, title: displayName[key], render: () => renderFace(key) })),
    ...(addable.length ? [{ key: 'add', title: 'Add a card', render: () => <AddCardFace onAdd={() => setAddChooserOpen(true)} hint={addHint} /> }] : []),
  ]
  const deckAt = Math.min(deckIndex, deckCards.length - 1)

  const handleAddPick = (kind) => {
    setAddChooserOpen(false)
    if (kind === 'credit') setCreditSheet('add')
    else setNewAccountKind(kind)
  }

  const handleNewAccountSave = async (name, amount) => {
    if (newAccountKind === 'bank2') await handleBank2Save(amount, name)
    else await handleCashSave(amount, name)
    setNewAccountKind(null)
    setDeckIndex(enabledKeys.length)
  }

  const handleCreditAdd = ({ name, outstanding: owed, billingDay, dueDay }) => {
    const opening = owed > 0
      ? {
          id: uuidv4(),
          type: 'credit-balance',
          amount: owed,
          category: 'Credit card balance',
          categoryId: 'credit-balance',
          date: todayKey(),
          note: 'Outstanding when the card was added',
          timestamp: Date.now(),
          paymentMode: 'credit',
          isBalanceUpdate: true,
          balanceChange: -owed,
        }
      : null
    updateStore(current => ({
      ...current,
      settings: { ...withAddedCard(current.settings, 'credit', name), creditCard: { billingDay, dueDay } },
      payments: {
        ...current.payments,
        transactions: opening ? [...current.payments.transactions, opening] : current.payments.transactions,
      },
    }))
    showToast(`${name} added`)
    setCreditSheet(null)
    setDeckIndex(enabledKeys.length)
  }

  const handleCreditEdit = ({ name, outstanding: owed, billingDay, dueDay }) => {
    const difference = owed - Math.max(0, outstanding)
    const adjustment = Math.abs(difference) >= 0.01
      ? {
          id: uuidv4(),
          type: 'credit-balance-update',
          amount: Math.abs(difference),
          category: 'Credit card balance updated',
          categoryId: 'credit-balance-update',
          date: todayKey(),
          note: null,
          timestamp: Date.now(),
          paymentMode: 'credit',
          isBalanceUpdate: true,
          balanceChange: -difference,
        }
      : null
    updateStore(current => ({
      ...current,
      settings: {
        ...current.settings,
        accountNames: { ...(current.settings.accountNames || {}), credit: name },
        creditCard: { billingDay, dueDay },
      },
      payments: {
        ...current.payments,
        transactions: adjustment ? [...current.payments.transactions, adjustment] : current.payments.transactions,
      },
    }))
    showToast('Credit card saved')
    setCreditSheet(null)
  }

  const showHelpers = (isBudgetEnabled && budgetData) || (isPredictMonthEndEnabled && forecast)

  return (
    <div
      style={{
        minHeight: '100%',
        boxSizing: 'border-box',
        padding: `${theme.spacing.lg} ${theme.spacing.lg} ${theme.spacing.xxl}`,
        color: 'var(--ink)',
        fontFamily: theme.typography.fontFamily,
        position: 'relative',
      }}
    >
      {/* Greeting, date and the period switch */}
      <section style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12, marginBottom: 20 }}>
        <div style={{ minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: 13, color: 'var(--muted)' }}>{getTodayDate()}</p>
          <h2 style={{ margin: '2px 0 0', fontSize: 20, fontWeight: 600, letterSpacing: '-0.01em', lineHeight: 1.25, color: 'var(--ink)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {greeting.name ? `${greeting.greeting}, ${String(greeting.name).trim().split(/\s+/)[0]}` : greeting.greeting}
          </h2>
        </div>
        <div role="group" aria-label="Period" style={{ display: 'flex', padding: 3, background: 'var(--surface-3)', borderRadius: 12, flexShrink: 0 }}>
          {[
            { label: 'Month', value: false },
            { label: 'Year', value: true },
          ].map(option => {
            const selected = isYearly === option.value
            return (
              <button
                key={option.label}
                type="button"
                aria-pressed={selected}
                onClick={() => setIsYearly(option.value)}
                style={{
                  minWidth: 56,
                  height: 32,
                  padding: '0 10px',
                  border: 'none',
                  borderRadius: 9,
                  background: selected ? 'var(--surface)' : 'transparent',
                  color: selected ? 'var(--ink)' : 'var(--muted)',
                  boxShadow: selected ? 'var(--shadow-1)' : 'none',
                  fontSize: 13,
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'background-color var(--dur-short) var(--ease-out), color var(--dur-short) var(--ease-out)',
                }}
              >
                {option.label}
              </button>
            )
          })}
        </div>
      </section>

      {/* 1. The cards */}
      <CardStack cards={deckCards} index={deckAt} onIndexChange={setDeckIndex} label="Your accounts" />

      {/* 2. Small helpers that help you save: today's budget and the month-end projection */}
      {showHelpers && (
        <section
          aria-label="Budget helpers"
          style={{
            display: 'grid',
            gridTemplateColumns: isBudgetEnabled && budgetData && isPredictMonthEndEnabled && forecast ? 'minmax(0, 1fr) minmax(0, 1fr)' : 'minmax(0, 1fr)',
            gap: 8,
            marginTop: 20,
          }}
        >
          {isBudgetEnabled && budgetData && <TodayHelper budgetData={budgetData} country={country} onOpen={() => navigate('/budget-setup')} />}
          {isPredictMonthEndEnabled && forecast && <MonthEndHelper forecast={forecast} currentBalance={currentBalance} country={country} onOpen={() => navigate('/insights')} />}
        </section>
      )}

      {/* 3. Recent transactions */}
      <section style={{ marginTop: showHelpers ? 24 : 28 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: theme.spacing.sm }}>
          <h3 style={{ margin: 0, fontSize: 17, fontWeight: 600, color: 'var(--ink)' }}>Recent transactions</h3>
          <button type="button" className="btn btn--ghost btn--small" onClick={() => navigate('/payments')}>
            See all
            <LuChevronRight size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {recentTransactions.length > 0 ? (
            recentTransactions.map((transaction, index) => {
              const transactionDate = new Date(transaction.date)

              // Check if this is a balance transaction
              const isBalanceUpdate = transaction.isBalanceUpdate || false
              const isMonthBalance = transaction.categoryId === 'month-balance'
              const isInitialBalance = transaction.categoryId === 'initial-balance'
              const isCashBalance = transaction.categoryId === 'cash-balance'
              const isCashBalanceUpdate = transaction.categoryId === 'cash-balance-update'
              const isBank2Balance = transaction.categoryId === 'bank2-balance'
              const isBank2BalanceUpdate = transaction.categoryId === 'bank2-balance-update'
              const isCreditAdjust = transaction.categoryId === 'credit-balance' || transaction.categoryId === 'credit-balance-update'
              const isManualBalanceUpdate = isBalanceUpdate && transaction.categoryId === 'balance-update'

              const isIncome = transaction.type === 'income'
              const category = data.payments.categories.find(c => c.id === transaction.categoryId)
              const paymentMode = transaction.paymentMode || 'bank'
              const modeLabel = displayName[paymentMode] || displayName.bank

              let rowName
              if (isInitialBalance) rowName = 'Initial balance'
              else if (isMonthBalance) rowName = transaction.category || 'Balance'
              else if (isCashBalanceUpdate) rowName = 'Cash balance updated'
              else if (isCashBalance) rowName = 'Cash balance'
              else if (isBank2BalanceUpdate) rowName = `${displayName.bank2} balance updated`
              else if (isBank2Balance) rowName = `${displayName.bank2} balance`
              else if (isCreditAdjust) rowName = transaction.isCarryForward ? transaction.category : 'Card balance updated'
              else if (isManualBalanceUpdate) rowName = 'Balance updated'
              else if (paymentMode === 'credit' && isIncome) rowName = 'Card payment'
              else rowName = category?.name || transaction.category || 'Unknown'

              // Colour: balance rows are positive, balance updates follow their direction, card balance rows are what is owed
              const isPositive = (isMonthBalance || isInitialBalance || isCashBalance || isBank2Balance)
                ? true
                : (isManualBalanceUpdate || isCashBalanceUpdate || isBank2BalanceUpdate || isCreditAdjust)
                ? transaction.balanceChange >= 0
                : isIncome

              const amountToShow = (isBalanceUpdate || isMonthBalance || isInitialBalance || isCashBalance || isCashBalanceUpdate || isBank2Balance)
                ? Math.abs(transaction.balanceChange || transaction.amount)
                : transaction.amount

              const dateText = isNaN(transactionDate.getTime())
                ? ''
                : transactionDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
              const tone = theme.accountCards[paymentMode] || theme.accountCards.bank

              return (
                <div
                  key={transaction.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: theme.spacing.md,
                    padding: `12px ${theme.spacing.lg}`,
                    borderTop: index === 0 ? 'none' : '1px solid var(--rule)',
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      display: 'grid',
                      placeItems: 'center',
                      flexShrink: 0,
                      width: 40,
                      height: 40,
                      borderRadius: 12,
                      background: transaction.isBalanceUpdate ? 'var(--surface-3)' : `color-mix(in srgb, ${categoryHue(rowName)} 14%, var(--surface))`,
                      color: transaction.isBalanceUpdate ? 'var(--ink-2)' : categoryHue(rowName),
                      fontSize: 15,
                      fontWeight: 600,
                      position: 'relative',
                    }}
                  >
                    {String(rowName).trim().charAt(0).toUpperCase()}
                    {/* Which account: a small swatch of that card */}
                    <span style={{ position: 'absolute', right: -2, bottom: -2, width: 14, height: 10, borderRadius: 3, background: `linear-gradient(150deg, ${tone.from}, ${tone.to})`, boxShadow: '0 0 0 2px var(--surface)' }} />
                  </span>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ color: 'var(--ink)', fontSize: 15, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {rowName}
                    </div>
                    <div style={{ color: 'var(--muted)', fontSize: 12, marginTop: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {dateText ? `${dateText}, ${modeLabel}` : modeLabel}
                    </div>
                  </div>
                  <Money
                    value={isPositive ? amountToShow : -amountToShow}
                    country={country}
                    tone={isPositive ? 'income' : 'neutral'}
                    sign
                    size={15}
                    style={{ flexShrink: 0, fontWeight: 600 }}
                  />
                </div>
              )
            })
          ) : (
            <EmptyState icon={LuReceipt} title="No transactions yet" body="Use the add button to log your first income or expense." />
          )}
        </div>
      </section>

      <AddTransactionButton onClick={onOpenBottomSheet} />

      {/* Balance edit sheets */}
      {balanceEditOpen && (
        <BalanceSheet
          title={`Edit ${displayName.bank}`}
          amountLabel="Balance"
          name={editedName}
          onName={setEditedName}
          namePlaceholder="For example, HDFC Bank"
          country={country}
          amount={editedBalance}
          onAmount={setEditedBalance}
          date={balanceDate}
          onDate={setBalanceDate}
          note={balanceNote}
          onNote={setBalanceNote}
          notePlaceholder="e.g. Cash deposit"
          onClose={() => setBalanceEditOpen(false)}
          onSave={async () => {
            saveName('bank', editedName)
            await handleBalanceSave()
          }}
        />
      )}

      {bank2BalanceEditOpen && (
        <BalanceSheet
          title={`Edit ${displayName.bank2}`}
          amountLabel="Balance"
          name={editedName}
          onName={setEditedName}
          namePlaceholder="For example, ICICI Bank"
          country={country}
          amount={editedBank2Balance}
          onAmount={setEditedBank2Balance}
          date={bank2BalanceDate}
          onDate={setBank2BalanceDate}
          note={bank2BalanceNote}
          onNote={setBank2BalanceNote}
          notePlaceholder="e.g. Bank two withdrawal"
          onClose={() => setBank2BalanceEditOpen(false)}
          onSave={async () => {
            saveName('bank2', editedName)
            await handleBank2BalanceSave()
          }}
        />
      )}

      {cashBalanceEditOpen && (
        <BalanceSheet
          title="Edit cash"
          amountLabel="Cash in hand"
          country={country}
          amount={editedCashBalance}
          onAmount={setEditedCashBalance}
          date={cashBalanceDate}
          onDate={setCashBalanceDate}
          note={cashBalanceNote}
          onNote={setCashBalanceNote}
          notePlaceholder="e.g. Cash withdrawal"
          onClose={() => setCashBalanceEditOpen(false)}
          onSave={handleCashBalanceSave}
        />
      )}

      {/* Adding a card */}
      {addChooserOpen && <AddCardChooser options={addable} onPick={handleAddPick} onClose={() => setAddChooserOpen(false)} />}
      {newAccountKind && <NewAccountSheet kind={newAccountKind} country={country} onSave={handleNewAccountSave} onClose={() => setNewAccountKind(null)} />}
      {creditSheet && (
        <CreditCardSheet
          mode={creditSheet}
          country={country}
          initial={
            creditSheet === 'edit'
              ? { name: displayName.credit, outstanding: Math.max(0, Math.round(outstanding * 100) / 100), billingDay: creditInfo.billingDay, dueDay: creditInfo.dueDay }
              : {}
          }
          onSave={creditSheet === 'add' ? handleCreditAdd : handleCreditEdit}
          onClose={() => setCreditSheet(null)}
        />
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Local building blocks
// ---------------------------------------------------------------------------

const minus = (value) => (value < 0 ? '−' : '')

/** A steady colour per category name, from the chart colours (matches the Payments list) */
function categoryHue(name) {
  let h = 0
  for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return `var(--cat-${(h % 6) + 1})`
}

/** Settings after a card is added: switched on, named, and placed after the cards added before it */
function withAddedCard(settings, key, name) {
  const flag = { bank2: 'isBank2Enabled', cash: 'isCashEnabled', credit: 'isCreditEnabled' }[key]
  const enabled = { bank: true, bank2: !!settings?.isBank2Enabled, credit: !!settings?.isCreditEnabled, cash: !!settings?.isCashEnabled }
  const current = orderedCardKeys(settings?.cardOrder, enabled)
  const shown = current.filter(k => enabled[k] && k !== key)
  const rest = current.filter(k => !enabled[k] && k !== key)
  const trimmed = String(name || '').trim()
  return {
    ...settings,
    [flag]: true,
    cardOrder: [...shown, key, ...rest],
    accountNames: trimmed ? { ...(settings?.accountNames || {}), [key]: trimmed } : settings?.accountNames,
  }
}

/** A small tile: what is left to spend today */
function TodayHelper({ budgetData, country, onOpen }) {
  const condition = budgetData.dashboardCondition
  const allowance = budgetData.dailyAllowance
  const spent = budgetData.todaySpending || 0
  const daily = budgetData.fixedDailyBudget || 0
  const ratio = daily > 0 ? Math.min(1, spent / daily) : spent > 0 ? 1 : 0
  const over = allowance < 0 || (daily > 0 && spent > daily)
  const bar = over ? 'var(--expense)' : ratio >= 0.8 ? 'var(--warn)' : 'var(--accent)'

  return (
    <HelperTile icon={LuTarget} label="Left today" onClick={onOpen} ariaLabel="Today's budget. Open budget settings">
      {condition ? (
        <div style={{ fontSize: 12, color: 'var(--ink-2)', lineHeight: 1.3, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {condition.message}
        </div>
      ) : (
        <>
          <div className="money" style={{ fontSize: 18, fontWeight: 600, color: over ? 'var(--expense)' : 'var(--ink)' }}>
            {minus(allowance)}
            {formatCurrency(allowance, country)}
          </div>
          <div aria-hidden="true" style={{ height: 4, borderRadius: 2, background: 'var(--surface-3)', marginTop: 8, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: '100%', transform: `scaleX(${ratio})`, transformOrigin: 'left', background: bar, borderRadius: 2 }} />
          </div>
        </>
      )}
    </HelperTile>
  )
}

/** A small tile: where the balance is heading by the end of the month */
function MonthEndHelper({ forecast, currentBalance, country, onOpen }) {
  if (forecast.isCountdown) {
    return (
      <HelperTile icon={LuClock} label="Month end" onClick={onOpen} ariaLabel="Month-end projection. Open insights">
        <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>In {forecast.daysRemaining} day{forecast.daysRemaining !== 1 ? 's' : ''}</div>
        <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4 }}>Needs a few days of spending</div>
      </HelperTile>
    )
  }
  const projection = forecast.monthEndProjection
  const delta = projection - (currentBalance || 0)
  const flat = Math.abs(delta) < 1
  return (
    <HelperTile icon={delta < 0 ? LuTrendingDown : LuTrendingUp} label="Month end" onClick={onOpen} ariaLabel="Month-end projection. Open insights">
      <div className="money" style={{ fontSize: 18, fontWeight: 600, color: projection < 0 ? 'var(--expense)' : 'var(--ink)' }}>
        {minus(projection)}
        {formatCurrency(projection, country)}
      </div>
      <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {flat ? 'Steady so far' : `${delta < 0 ? '−' : '+'}${formatCurrency(Math.abs(delta), country)} from now`}
      </div>
    </HelperTile>
  )
}

function HelperTile({ icon: Icon, label, onClick, ariaLabel, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      style={{
        display: 'block',
        width: '100%',
        minWidth: 0,
        padding: '12px 14px',
        border: 'none',
        borderRadius: 16,
        background: 'var(--surface)',
        boxShadow: 'var(--shadow-1)',
        textAlign: 'left',
        cursor: 'pointer',
        color: 'var(--ink)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4, fontSize: 12, color: 'var(--muted)', fontWeight: 500 }}>
        <Icon size={14} aria-hidden="true" />
        {label}
      </div>
      {children}
    </button>
  )
}

/** A bottom sheet with an optional name, a large amount field, date and note */
function BalanceSheet({ title, amountLabel, name, onName, namePlaceholder, country, amount, onAmount, date, onDate, note, onNote, notePlaceholder, onClose, onSave }) {
  const valid = amount !== '' && !isNaN(parseFloat(amount))
  const symbol = formatCurrency(0, country).replace(/0$/, '')
  const field = { width: '100%', boxSizing: 'border-box', minHeight: 48, padding: `0 ${theme.spacing.md}`, fontSize: 16 }

  return (
    <Sheet title={title} onClose={onClose}>
      {onName && (
        <Field label="Name" htmlFor="balance-name">
          <input id="balance-name" type="text" value={name} onChange={(e) => onName(e.target.value)} placeholder={namePlaceholder} maxLength={40} style={field} />
        </Field>
      )}

      <Field label={amountLabel} htmlFor="balance-amount">
        <div style={{ position: 'relative' }}>
          <span aria-hidden="true" style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)', fontSize: 24, fontWeight: 600, color: 'var(--muted)' }}>
            {symbol}
          </span>
          <input
            id="balance-amount"
            className="money"
            type="number"
            inputMode="decimal"
            value={amount}
            onChange={(e) => onAmount(e.target.value)}
            autoFocus={!onName}
            placeholder="0"
            style={{ width: '100%', boxSizing: 'border-box', minHeight: 64, padding: `0 ${theme.spacing.lg} 0 44px`, fontSize: 30, fontWeight: 600, background: 'var(--surface-2)' }}
          />
        </div>
      </Field>

      <div style={{ display: 'flex', gap: 12 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <Field label="Date" htmlFor="balance-date">
            <input id="balance-date" type="date" value={date} onChange={(e) => onDate(e.target.value)} style={field} />
          </Field>
        </div>
        <div style={{ flex: 1.4, minWidth: 0 }}>
          <Field label="Note (optional)" htmlFor="balance-note">
            <input id="balance-note" type="text" value={note} onChange={(e) => onNote(e.target.value)} placeholder={notePlaceholder} style={field} />
          </Field>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: theme.spacing.sm, marginTop: 4 }}>
        <SaveButton onClick={onSave} disabled={!valid} />
        <Button variant="secondary" block onClick={onClose}>
          Cancel
        </Button>
      </div>
    </Sheet>
  )
}
