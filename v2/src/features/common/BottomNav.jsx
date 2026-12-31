import { useNavigate, useLocation } from 'react-router-dom'
import { LuHouse, LuWallet, LuChartPie, LuUsers, LuSettings } from 'react-icons/lu'
import theme from '../../theme'

const navItems = [
  { id: 'home', label: 'Home', path: '/', Icon: LuHouse },
  { id: 'payments', label: 'Payments', path: '/payments', Icon: LuWallet },
  { id: 'insights', label: 'Insights', path: '/insights', Icon: LuChartPie },
  { id: 'settleup', label: 'Settle up', path: '/settleup', Icon: LuUsers },
  { id: 'settings', label: 'Settings', path: '/settings', Icon: LuSettings }
]

export default function BottomNav() {
  const navigate = useNavigate()
  const location = useLocation()

  const isActive = (path) => location.pathname === path

  const handleNavClick = (path) => {
    if (location.pathname === path) {
      return // Already on this page
    }

    navigate(path)
  }

  return (
    <nav
      aria-label="Main"
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        height: theme.layout.bottomNavHeight,
        background: theme.colors.bgSecondary,
        borderTop: `1px solid ${theme.colors.borderSubtle}`,
        display: 'flex',
        justifyContent: 'space-around',
        alignItems: 'stretch',
        maxWidth: theme.layout.maxWidth,
        margin: '0 auto',
        padding: `0 ${theme.spacing.xs}`,
        zIndex: theme.zIndex.bottomNav
      }}
    >
      {navItems.map(({ id, label, path, Icon }) => {
        const active = isActive(path)
        return (
          <button
            key={id}
            type="button"
            onClick={() => handleNavClick(path)}
            aria-current={active ? 'page' : undefined}
            style={{
              flex: 1,
              background: 'none',
              border: 'none',
              padding: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              color: active ? theme.colors.accentPurple : theme.colors.textSecondary,
              transition: theme.transitions.fast,
              position: 'relative'
            }}
          >
            {/* A short rule marks the current page */}
            <span
              aria-hidden="true"
              style={{ position: 'absolute', top: -1, left: '50%', transform: 'translateX(-50%)', width: active ? 28 : 0, height: 2, background: theme.colors.accentPurple, transition: 'width 0s' }}
            />
            <Icon size={22} strokeWidth={active ? 2.2 : 1.75} aria-hidden="true" />
            <span style={{ fontSize: theme.typography.tiny, fontWeight: active ? 600 : 500, whiteSpace: 'nowrap' }}>{label}</span>
          </button>
        )
      })}
    </nav>
  )
}
