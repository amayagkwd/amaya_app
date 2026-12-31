import { LuUsers } from 'react-icons/lu'
import AddTransactionButton from '../common/AddTransactionButton'
import { componentStyles } from '../../theme'
import { EmptyState } from '../common/ui'

export default function SettleUp({ onOpenBottomSheet }) {
  return (
    <>
      <div style={componentStyles.pageContainer}>
        <h2 style={componentStyles.pageHeader}>Settle up</h2>

        <div className="card" style={{ borderStyle: 'dashed', borderColor: 'var(--rule-strong)', boxShadow: 'none', background: 'transparent' }}>
          <EmptyState
            icon={LuUsers}
            title="No shared expenses to show"
            body="Shared expense tracking is not available on this screen yet."
            actionLabel="Add an expense"
            onAction={onOpenBottomSheet}
          />
        </div>
      </div>

      <AddTransactionButton onClick={onOpenBottomSheet} mode="settleup" />
    </>
  )
}
