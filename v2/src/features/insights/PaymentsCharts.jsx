import { useMemo, useState, useEffect } from 'react'
import { createPortal } from 'react-dom'
import { LuChevronLeft, LuChevronRight, LuX, LuArrowUpRight, LuChartPie } from 'react-icons/lu'
import { formatCurrency } from '../../utils/formatCurrency'
import { formatLargeNumber } from '../../utils/formatLargeNumber'
import * as FinancialCalcs from '../../services/financialCalculations'
import { EmptyState } from '../common/ui'
import theme from '../../theme'

const SERIES = theme.chartColors
const NEUTRAL_BAR = 'var(--rule-strong)'
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

const axisText = { fontSize: 12, color: 'var(--muted)' }

const shortDate = (dateStr) =>
  new Date(dateStr + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

export default function PaymentsCharts({ allTransactions, categories, country, isYearly, selectedYear, selectedDate, navigate }) {
  const [selectedDay, setSelectedDay] = useState(null)
  const [selectedMonth, setSelectedMonth] = useState(null)
  const [view, setView] = useState('expense')

  // Disable scroll when modal is open
  useEffect(() => {
    document.body.style.overflow = selectedDay || selectedMonth ? 'hidden' : 'unset'
    return () => {
      document.body.style.overflow = 'unset'
    }
  }, [selectedDay, selectedMonth])

  const weeklyData = useMemo(() => {
    const expenseTxns = allTransactions.filter(t => t.type === 'expense')

    // Group by date
    const byDate = {}
    const transactionsByDate = {}
    expenseTxns.forEach(t => {
      const dateStr = t.date
      byDate[dateStr] = (byDate[dateStr] || 0) + t.amount
      if (!transactionsByDate[dateStr]) transactionsByDate[dateStr] = []
      transactionsByDate[dateStr].push(t)
    })

    // Always the month the user selected (not the first expense found)
    const year = selectedDate.getFullYear()
    const month = selectedDate.getMonth()

    const firstDayOfMonth = new Date(year, month, 1)
    const lastDayOfMonth = new Date(year, month + 1, 0)

    // Create weeks with padding from previous/next months
    const weeks = []
    let currentWeekData = []
    let currentWeekIndex = 0
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const currentDate = new Date(firstDayOfMonth)

    // Pad the beginning with previous month dates if first day is not Sunday
    const firstDayOfWeek = firstDayOfMonth.getDay() // 0 = Sunday
    if (firstDayOfWeek !== 0) {
      const prevMonthDate = new Date(year, month, 0) // Last day of previous month
      for (let i = firstDayOfWeek - 1; i >= 0; i--) {
        const padDate = new Date(prevMonthDate)
        padDate.setDate(prevMonthDate.getDate() - i)
        const y = padDate.getFullYear()
        const m = String(padDate.getMonth() + 1).padStart(2, '0')
        const d = String(padDate.getDate()).padStart(2, '0')
        const dateStr = `${y}-${m}-${d}`

        currentWeekData.push({
          date: padDate.getDate(),
          amount: byDate[dateStr] || 0,
          dateStr: dateStr,
          isOutsideMonth: true
        })
      }
    }

    // Add current month dates
    while (currentDate <= lastDayOfMonth) {
      const y = currentDate.getFullYear()
      const m = String(currentDate.getMonth() + 1).padStart(2, '0')
      const d = String(currentDate.getDate()).padStart(2, '0')
      const dateStr = `${y}-${m}-${d}`
      const dayOfWeek = currentDate.getDay() // 0 = Sunday

      currentWeekData.push({
        date: currentDate.getDate(),
        amount: byDate[dateStr] || 0,
        dateStr: dateStr,
        isOutsideMonth: false
      })

      const checkDate = new Date(currentDate)
      checkDate.setHours(0, 0, 0, 0)
      if (checkDate.getTime() === today.getTime()) {
        currentWeekIndex = weeks.length
      }

      // End of week (Saturday)
      if (dayOfWeek === 6) {
        weeks.push([...currentWeekData])
        currentWeekData = []
      }

      currentDate.setDate(currentDate.getDate() + 1)
    }

    // Pad the last week with next month dates if needed
    if (currentWeekData.length > 0) {
      const nextMonthDate = new Date(year, month + 1, 1) // First day of next month
      const daysToAdd = 7 - currentWeekData.length
      for (let i = 0; i < daysToAdd; i++) {
        const padDate = new Date(nextMonthDate)
        padDate.setDate(nextMonthDate.getDate() + i)
        const y = padDate.getFullYear()
        const m = String(padDate.getMonth() + 1).padStart(2, '0')
        const d = String(padDate.getDate()).padStart(2, '0')
        const dateStr = `${y}-${m}-${d}`

        currentWeekData.push({
          date: padDate.getDate(),
          amount: byDate[dateStr] || 0,
          dateStr: dateStr,
          isOutsideMonth: true
        })
      }
      weeks.push([...currentWeekData])
    }

    return { weeks, currentWeekIndex, transactionsByDate }
  }, [allTransactions, selectedDate])

  const monthlyData = useMemo(() => {
    if (!isYearly) return { months: [], categoryByMonth: {} }

    const expenseTxns = allTransactions.filter(t => t.type === 'expense')

    const byMonth = {}
    const categoryByMonth = {}

    expenseTxns.forEach(t => {
      const date = new Date(t.date)
      const monthIndex = date.getMonth() // 0-11

      byMonth[monthIndex] = (byMonth[monthIndex] || 0) + t.amount

      if (!categoryByMonth[monthIndex]) categoryByMonth[monthIndex] = {}
      const category = categories.find(c => c.id === t.categoryId)
      const isBalanceTransaction = t.note?.startsWith('Balance of ')
      const isBalanceUpdate = t.isBalanceUpdate || false
      const isMonthBalance = t.categoryId === 'month-balance'

      let categoryName
      if (isMonthBalance) {
        categoryName = t.category || 'Balance'
      } else if (isBalanceTransaction) {
        categoryName = 'Balance Transaction'
      } else if (isBalanceUpdate) {
        categoryName = 'Balance Updated'
      } else {
        categoryName = category?.name || 'Unknown'
      }

      categoryByMonth[monthIndex][categoryName] = (categoryByMonth[monthIndex][categoryName] || 0) + t.amount
    })

    const months = MONTH_NAMES.map((monthName, i) => ({ month: i, monthName, amount: byMonth[i] || 0 }))
    return { months, categoryByMonth }
  }, [allTransactions, isYearly, categories])

  // Use centralized calculation service for breakdowns
  const incomeBreakdown = useMemo(() =>
    FinancialCalcs.calculateCategoryBreakdown(allTransactions, categories, 'income'),
    [allTransactions, categories]
  )

  const expenseBreakdown = useMemo(() =>
    FinancialCalcs.calculateCategoryBreakdown(allTransactions, categories, 'expense'),
    [allTransactions, categories]
  )

  const needsVsWants = useMemo(() =>
    FinancialCalcs.calculateNeedsVsWants(allTransactions),
    [allTransactions]
  )

  const hasSpendOverTime = isYearly
    ? monthlyData.months.some(m => m.amount > 0)
    : weeklyData.weeks.some(w => w.some(d => d.amount > 0))
  const hasAnything = hasSpendOverTime || expenseBreakdown || incomeBreakdown || needsVsWants

  if (!hasAnything) {
    return (
      <div className="card" style={{ padding: theme.spacing.lg }}>
        <EmptyState
          icon={LuChartPie}
          title={isYearly ? `Nothing recorded in ${selectedYear}` : 'Nothing recorded this month'}
          body="Charts appear once you log an income or an expense in this period. Pick another month above, or add a transaction."
        />
      </div>
    )
  }

  const handleLegendItemClick = (chartType, itemName) => {
    if (!navigate) return
    const navigationState = {
      filterType: chartType, // 'expense', 'income', or 'needs-wants'
      filterValue: itemName, // category name or 'Needs'/'Wants'
      isYearly,
      selectedDate,
      selectedYear
    }
    if (chartType === 'expense' || chartType === 'income') {
      const category = categories?.find(c => c.name === itemName)
      if (category) navigationState.categoryId = category.id
    }
    navigate('/payments', { state: navigationState })
  }

  const breakdownByView = { expense: expenseBreakdown, income: incomeBreakdown, 'needs-wants': needsVsWants }
  const titleByView = { expense: 'Where the money went', income: 'Where the money came from', 'needs-wants': 'Needs and wants' }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: theme.spacing.lg }}>
      {/* The breakdown is the screen's one big moment, so it comes first */}
      <section className="card" style={{ padding: theme.spacing.lg }} aria-label="Breakdown">
        <Segmented
          label="Breakdown view"
          value={view}
          onChange={setView}
          options={[
            { value: 'expense', label: 'Expenses' },
            { value: 'income', label: 'Income' },
            { value: 'needs-wants', label: 'Needs & wants' }
          ]}
        />
        <h3 style={{ fontSize: theme.typography.h5, fontWeight: 600, margin: `${theme.spacing.lg} 0 0`, color: 'var(--ink)' }}>
          {titleByView[view]}
        </h3>
        {/* key resets the highlighted segment when the view changes */}
        <Breakdown
          key={view}
          chartType={view}
          chartData={breakdownByView[view] ? { ...breakdownByView[view], country } : null}
          onOpen={(name) => handleLegendItemClick(view, name)}
          canOpen={!!navigate}
        />
      </section>

      <section className="card" style={{ padding: theme.spacing.lg }} aria-label="Spending over time">
        {isYearly ? (
          <MonthBars months={monthlyData.months} country={country} year={selectedYear} onSelect={setSelectedMonth} />
        ) : (
          <WeekBars
            key={`${selectedDate.getFullYear()}-${selectedDate.getMonth()}`}
            weeklyData={weeklyData}
            country={country}
            onSelect={setSelectedDay}
          />
        )}
      </section>

      {selectedDay && selectedDay.amount > 0 && createPortal(
        <Sheet
          title={formatCurrency(selectedDay.amount, country)}
          subtitle={new Date(selectedDay.dateStr + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short', year: 'numeric' })}
          onClose={() => setSelectedDay(null)}
        >
          {weeklyData.transactionsByDate[selectedDay.dateStr]?.map(txn => {
            const category = categories.find(c => c.id === txn.categoryId)
            const isBalanceTransaction = txn.note?.startsWith('Balance of ')
            const isBalanceUpdate = txn.isBalanceUpdate || false
            const isMonthBalance = txn.categoryId === 'month-balance'

            let displayName
            if (isMonthBalance) {
              displayName = txn.category || 'Balance'
            } else if (isBalanceTransaction) {
              displayName = 'Balance Transaction'
            } else if (isBalanceUpdate) {
              displayName = 'Balance Updated'
            } else {
              displayName = category?.name || 'Unknown'
            }

            return (
              <SheetRow key={txn.id} name={displayName} note={txn.note} amount={`−${formatCurrency(txn.amount, country)}`} />
            )
          })}
        </Sheet>,
        document.body
      )}

      {selectedMonth && selectedMonth.amount > 0 && createPortal(
        <Sheet
          title={formatCurrency(selectedMonth.amount, country)}
          subtitle={`${selectedMonth.monthName} ${selectedYear}`}
          onClose={() => setSelectedMonth(null)}
        >
          {monthlyData.categoryByMonth[selectedMonth.month] &&
            Object.entries(monthlyData.categoryByMonth[selectedMonth.month])
              .sort((a, b) => b[1] - a[1])
              .map(([categoryName, amount]) => (
                <SheetRow key={categoryName} name={categoryName} amount={formatCurrency(amount, country)} />
              ))}
        </Sheet>,
        document.body
      )}
    </div>
  )
}

