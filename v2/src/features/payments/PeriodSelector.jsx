import { useState, useMemo } from 'react'
import { LuChevronLeft, LuChevronRight, LuChevronDown, LuCheck } from 'react-icons/lu'
import { getMonthYear } from '../../utils/formatDate'
import theme from '../../theme'

const optionStyle = (selected) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'space-between',
  width: '100%',
  minHeight: 44,
  padding: `0 ${theme.spacing.lg}`,
  background: selected ? 'var(--accent-soft)' : 'transparent',
  color: selected ? 'var(--accent-deep)' : 'var(--ink)',
  border: 'none',
  borderBottom: '1px solid var(--rule)',
  textAlign: 'left',
  cursor: 'pointer',
  fontSize: theme.typography.body,
  fontWeight: selected ? 600 : 400,
  fontFamily: 'inherit'
})

export default function PeriodSelector({ selectedDate, onDateChange, selectedYear, onYearChange, isYearly, onYearlyToggle }) {
  const [dropdownOpen, setDropdownOpen] = useState(false)
  // What the user is typing in the year box. null means show the year already selected.
  const [yearDraft, setYearDraft] = useState(null)
  const customYear = yearDraft ?? (selectedYear?.toString() || new Date().getFullYear().toString())

  const last12Months = useMemo(() => {
    const months = []
    const now = new Date()
    for (let i = 0; i < 12; i++) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
      months.push(date)
    }
    return months
  }, [])

  const handleYearlyClick = () => {
    // Only a complete four-digit year is accepted; otherwise keep the year already showing
    const year = /^\d{4}$/.test(customYear) ? parseInt(customYear, 10) : selectedYear
    onYearlyToggle(true)
    onYearChange(year)
    setDropdownOpen(false)
  }

  const handleMonthSelect = (date) => {
    onYearlyToggle(false)
    onDateChange(date)
    setDropdownOpen(false)
  }

  const handleYearInputChange = (e) => {
    const value = e.target.value
    if (/^\d{0,4}$/.test(value)) {
      setYearDraft(value)
      if (value.length === 4) {
        onYearChange(parseInt(value))
      }
    }
  }

  const now = new Date()
  const atLatest = isYearly
    ? selectedYear >= now.getFullYear()
    : selectedDate.getFullYear() > now.getFullYear() ||
      (selectedDate.getFullYear() === now.getFullYear() && selectedDate.getMonth() >= now.getMonth())

  const step = (direction) => {
    if (isYearly) {
      onYearChange(selectedYear + direction)
    } else {
      onDateChange(new Date(selectedDate.getFullYear(), selectedDate.getMonth() + direction, 1))
    }
  }

  const displayText = isYearly ? `Year ${selectedYear}` : getMonthYear(selectedDate)

  return (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'center', flexShrink: 0, marginRight: -10 }}>
      <button type="button" className="icon-btn" onClick={() => step(-1)} aria-label={isYearly ? 'Previous year' : 'Previous month'} style={{ width: 36 }}>
        <LuChevronLeft size={20} aria-hidden="true" />
      </button>

      <button
        type="button"
        onClick={() => setDropdownOpen(!dropdownOpen)}
        aria-haspopup="listbox"
        aria-expanded={dropdownOpen}
        style={{
          minHeight: 44,
          padding: `0 ${theme.spacing.xs}`,
          background: 'transparent',
          border: 'none',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: theme.spacing.xs,
          color: 'var(--ink)',
          fontFamily: 'var(--font-display)',
          fontSize: theme.typography.h6,
          fontWeight: 600,
          whiteSpace: 'nowrap'
        }}
      >
        {displayText}
        <LuChevronDown size={16} aria-hidden="true" style={{ color: 'var(--muted)' }} />
      </button>

      <button type="button" className="icon-btn" onClick={() => step(1)} disabled={atLatest} aria-label={isYearly ? 'Next year' : 'Next month'} style={{ width: 36, opacity: atLatest ? 0.35 : 1 }}>
        <LuChevronRight size={20} aria-hidden="true" />
      </button>

      {dropdownOpen && (
        <>
          <div onClick={() => setDropdownOpen(false)} style={{ position: 'fixed', inset: 0, zIndex: 10 }} />
          <div
            role="listbox"
            style={{
              position: 'absolute',
              top: '100%',
              right: 0,
              marginTop: theme.spacing.xs,
              background: 'var(--surface)',
              border: '1px solid var(--rule)',
              borderRadius: theme.borderRadius.lg,
              boxShadow: 'var(--shadow-2)',
              zIndex: 11,
              minWidth: 200,
              maxHeight: 320,
              overflowY: 'auto'
            }}
          >
            <div style={{ background: isYearly ? 'var(--accent-soft)' : 'transparent', borderBottom: '1px solid var(--rule)' }}>
              <button type="button" onClick={handleYearlyClick} style={{ ...optionStyle(isYearly), borderBottom: 'none' }}>
                Yearly
                {isYearly ? <LuCheck size={16} aria-hidden="true" /> : null}
              </button>
              {isYearly && (
                <div style={{ padding: `0 ${theme.spacing.lg} ${theme.spacing.md}` }}>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={customYear}
                    onChange={handleYearInputChange}
                    onClick={(e) => e.stopPropagation()}
                    placeholder="YYYY"
                    maxLength={4}
                    aria-label="Year"
                    className="money"
                    style={{ width: '100%', boxSizing: 'border-box', minHeight: 40, padding: `0 ${theme.spacing.md}`, fontSize: theme.typography.body }}
                  />
                </div>
              )}
            </div>

            {last12Months.map((month) => {
              const selected = !isYearly && selectedDate.getMonth() === month.getMonth() && selectedDate.getFullYear() === month.getFullYear()
              return (
                <button type="button" key={month.getTime()} onClick={() => handleMonthSelect(month)} style={optionStyle(selected)}>
                  {getMonthYear(month)}
                  {selected ? <LuCheck size={16} aria-hidden="true" /> : null}
                </button>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
