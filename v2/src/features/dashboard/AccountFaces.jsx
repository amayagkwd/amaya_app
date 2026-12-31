import { LuArrowDownLeft, LuArrowUpRight, LuPencil, LuPlus, LuLandmark, LuBanknote, LuCreditCard, LuCalendarClock } from 'react-icons/lu'
import { formatCurrency } from '../../utils/formatCurrency'
import theme from '../../theme'

const minus = (value) => (value < 0 ? '−' : '')

/** The next date a given day of the month falls on, today included */
function nextDayOfMonth(day, from = new Date()) {
  if (!day) return null
  const y = from.getFullYear()
  const m = from.getMonth()
  const clamp = (yy, mm) => Math.min(day, new Date(yy, mm + 1, 0).getDate())
  const thisMonth = new Date(y, m, clamp(y, m))
  const today = new Date(y, m, from.getDate())
  if (thisMonth >= today) return thisMonth
  return new Date(y, m + 1, clamp(y, m + 1))
}

const shortDate = (d) => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
const ordinal = (n) => {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

/** Card surface: a tone shift inside one colour, soft printed shapes and a lifted shadow */
function Surface({ palette, glow, children }) {
  return (
    <div
      style={{
        position: 'relative',
        overflow: 'hidden',
        height: '100%',
        boxSizing: 'border-box',
        padding: 20,
        borderRadius: 22,
        background: `linear-gradient(150deg, ${palette.from} 0%, ${palette.to} 100%)`,
        color: palette.ink,
        boxShadow: `0 1px 0 rgba(255,255,255,0.18) inset, 0 14px 32px ${glow}`,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <span aria-hidden="true" style={{ position: 'absolute', right: -80, bottom: -110, width: 260, height: 260, borderRadius: '50%', background: 'rgba(255,255,255,0.08)', pointerEvents: 'none' }} />
      <span aria-hidden="true" style={{ position: 'absolute', right: 40, bottom: -150, width: 220, height: 220, borderRadius: '50%', background: 'rgba(255,255,255,0.06)', pointerEvents: 'none' }} />
      {children}
    </div>
  )
}

/** The contactless mark printed on a card */
function Contactless({ colour }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={colour} strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">
      <path d="M8.5 7.5a6.5 6.5 0 0 1 0 9" />
      <path d="M12 5a10 10 0 0 1 0 14" />
      <path d="M15.5 2.8a13.5 13.5 0 0 1 0 18.4" />
    </svg>
  )
}

/** The chip on a bank or credit card */
function Chip() {
  return (
    <span
      aria-hidden="true"
      style={{
        position: 'relative',
        display: 'block',
        width: 36,
        height: 27,
        borderRadius: 6,
        background: 'linear-gradient(135deg, #f4dc9a, #c9a24d)',
        overflow: 'hidden',
        boxShadow: '0 0 0 1px rgba(0,0,0,0.12) inset',
      }}
    >
      <span style={{ position: 'absolute', left: 0, right: 0, top: '50%', height: 1, background: 'rgba(80,58,10,0.35)' }} />
      <span style={{ position: 'absolute', top: 0, bottom: 0, left: '34%', width: 1, background: 'rgba(80,58,10,0.35)' }} />
      <span style={{ position: 'absolute', top: 0, bottom: 0, right: '34%', width: 1, background: 'rgba(80,58,10,0.35)' }} />
    </span>
  )
}

function Pill({ icon: Icon, label, value, onClick, palette }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={onClick ? `Add ${label.toLowerCase()}` : undefined}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        minHeight: 40,
        padding: '0 12px 0 8px',
        border: 'none',
        borderRadius: 12,
        background: 'rgba(255,255,255,0.16)',
        color: palette.ink,
        cursor: onClick ? 'pointer' : 'default',
        textAlign: 'left',
      }}
    >
      <span aria-hidden="true" style={{ display: 'grid', placeItems: 'center', width: 24, height: 24, borderRadius: 8, background: 'rgba(255,255,255,0.2)' }}>
        <Icon size={14} />
      </span>
      <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
        <span style={{ fontSize: 11, color: palette.dim }}>{label}</span>
        <span className="money" style={{ fontSize: 14, fontWeight: 600 }}>{value}</span>
      </span>
    </button>
  )
}

const GLOW = {
  bank: 'rgba(28, 47, 168, 0.30)',
  bank2: 'rgba(10, 90, 82, 0.28)',
  cash: 'rgba(176, 113, 26, 0.26)',
  credit: 'rgba(11, 12, 15, 0.34)',
}

