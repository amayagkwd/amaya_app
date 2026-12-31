// Global theme: the Cobalt system (light). Values point at the CSS tokens in index.css,
// so a colour or font is defined in one place. See design.md for the rules.
//
// The old key names are kept so every screen still resolves them. Read the comments:
// some names no longer match their colour (accentPurple is now the one cobalt accent).

const chartColors = [
  'var(--cat-1)', 'var(--cat-2)', 'var(--cat-3)', 'var(--cat-4)',
  'var(--cat-5)', 'var(--cat-6)', 'var(--cat-7)', 'var(--cat-8)'
]

export const theme = {
  colors: {
    // Surfaces
    bgPrimary: 'var(--paper)',        // page
    bgSecondary: 'var(--surface)',    // bars: top bar, bottom nav
    bgCard: 'var(--surface)',         // cards
    bgCardHover: 'var(--surface-2)',
    bgCardDark: 'var(--surface-2)',   // sunken areas, inputs inside cards
    bgModal: 'var(--surface)',        // sheets and dialogs
    bgMapOverlay: 'var(--scrim)',     // backdrop behind a sheet

    // Text
    textPrimary: 'var(--ink)',
    textSecondary: 'var(--muted)',
    textMuted: 'var(--faint)',
    textDisabled: 'var(--faint)',
    textOnDark: 'var(--accent-ink)',

    // Accent names kept from the old theme
    accentCyan: 'var(--income)',      // money in, good news
    accentPink: 'var(--expense)',     // money out, errors
    accentPurple: 'var(--accent)',    // THE accent: primary action, selection
    accentBlue: 'var(--info)',
    accentOrange: 'var(--warn)',

    // Lines
    borderSubtle: 'var(--rule)',
    borderMedium: 'var(--rule-strong)',
    borderDashed: 'var(--rule-strong)',
    borderDashedHover: 'var(--accent)',

    // Status
    success: 'var(--income)',
    error: 'var(--expense)',
    expense: 'var(--expense)',
    income: 'var(--income)',
    warn: 'var(--warn)',

    // Soft backgrounds for chips and banners
    accentSoft: 'var(--accent-soft)',
    incomeSoft: 'var(--income-soft)',
    expenseSoft: 'var(--expense-soft)',
    warnSoft: 'var(--warn-soft)',
    infoSoft: 'var(--info-soft)',
    surface3: 'var(--surface-3)'
  },

  // Colours that mean a series in charts, in order
  chartColors,

  // Account cards: bank, cash and credit card drawn as the objects they are
  accountCards: {
    bank: { from: 'var(--card-bank-a)', to: 'var(--card-bank-b)', ink: 'var(--card-ink)', dim: 'var(--card-ink-dim)' },
    bank2: { from: 'var(--card-bank2-a)', to: 'var(--card-bank2-b)', ink: 'var(--card-ink)', dim: 'var(--card-ink-dim)' },
    cash: { from: 'var(--card-cash-a)', to: 'var(--card-cash-b)', ink: 'var(--card-cash-ink)', dim: 'var(--card-cash-dim)' },
    credit: { from: 'var(--card-credit-a)', to: 'var(--card-credit-b)', ink: 'var(--card-ink)', dim: 'var(--card-ink-dim)' }
  },

  typography: {
    fontFamily: 'var(--font-body)',
    fontFamilyHeading: 'var(--font-display)',

    // Sizes: a short scale, nothing below 11px
    h1: '34px',
    h2: '28px',
    h3: '22px',
    h4: '19px',
    h5: '16px',
    h6: '15px',
    body: '15px',
    bodySmall: '14px',
    caption: '13px',
    small: '12px',
    tiny: '11px',
    micro: '11px',
    large: '52px',
    xlarge: '40px',

    // Weights: 400 body, 500 labels, 600 buttons, 700 display
    light: 400,
    regular: 400,
    medium: 500,
    semiBold: 600,
    bold: 600,
    extraBold: 700
  },

  // 4px grid
  spacing: {
    xs: '4px',
    sm: '8px',
    md: '12px',
    lg: '16px',
    xl: '20px',
    xxl: '24px',
    xxxl: '32px',
    huge: '48px'
  },

  borderRadius: {
    sm: '10px',     // controls
    md: '12px',
    lg: '14px',     // cards
    xl: '14px',
    xxl: '18px',
    xxxl: '20px',   // sheets
    round: '50%'
  },

  shadows: {
    card: 'var(--shadow-1)',
    cardHover: 'var(--shadow-2)',
    strong: 'var(--shadow-3)',
    fab: 'var(--shadow-3)',
    fabHover: 'var(--shadow-3)',
    glow: { cyan: 'none', pink: 'none', purple: 'none' }
  },

  // Named properties only, never "all"
  transitions: {
    fast: 'color var(--dur-micro) var(--ease-out), background-color var(--dur-micro) var(--ease-out), border-color var(--dur-micro) var(--ease-out), opacity var(--dur-micro) var(--ease-out), transform var(--dur-micro) var(--ease-out)',
    normal: 'color var(--dur-short) var(--ease-out), background-color var(--dur-short) var(--ease-out), border-color var(--dur-short) var(--ease-out), opacity var(--dur-short) var(--ease-out), transform var(--dur-short) var(--ease-out)',
    smooth: 'color var(--dur-short) var(--ease-out), background-color var(--dur-short) var(--ease-out), border-color var(--dur-short) var(--ease-out), opacity var(--dur-short) var(--ease-out), transform var(--dur-short) var(--ease-out)'
  },

  zIndex: {
    modal: 101,
    overlay: 100,
    fab: 50,
    bottomNav: 100,
    topBar: 100
  },

  layout: {
    maxWidth: '480px',
    topBarHeight: '56px',
    bottomNavHeight: '72px'
  },

  backdropFilter: 'none',

  // Old dashboard names. "white" is the primary text colour (ink), kept for the old name.
  dashboardColors: {
    page: 'var(--paper)',
    card: 'var(--surface)',
    white: 'var(--ink)',
    muted: 'var(--muted)',
    mutedDark: 'var(--faint)',
    cyan: 'var(--income)',
    cyanSoft: 'var(--income-soft)',
    violet: 'var(--accent)',
    violetSoft: 'var(--accent-soft)',
    pink: 'var(--expense)',
    pinkSoft: 'var(--expense-soft)',
    border: 'var(--rule)'
  },

  dashboardShadows: {
    card: 'var(--shadow-1)',
    cyan: 'none'
  }
}