/* ---------- Small shared pieces (local to this screen) ---------- */

function Segmented({ label, value, onChange, options }) {
  return (
    <div
      role="tablist"
      aria-label={label}
      style={{ display: 'flex', gap: 2, padding: 4, background: 'var(--surface-3)', borderRadius: 'var(--radius-control)' }}
    >
      {options.map(opt => {
        const active = opt.value === value
        return (
          <button
            key={opt.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            style={{
              flex: '1 1 auto',
              minHeight: 40,
              padding: '0 12px',
              border: 'none',
              borderRadius: 8,
              cursor: 'pointer',
              fontFamily: 'var(--font-body)',
              fontSize: 13,
              whiteSpace: 'nowrap',
              fontWeight: active ? 600 : 500,
              background: active ? 'var(--surface)' : 'transparent',
              color: active ? 'var(--ink)' : 'var(--muted)',
              boxShadow: active ? 'var(--shadow-1)' : 'none',
              transition: 'opacity var(--dur-micro) var(--ease-out)'
            }}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}

function Sheet({ title, subtitle, onClose, children }) {
  return (
    <>
      <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(20, 28, 24, 0.45)', zIndex: 300 }} />
      <div
        role="dialog"
        aria-modal="true"
        style={{
          position: 'fixed',
          left: '50%',
          bottom: 0,
          transform: 'translateX(-50%)',
          width: '100%',
          maxWidth: 480,
          maxHeight: '75vh',
          overflowY: 'auto',
          background: 'var(--surface)',
          borderRadius: 'var(--radius-sheet) var(--radius-sheet) 0 0',
          padding: `${theme.spacing.xl} ${theme.spacing.lg} ${theme.spacing.xxl}`,
          boxShadow: 'var(--shadow-3)',
          zIndex: 301
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: theme.spacing.md }}>
          <div>
            <div className="money" style={{ fontFamily: 'var(--font-display)', fontSize: theme.typography.h3, fontWeight: 600, color: 'var(--ink)' }}>
              {title}
            </div>
            <div style={{ fontSize: 14, color: 'var(--muted)', marginTop: 2 }}>{subtitle}</div>
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <LuX size={20} aria-hidden="true" />
          </button>
        </div>
        <div className="ledger-rule" style={{ marginBottom: theme.spacing.sm }} />
        <div>{children}</div>
      </div>
    </>
  )
}

function SheetRow({ name, note, amount }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: theme.spacing.md, padding: `${theme.spacing.md} 0`, borderBottom: '1px solid var(--rule)' }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 15, fontWeight: 500, color: 'var(--ink)' }}>{name}</div>
        {note ? <div style={{ fontSize: 13, color: 'var(--muted)', marginTop: 2, overflowWrap: 'anywhere' }}>{note}</div> : null}
      </div>
      <span className="money" style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: 15, color: 'var(--ink)', whiteSpace: 'nowrap' }}>
        {amount}
      </span>
    </div>
  )
}

