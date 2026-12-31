import { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { LuArrowLeft, LuCheck, LuCloudOff } from 'react-icons/lu'
import theme from '../../theme'
import { useSaveStatus } from '../../store/saveStatus'

// What the quiet status line on the right says about saving
function SaveStatus() {
  const { status, message } = useSaveStatus()
  if (status === 'idle') return null
  const content = {
    saving: { text: 'Saving…', colour: 'var(--muted)', icon: <span className="spinner" style={{ width: 12, height: 12, borderWidth: 2 }} aria-hidden="true" /> },
    saved: { text: 'Saved', colour: 'var(--income)', icon: <LuCheck size={14} aria-hidden="true" /> },
    failed: { text: 'Not saved', colour: 'var(--expense)', icon: <LuCloudOff size={14} aria-hidden="true" /> }
  }[status]
  return (
    <span
      role={status === 'failed' ? 'alert' : 'status'}
      title={status === 'failed' ? message : undefined}
      style={{ position: 'absolute', right: theme.spacing.lg, display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: theme.typography.caption, fontWeight: 500, color: content.colour }}
    >
      {content.icon}
      {content.text}
    </span>
  )
}

// Each screen already shows its name as a large title, so the bar only takes it over once that title scrolls away
const PAGE_TITLES = {
  '/payments': 'Payments',
  '/insights': 'Insights',
  '/settleup': 'Settle up',
  '/settings': 'Settings',
  '/profile': 'Profile',
  '/setup': 'Categories',
  '/budget-setup': 'Monthly budget',
  '/reminders': 'Reminders'
}

export default function TopBar() {
  const navigate = useNavigate()
  const location = useLocation()
  const isHome = location.pathname === '/'
  const showBackButton = !isHome
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [location.pathname])

  const handleBackClick = () => {
    // Settings sub-pages should go back to settings
    if (['/profile', '/setup', '/budget-setup', '/reminders'].includes(location.pathname)) {
      navigate('/settings')
    } else {
      // All other pages go to dashboard
      navigate('/')
    }
  }

  const title = isHome ? 'Tracker' : PAGE_TITLES[location.pathname] || 'Tracker'
  const titleVisible = isHome || scrolled

  return (
    <header
      style={{
        height: theme.layout.topBarHeight,
        background: scrolled ? 'color-mix(in srgb, var(--paper) 86%, transparent)' : 'var(--paper)',
        backdropFilter: scrolled ? 'saturate(1.4) blur(14px)' : 'none',
        WebkitBackdropFilter: scrolled ? 'saturate(1.4) blur(14px)' : 'none',
        borderBottom: `1px solid ${scrolled ? 'var(--rule)' : 'transparent'}`,
        transition: 'border-color 160ms ease, background-color 160ms ease',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: theme.zIndex.topBar,
        maxWidth: theme.layout.maxWidth,
        margin: '0 auto'
      }}
    >
      {showBackButton ? (
        <button type="button" className="icon-btn" onClick={handleBackClick} aria-label="Back" style={{ position: 'absolute', left: theme.spacing.sm }}>
          <LuArrowLeft size={22} aria-hidden="true" />
        </button>
      ) : null}
      <h1
        aria-hidden={titleVisible ? undefined : 'true'}
        style={{
          fontFamily: theme.typography.fontFamilyHeading,
          fontSize: 16,
          fontWeight: 600,
          color: theme.colors.textPrimary,
          margin: 0,
          opacity: titleVisible ? 1 : 0,
          transform: titleVisible ? 'none' : 'translateY(4px)',
          transition: 'opacity 180ms ease, transform 180ms ease'
        }}
      >
        {title}
      </h1>
      <SaveStatus />
    </header>
  )
}