/** Bank, second bank and cash */
export function AccountFace({ kind, name, typeLabel, period, balance = 0, income = 0, expenses = 0, country, onEdit, onIncome, onExpense }) {
  const palette = theme.accountCards[kind]
  const isCash = kind === 'cash'
  return (
    <Surface palette={palette} glow={GLOW[kind]}>
      <div style={{ position: 'relative', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 17, fontWeight: 600, letterSpacing: '-0.01em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</div>
          <div style={{ fontSize: 12, color: palette.dim, marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
            {isCash ? <LuBanknote size={13} aria-hidden="true" /> : <LuLandmark size={13} aria-hidden="true" />}
            {typeLabel}
          </div>
        </div>
        {isCash ? (
          <span style={{ fontSize: 12, color: palette.dim }}>{period}</span>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Contactless colour={palette.dim} />
            <Chip />
          </div>
        )}
      </div>

      <div style={{ position: 'relative' }}>
        <div style={{ fontSize: 12, color: palette.dim }}>{isCash ? 'In hand' : 'Balance'}</div>
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit ${name} balance`}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44, padding: 0, border: 'none', background: 'transparent', color: 'inherit', cursor: 'pointer' }}
        >
          <span className="money" style={{ fontSize: 34, fontWeight: 600, letterSpacing: '-0.02em', lineHeight: 1.1 }}>
            {minus(balance)}
            {formatCurrency(balance, country)}
          </span>
          <LuPencil size={15} aria-hidden="true" style={{ color: palette.dim }} />
        </button>
      </div>

      <div style={{ position: 'relative', display: 'flex', gap: 8 }}>
        <Pill icon={LuArrowDownLeft} label="Income" value={formatCurrency(income, country)} onClick={onIncome} palette={palette} />
        <Pill icon={LuArrowUpRight} label="Spent" value={formatCurrency(expenses, country)} onClick={onExpense} palette={palette} />
      </div>
    </Surface>
  )
}

/** The credit card: what is owed, when the statement is made and when payment is due */
export function CreditFace({ name, outstanding = 0, spent = 0, billingDay, dueDay, country, onEdit, onExpense, onPayment }) {
  const palette = theme.accountCards.credit
  const due = nextDayOfMonth(dueDay)
  const daysToDue = due ? Math.round((due - new Date(new Date().toDateString())) / 86400000) : null
  const dueSoon = daysToDue !== null && daysToDue <= 5 && outstanding > 0

  return (
    <Surface palette={palette} glow={GLOW.credit}>
      {/* A faint diagonal sheen, like brushed metal */}
      <span aria-hidden="true" style={{ position: 'absolute', inset: 0, background: 'linear-gradient(115deg, transparent 35%, rgba(255,255,255,0.07) 50%, transparent 65%)', pointerEvents: 'none' }} />
      <div style={{ position: 'relative', display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: 17, fontWeight: 600, letterSpacing: '-0.01em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</div>
          <div style={{ fontSize: 12, color: palette.dim, marginTop: 2, display: 'flex', alignItems: 'center', gap: 4 }}>
            <LuCreditCard size={13} aria-hidden="true" />
            Credit card
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <Contactless colour={palette.dim} />
          <Chip />
        </div>
      </div>

      <div style={{ position: 'relative' }}>
        <div style={{ fontSize: 12, color: palette.dim }}>Outstanding</div>
        <button
          type="button"
          onClick={onEdit}
          aria-label={`Edit ${name}`}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 8, minHeight: 44, padding: 0, border: 'none', background: 'transparent', color: 'inherit', cursor: 'pointer' }}
        >
          <span className="money" style={{ fontSize: 34, fontWeight: 600, letterSpacing: '-0.02em', lineHeight: 1.1 }}>
            {formatCurrency(Math.max(0, outstanding), country)}
          </span>
          <LuPencil size={15} aria-hidden="true" style={{ color: palette.dim }} />
        </button>
      </div>

      <div style={{ position: 'relative', display: 'flex', gap: 8, alignItems: 'center' }}>
        <Pill icon={LuArrowUpRight} label="Spent" value={formatCurrency(spent, country)} onClick={onExpense} palette={palette} />
        <button
          type="button"
          onClick={onPayment}
          aria-label="Record a card payment"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            minHeight: 40,
            padding: '0 12px 0 8px',
            border: 'none',
            borderRadius: 12,
            background: dueSoon ? '#ffffff' : 'rgba(255,255,255,0.16)',
            color: dueSoon ? 'var(--ink)' : palette.ink,
            cursor: 'pointer',
            textAlign: 'left',
          }}
        >
          <span aria-hidden="true" style={{ display: 'grid', placeItems: 'center', width: 24, height: 24, borderRadius: 8, background: dueSoon ? 'var(--expense-soft)' : 'rgba(255,255,255,0.2)', color: dueSoon ? 'var(--expense)' : 'inherit' }}>
            <LuCalendarClock size={14} />
          </span>
          <span style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.15 }}>
            <span style={{ fontSize: 11, color: dueSoon ? 'var(--muted)' : palette.dim }}>
              {due ? (daysToDue === 0 ? 'Due today' : `Due ${shortDate(due)}`) : 'Due date'}
            </span>
            <span style={{ fontSize: 14, fontWeight: 600 }}>{billingDay ? `Bill on ${ordinal(billingDay)}` : 'Pay card'}</span>
          </span>
        </button>
      </div>
    </Surface>
  )
}

/** The last card in the deck: add a bank account, a credit card or cash */
export function AddCardFace({ onAdd, hint }) {
  return (
    <button
      type="button"
      onClick={onAdd}
      style={{
        width: '100%',
        height: '100%',
        boxSizing: 'border-box',
        borderRadius: 22,
        border: '1.5px dashed var(--rule-strong)',
        background: 'var(--surface)',
        color: 'var(--ink)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 10,
        cursor: 'pointer',
        boxShadow: 'var(--shadow-1)',
      }}
    >
      <span aria-hidden="true" style={{ display: 'grid', placeItems: 'center', width: 52, height: 52, borderRadius: 16, background: 'var(--accent)', color: 'var(--accent-ink)', boxShadow: '0 8px 20px rgba(51, 82, 245, 0.3)' }}>
        <LuPlus size={24} />
      </span>
      <span style={{ fontSize: 17, fontWeight: 600 }}>Add a card</span>
      <span style={{ fontSize: 13, color: 'var(--muted)' }}>{hint}</span>
    </button>
  )
}