/* ---------- Bar charts over time ---------- */

const PLOT_HEIGHT = 168

// Rounds the top of the scale up to a friendly figure (1, 2, 2.5 or 5 times a power of ten), so the gridlines read cleanly
function niceCeil(value) {
  if (!(value > 0)) return 0
  const power = Math.pow(10, Math.floor(Math.log10(value)))
  const step = [1, 2, 2.5, 5, 10].find(m => m * power >= value)
  return step * power
}

function BarPlot({ bars, max: rawMax, country, labelAll, onSelect }) {
  const max = niceCeil(rawMax)
  const peak = bars.reduce((best, b) => (b.amount > best ? b.amount : best), 0)
  const ticks = [max, max / 2, 0]
  return (
    <div style={{ display: 'flex', gap: theme.spacing.sm }}>
      <div style={{ position: 'relative', width: 44, height: PLOT_HEIGHT, flexShrink: 0 }}>
        {ticks.map((tick, i) => (
          <span
            key={i}
            className="money"
            style={{ ...axisText, position: 'absolute', right: 0, top: `${(i / 2) * 100}%`, transform: 'translateY(-50%)', lineHeight: 1 }}
          >
            {tick === 0 ? '0' : formatLargeNumber(Math.round(tick), country)}
          </span>
        ))}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ position: 'relative', height: PLOT_HEIGHT }}>
          {ticks.map((_, i) => (
            <div key={i} style={{ position: 'absolute', left: 0, right: 0, top: `${(i / 2) * 100}%`, borderTop: `1px ${i === 2 ? 'solid' : 'dashed'} var(--rule)` }} />
          ))}
          <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'stretch', gap: bars.length > 7 ? 2 : 6 }}>
            {bars.map((bar, i) => {
              const isPeak = bar.amount > 0 && bar.amount === peak
              const h = bar.amount > 0 && max > 0 ? Math.max((bar.amount / max) * PLOT_HEIGHT, 4) : 0
              const showLabel = bar.amount > 0 && (labelAll || isPeak)
              return (
                <button
                  key={i}
                  onClick={() => bar.amount > 0 && onSelect(bar.raw)}
                  disabled={bar.amount <= 0}
                  aria-label={`${bar.ariaLabel}: ${formatCurrency(bar.amount, country)}`}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'flex-end',
                    alignItems: 'center',
                    background: 'none',
                    border: 'none',
                    padding: 0,
                    cursor: bar.amount > 0 ? 'pointer' : 'default'
                  }}
                >
                  {showLabel ? (
                    <span className="money" style={{ ...axisText, color: isPeak ? 'var(--ink)' : 'var(--muted)', fontWeight: isPeak ? 600 : 400, marginBottom: 4, whiteSpace: 'nowrap', lineHeight: 1 }}>
                      {formatLargeNumber(bar.amount, country)}
                    </span>
                  ) : null}
                  <span
                    style={{
                      display: 'block',
                      width: '100%',
                      maxWidth: 32,
                      height: h,
                      borderRadius: '4px 4px 0 0',
                      background: isPeak ? 'var(--accent)' : NEUTRAL_BAR,
                      opacity: bar.faded ? 0.5 : 1
                    }}
                  />
                </button>
              )
            })}
          </div>
        </div>
        <div style={{ display: 'flex', gap: bars.length > 7 ? 2 : 6, marginTop: 6 }}>
          {bars.map((bar, i) => (
            <span key={i} style={{ ...axisText, flex: 1, textAlign: 'center', color: bar.faded ? 'var(--faint)' : 'var(--muted)', lineHeight: '16px' }}>
              {bar.label}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

function ChartHeader({ title, total, caption, controls }) {
  return (
    <div style={{ marginBottom: theme.spacing.lg }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm }}>
        <h3 style={{ fontSize: theme.typography.h5, fontWeight: 600, margin: 0, color: 'var(--ink)' }}>{title}</h3>
        {controls}
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: theme.spacing.sm, marginTop: theme.spacing.xs }}>
        <span className="money" style={{ fontFamily: 'var(--font-display)', fontSize: theme.typography.h3, fontWeight: 600, color: 'var(--ink)' }}>
          {total}
        </span>
        <span style={{ fontSize: 13, color: 'var(--muted)' }}>{caption}</span>
      </div>
    </div>
  )
}

