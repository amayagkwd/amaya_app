import { LuPlus } from 'react-icons/lu'
import theme from '../../theme'

// The one primary action on most screens. It floats above the bottom bar, inside the app column,
// and every page leaves room under its content so it never covers a row.
export default function AddTransactionButton({ onClick, mode = 'transaction' }) {
  const label = mode === 'reminder' ? 'Add reminder' : mode === 'settleup' ? 'Add expense' : 'Add transaction'
  return (
    <div
      style={{
        position: 'fixed',
        left: 0,
        right: 0,
        bottom: `calc(${theme.layout.bottomNavHeight} + 16px)`,
        maxWidth: theme.layout.maxWidth,
        margin: '0 auto',
        display: 'flex',
        justifyContent: 'flex-end',
        padding: `0 ${theme.spacing.lg}`,
        pointerEvents: 'none',
        zIndex: theme.zIndex.fab
      }}
    >
      <button
        type="button"
        className="btn btn--primary"
        onClick={onClick}
        aria-label={label}
        style={{ pointerEvents: 'auto', minHeight: 52, padding: '0 20px 0 16px', borderRadius: 26, boxShadow: theme.shadows.fab, fontSize: theme.typography.body }}
      >
        <LuPlus size={20} strokeWidth={2.4} aria-hidden="true" />
        Add
      </button>
    </div>
  )
}
