import { LuBell } from 'react-icons/lu'
import { componentStyles } from '../../theme'
import AddTransactionButton from '../common/AddTransactionButton'
import { EmptyState } from '../common/ui'

export default function Reminders({ onOpenBottomSheet }) {
  return (
    <>
      <div style={componentStyles.pageContainer}>
        <h2 style={componentStyles.pageHeader}>Reminders</h2>

        <div className="card" style={{ borderStyle: 'dashed', borderColor: 'var(--rule-strong)', boxShadow: 'none', background: 'transparent' }}>
          <EmptyState
            icon={LuBell}
            title="No reminders set yet"
            body="Use the Add button to set one up."
            actionLabel="Add a reminder"
            onAction={onOpenBottomSheet}
          />
        </div>
      </div>

      <AddTransactionButton onClick={onOpenBottomSheet} mode="reminder" />
    </>
  )
}