function WeekBars({ weeklyData, country, onSelect }) {
  const { weeks, currentWeekIndex } = weeklyData
  const [week, setWeek] = useState(currentWeekIndex)
  const days = weeks[week] || []

  // Scaled to the week on show, so a quiet week is still readable
  const max = days.reduce((m, d) => (d.amount > m ? d.amount : m), 0)

  const weekTotal = days.reduce((s, d) => s + d.amount, 0)
  const dayNames = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
  const bars = days.map((d, i) => ({
    amount: d.amount,
    label: String(d.date),
    sub: dayNames[i],
    faded: d.isOutsideMonth,
    raw: d,
    ariaLabel: shortDate(d.dateStr)
  }))

  const pagerBtn = (disabled) => ({ opacity: disabled ? 0.35 : 1 })

  return (
    <>
      <ChartHeader
        title="Spending by day"
        total={formatCurrency(weekTotal, country)}
        caption={days.length ? `${shortDate(days[0].dateStr)} to ${shortDate(days[days.length - 1].dateStr)}` : ''}
        controls={
          weeks.length > 1 ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <button className="icon-btn" aria-label="Previous week" disabled={week === 0} style={pagerBtn(week === 0)} onClick={() => setWeek(w => Math.max(0, w - 1))}>
                <LuChevronLeft size={20} aria-hidden="true" />
              </button>
              <span style={{ fontSize: 13, color: 'var(--muted)', minWidth: 52, textAlign: 'center' }}>Week {week + 1}</span>
              <button className="icon-btn" aria-label="Next week" disabled={week === weeks.length - 1} style={pagerBtn(week === weeks.length - 1)} onClick={() => setWeek(w => Math.min(weeks.length - 1, w + 1))}>
                <LuChevronRight size={20} aria-hidden="true" />
              </button>
            </div>
          ) : null
        }
      />
      {max > 0 ? (
        <>
          <BarPlot bars={bars} max={max} country={country} onSelect={onSelect} />
          <p style={{ fontSize: 13, color: 'var(--muted)', margin: `${theme.spacing.md} 0 0` }}>
            The tallest day of the week is highlighted. Tap a bar to see what was spent.
          </p>
        </>
      ) : (
        <p style={{ fontSize: 14, color: 'var(--muted)', padding: `${theme.spacing.xl} 0`, textAlign: 'center', margin: 0 }}>
          No spending recorded this month.
        </p>
      )}
    </>
  )
}