// A token at a given strength, for soft fills: theme.alpha('var(--accent)', 12)
theme.alpha = (token, percent) => `color-mix(in srgb, ${token} ${percent}%, transparent)`

export const gradients = {
  purple: 'var(--accent)',
  card: 'var(--surface)'
}

// Shared style objects. For buttons, fields and chips, prefer the CSS classes in index.css
// (.btn, .btn--primary, .chip, .card) because they carry the focus and hover states.
export const componentStyles = {
  card: {
    padding: theme.spacing.xxl,
    background: theme.colors.bgCard,
    borderRadius: theme.borderRadius.lg,
    border: `1px solid ${theme.colors.borderSubtle}`,
    boxShadow: theme.shadows.card
  },

  cardHover: {
    background: theme.colors.bgCardHover,
    boxShadow: theme.shadows.cardHover
  },

  button: {
    outline: 'none',
    border: 'none',
    cursor: 'pointer',
    transition: theme.transitions.normal,
    fontFamily: theme.typography.fontFamily
  },

  buttonPrimary: {
    minHeight: '44px',
    padding: '0 24px',
    background: theme.colors.accentPurple,
    color: theme.colors.textOnDark,
    border: '1px solid transparent',
    borderRadius: theme.borderRadius.sm,
    fontSize: theme.typography.h6,
    fontWeight: theme.typography.semiBold
  },

  input: {
    width: '100%',
    minHeight: '44px',
    padding: '0 14px',
    border: `1px solid ${theme.colors.borderMedium}`,
    borderRadius: theme.borderRadius.sm,
    fontSize: theme.typography.body,
    background: theme.colors.bgCard,
    color: theme.colors.textPrimary,
    fontFamily: theme.typography.fontFamily,
    outline: 'none'
  },

  pageContainer: {
    padding: `${theme.spacing.lg} ${theme.spacing.lg} ${theme.spacing.xxl}`
  },

  pageHeader: {
    fontSize: theme.typography.h2,
    margin: `0 0 ${theme.spacing.md} 0`,
    color: theme.colors.textPrimary,
    fontFamily: theme.typography.fontFamilyHeading,
    fontWeight: theme.typography.semiBold,
    lineHeight: '44px',
    letterSpacing: '-0.02em'
  },

  pageHeaderSimple: {
    fontSize: theme.typography.h2,
    margin: 0,
    color: theme.colors.textPrimary,
    fontFamily: theme.typography.fontFamilyHeading,
    fontWeight: theme.typography.semiBold,
    lineHeight: '44px',
    letterSpacing: '-0.02em'
  },

  // Settings and profile list container
  settingsCard: {
    background: theme.colors.bgCard,
    borderRadius: theme.borderRadius.lg,
    marginBottom: theme.spacing.md,
    border: `1px solid ${theme.colors.borderSubtle}`,
    boxShadow: theme.shadows.card,
    overflow: 'hidden'
  },

  settingsButton: {
    width: '100%',
    minHeight: '64px',
    padding: `${theme.spacing.md} ${theme.spacing.lg}`,
    background: 'transparent',
    color: theme.colors.textPrimary,
    border: 'none',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    textAlign: 'left',
    transition: theme.transitions.normal
  },

  settingsButtonHover: {
    background: 'var(--surface-2)'
  },

  settingsTitle: {
    fontSize: theme.typography.h5,
    margin: `0 0 ${theme.spacing.xs} 0`,
    color: theme.colors.textPrimary,
    fontWeight: theme.typography.semiBold
  },

  settingsDescription: {
    fontSize: theme.typography.bodySmall,
    color: theme.colors.textSecondary,
    margin: 0,
    lineHeight: 1.4
  },

  // Dashboard
  greeting: {
    fontSize: theme.typography.h2,
    margin: '0',
    fontFamily: theme.typography.fontFamilyHeading,
    fontWeight: theme.typography.bold,
    letterSpacing: '-0.02em',
    lineHeight: 1.15,
    color: theme.colors.textPrimary
  },

  greetingDate: {
    color: theme.colors.textSecondary,
    margin: `0 0 ${theme.spacing.xxl} 0`,
    fontSize: theme.typography.bodySmall,
    fontWeight: theme.typography.medium
  },

  dashboardCard: {
    borderRadius: theme.borderRadius.lg,
    border: `1px solid ${theme.dashboardColors.border}`,
    boxShadow: theme.dashboardShadows.card,
    boxSizing: 'border-box',
    background: theme.dashboardColors.card
  },

  dashboardIconBox: (accent, background) => ({
    display: 'grid',
    placeItems: 'center',
    flexShrink: 0,
    color: accent,
    background
  }),

  forecastCard: {
    minHeight: 110,
    position: 'relative',
    overflow: 'hidden',
    padding: '16px',
    borderRadius: theme.borderRadius.lg,
    border: `1px solid ${theme.dashboardColors.border}`,
    background: theme.dashboardColors.card
  },

  // The old fixed glow behind pages is gone. Kept as an empty style so existing screens still render.
  backgroundShine: {
    display: 'none'
  }
}

export default theme
