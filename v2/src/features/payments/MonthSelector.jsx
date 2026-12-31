import { LuChevronLeft, LuChevronRight } from 'react-icons/lu'
import { getMonthYear } from '../../utils/formatDate'
import theme from '../../theme'

export default function MonthSelector({ date, onPrev, onNext, disableNext }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: `${theme.spacing.sm} 0` }}>
      <button type="button" className="icon-btn" onClick={onPrev} aria-label="Previous month">
        <LuChevronLeft size={20} aria-hidden="true" />
      </button>
      <span style={{ fontFamily: 'var(--font-display)', fontSize: theme.typography.h5, fontWeight: 600, color: 'var(--ink)' }}>
        {getMonthYear(date)}
      </span>
      <button type="button" className="icon-btn" onClick={onNext} disabled={disableNext} aria-label="Next month" style={{ opacity: disableNext ? 0.35 : 1 }}>
        <LuChevronRight size={20} aria-hidden="true" />
      </button>
    </div>
  )
}