function MonthBars({ months, country, year, onSelect }) {
  const max = months.reduce((m, x) => (x.amount > m ? x.amount : m), 0)
  const total = months.reduce((s, x) => s + x.amount, 0)
  const bars = months.map(m => ({
    amount: m.amount,
    label: m.monthName.slice(0, 1),
    raw: m,
    ariaLabel: `${m.monthName} ${year}`
  }))
  return (
    <>
      <ChartHeader title="Spending by month" total={formatCurrency(total, country)} caption={String(year)} />
      {max > 0 ? (
        <>
          <BarPlot bars={bars} max={max} country={country} onSelect={onSelect} />
          <p style={{ fontSize: 13, color: 'var(--muted)', margin: `${theme.spacing.md} 0 0` }}>
            The biggest month is highlighted. Tap a bar to see its categories.
          </p>
        </>
      ) : (
        <p style={{ fontSize: 14, color: 'var(--muted)', padding: `${theme.spacing.xl} 0`, textAlign: 'center', margin: 0 }}>
          No spending recorded this year.
        </p>
      )}
    </>
  )
}

/* ---------- Donut, stacked bar and ranked legend ---------- */

function Donut({ segments, total, selected, onSelect, centreLabel, centreValue }) {
  const size = 200
  const stroke = 26
  const r = (size - stroke) / 2 - 2
  const C = 2 * Math.PI * r
  const offsets = segments.reduce((acc, seg) => [...acc, acc[acc.length - 1] + (total > 0 ? (seg.value / total) * C : 0)], [0])
  return (
    <div style={{ position: 'relative', width: size, height: size, margin: `${theme.spacing.lg} auto ${theme.spacing.md}` }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label="Breakdown chart" style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={stroke} />
        {segments.map((seg, i) => {
          const len = total > 0 ? (seg.value / total) * C : 0
          const gap = segments.length > 1 ? Math.min(2, len * 0.3) : 0
          const el = (
            <circle
              key={seg.name}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={seg.colour}
              strokeWidth={selected === i ? stroke + 6 : stroke}
              strokeDasharray={`${Math.max(len - gap, 0)} ${C - Math.max(len - gap, 0)}`}
              strokeDashoffset={-offsets[i]}
              opacity={selected == null || selected === i ? 1 : 0.3}
              style={{ cursor: 'pointer', transition: 'opacity var(--dur-short) var(--ease-out)' }}
              onClick={() => onSelect(selected === i ? null : i)}
            />
          )
          return el
        })}
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', padding: 44, pointerEvents: 'none' }}>
        <span style={{ fontSize: 13, color: 'var(--muted)', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{centreLabel}</span>
        <span className="money" style={{ fontFamily: 'var(--font-display)', fontSize: theme.typography.h4, fontWeight: 600, color: 'var(--ink)', marginTop: 2 }}>{centreValue}</span>
      </div>
    </div>
  )
}

function Breakdown({ chartType, chartData, onOpen, canOpen }) {
  const [selected, setSelected] = useState(null)

  const rows = useMemo(() => {
    if (!chartData) return []
    const sorted = [...chartData.data].filter(d => d.value > 0).sort((a, b) => b.value - a.value)
    return sorted.map((d, i) => ({
      ...d,
      colour: chartType === 'needs-wants' ? (d.name === 'Needs' ? 'var(--accent)' : 'var(--cat-2)') : SERIES[i % SERIES.length]
    }))
  }, [chartData, chartType])

  if (!chartData || rows.length === 0) {
    return (
      <p style={{ fontSize: 14, color: 'var(--muted)', padding: `${theme.spacing.xxl} 0`, textAlign: 'center', margin: 0 }}>
        {chartType === 'income' && 'No income recorded in this period.'}
        {chartType === 'expense' && 'No expenses recorded in this period.'}
        {chartType === 'needs-wants' && 'No expenses in this period have been marked as a need or a want. You can set this for each category in Settings.'}
      </p>
    )
  }

  const { total, country } = chartData
  const active = selected != null ? rows[selected] : null
  const unclassified = chartType === 'needs-wants' ? total - rows.reduce((s, r) => s + r.value, 0) : 0

  return (
    <div>
      {chartType === 'needs-wants' ? (
        <div style={{ margin: `${theme.spacing.lg} 0 ${theme.spacing.md}` }}>
          <div className="money" style={{ fontFamily: 'var(--font-display)', fontSize: theme.typography.h3, fontWeight: 600, color: 'var(--ink)', marginBottom: theme.spacing.sm }}>
            {formatCurrency(total, country)}
            <span style={{ fontFamily: 'var(--font-body)', fontSize: 13, fontWeight: 400, color: 'var(--muted)', marginLeft: 8 }}>total expenses</span>
          </div>
          <div style={{ display: 'flex', height: 22, borderRadius: 6, overflow: 'hidden', gap: 2, background: 'var(--surface-3)' }} role="img" aria-label="Needs and wants split">
            {rows.map((r, i) => (
              <button
                key={r.name}
                aria-label={`${r.name} ${r.percentage}%`}
                onClick={() => setSelected(selected === i ? null : i)}
                style={{ width: `${(r.value / total) * 100}%`, border: 'none', padding: 0, background: r.colour, cursor: 'pointer', opacity: selected == null || selected === i ? 1 : 0.3, transition: 'opacity var(--dur-short) var(--ease-out)' }}
              />
            ))}
          </div>
        </div>
      ) : (
        <Donut
          segments={rows}
          total={total}
          selected={selected}
          onSelect={setSelected}
          centreLabel={active ? active.name : chartType === 'income' ? 'Total income' : 'Total expenses'}
          centreValue={formatCurrency(active ? active.value : total, country)}
        />
      )}

      <div style={{ borderTop: '1px solid var(--rule)' }}>
        {rows.map((r, i) => {
          const isActive = selected === i
          const share = total > 0 ? (r.value / total) * 100 : 0
          return (
            <div key={r.name} style={{ borderBottom: '1px solid var(--rule)', background: isActive ? 'var(--accent-soft)' : 'transparent', transition: 'opacity var(--dur-micro) var(--ease-out)' }}>
              <button
                onClick={() => setSelected(isActive ? null : i)}
                aria-pressed={isActive}
                style={{ display: 'block', width: '100%', minHeight: 56, padding: `${theme.spacing.sm} ${theme.spacing.xs}`, background: 'none', border: 'none', textAlign: 'left', cursor: 'pointer', fontFamily: 'var(--font-body)' }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: theme.spacing.sm }}>
                  <span style={{ width: 10, height: 10, borderRadius: '50%', background: r.colour, flexShrink: 0 }} />
                  <span style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 500, color: 'var(--ink)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.name}</span>
                  <span className="money" style={{ fontFamily: 'var(--font-display)', fontSize: 15, fontWeight: 600, color: 'var(--ink)' }}>{formatCurrency(r.value, country)}</span>
                  <span className="money" style={{ fontSize: 13, color: 'var(--muted)', minWidth: 38, textAlign: 'right' }}>{r.percentage}%</span>
                </span>
                <span style={{ display: 'block', height: 4, borderRadius: 4, background: 'var(--surface-3)', margin: `${theme.spacing.sm} 0 0 18px`, overflow: 'hidden' }}>
                  <span style={{ display: 'block', height: '100%', width: `${share}%`, background: r.colour, borderRadius: 4 }} />
                </span>
              </button>
              {isActive && canOpen ? (
                <div style={{ padding: `0 ${theme.spacing.xs} ${theme.spacing.md} 18px` }}>
                  <button className="btn btn--secondary btn--small" onClick={() => onOpen(r.name)}>
                    View transactions
                    <LuArrowUpRight size={16} aria-hidden="true" />
                  </button>
                </div>
              ) : null}
            </div>
          )
        })}
        {unclassified > 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: theme.spacing.sm, minHeight: 48, padding: `0 ${theme.spacing.xs}`, borderBottom: '1px solid var(--rule)' }}>
            <span style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--surface-3)', border: '1px solid var(--rule-strong)', flexShrink: 0 }} />
            <span style={{ flex: 1, fontSize: 14, color: 'var(--muted)' }}>Not marked as need or want</span>
            <span className="money" style={{ fontSize: 14, color: 'var(--muted)' }}>{formatCurrency(unclassified, country)}</span>
          </div>
        ) : null}
      </div>
    </div>
  )
}
