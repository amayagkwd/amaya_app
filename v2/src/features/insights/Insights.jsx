import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { LuArrowDownLeft, LuArrowUpRight } from 'react-icons/lu'
import AddTransactionButton from '../common/AddTransactionButton'
import PeriodSelector from '../payments/PeriodSelector'
import PaymentsCharts from './PaymentsCharts'
import { useFinancials } from '../../hooks/useFinancials'
import { calculateStats } from '../../services/financialCalculations'
import { formatLargeNumber } from '../../utils/formatLargeNumber'
import theme, { componentStyles } from '../../theme'

export default function Insights({ data, onOpenBottomSheet }) {
  const navigate = useNavigate()
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear())
  const [isYearly, setIsYearly] = useState(false)
  
  // Use centralized financial calculations
  const financials = useFinancials(data.payments.transactions, {
    year: isYearly ? selectedYear : selectedDate.getFullYear(),
    month: isYearly ? undefined : selectedDate.getMonth(),
    isYearly: isYearly,
    paymentMode: 'bank',
    categories: data.payments.categories
  })

  // For yearly view, keep all transactions for display but exclude month-balance from stats
  const allTransactions = financials.filteredTransactions

  // Recalculate stats for yearly view without month-balance
  const stats = useMemo(() => {
    if (isYearly) {
      // Already the year view (opening balance + year movements), see useFinancials
      const filtered = allTransactions
      return calculateStats(filtered, 'bank')
    }
    return financials.stats
  }, [isYearly, allTransactions, financials.stats])
  
  const country = data.profile.country
  const periodLabel = isYearly ? `Year ${selectedYear}` : selectedDate.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })

  return (
    <>
      <div style={{ ...componentStyles.pageContainer, position: 'relative', zIndex: 1 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: theme.spacing.md, marginBottom: theme.spacing.md }}>
          <h2 style={componentStyles.pageHeaderSimple}>Insights</h2>

          <PeriodSelector
            selectedDate={selectedDate}
            onDateChange={setSelectedDate}
            selectedYear={selectedYear}
            onYearChange={setSelectedYear}
            isYearly={isYearly}
            onYearlyToggle={setIsYearly}
          />
        </div>

        {/* Summary: balance for the period, with income and expenses beneath the ledger rule */}
        <section className="card" style={{ padding: theme.spacing.lg, marginBottom: theme.spacing.lg }} aria-label="Summary">
          <div style={{ fontSize: 14, color: 'var(--muted)' }}>Balance, {periodLabel}</div>
          <div
            className="money"
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: theme.typography.h1,
              fontWeight: 600,
              color: stats.balance >= 0 ? 'var(--ink)' : 'var(--expense)',
              margin: `${theme.spacing.xs} 0 ${theme.spacing.md}`,
              overflowWrap: 'anywhere'
            }}
          >
            {stats.balance < 0 ? '−' : ''}{formatLargeNumber(Math.abs(stats.balance), country)}
          </div>
          <div className="ledger-rule" />
          <div style={{ display: 'flex', marginTop: theme.spacing.md }}>
            <Figure icon={LuArrowDownLeft} label="Income" value={formatLargeNumber(stats.income, country)} colour="var(--income)" />
            <div style={{ width: 1, background: 'var(--rule)', margin: `0 ${theme.spacing.md}` }} />
            <Figure icon={LuArrowUpRight} label="Expenses" value={formatLargeNumber(stats.expenses, country)} colour="var(--expense)" />
          </div>
        </section>

        <PaymentsCharts
          allTransactions={allTransactions}
          categories={data.payments.categories}
          country={country}
          isYearly={isYearly}
          selectedYear={selectedYear}
          selectedDate={selectedDate}
          navigate={navigate}
        />
      </div>

      <AddTransactionButton onClick={onOpenBottomSheet} />
    </>
  )
}

function Figure({ icon: Icon, label, value, colour }) {
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, color: 'var(--muted)' }}>
        <span style={{ color: colour, display: 'inline-flex' }}><Icon size={18} aria-hidden="true" /></span>
        {label}
      </div>
      <div className="money" style={{ fontFamily: 'var(--font-display)', fontSize: theme.typography.h4, fontWeight: 600, color: 'var(--ink)', marginTop: 2, overflowWrap: 'anywhere' }}>
        {value}
      </div>
    </div>
  )
}
