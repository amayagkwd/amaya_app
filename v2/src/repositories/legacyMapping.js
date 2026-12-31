/**
 * Translates between the database shape (src/data/api.js) and the shape the
 * original screens were written for.
 *
 * Pure functions only: no database calls and no browser storage.
 *
 * Mapping summary
 *   1st bank account   -> paymentMode 'bank'   (role 'bank')
 *   2nd bank account   -> paymentMode 'bank2'  (role 'bank2')
 *   cash account       -> paymentMode 'cash'   (role 'cash')
 *   card               -> paymentMode 'credit' (role 'card')
 *
 *   Legacy balance = income - expenses + balance updates (the original maths).
 *   For a card, the legacy balance is the negative of what is owed.
 *
 *   income                 -> type 'income'
 *   expense                -> type 'expense'   (card spending is an expense too)
 *   payment (card)         -> type 'income'    (paying off a card)
 *   transfer / adjustment  -> type 'balance-update' with balanceChange = the effect on the legacy balance
 *
 *   Each month, the balance carried from the previous month is added as a
 *   'virtual' balance row (isCarryForward). These rows are never saved to the
 *   database. They are recalculated every time, so they always match the transactions.
 */

const pad = (n) => String(n).padStart(2, '0')
export const round = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100

/** Category IDs the original screens use for balance rows */
export const BALANCE_CATEGORY_IDS = [
  'balance-update',
  'initial-balance',
  'month-balance',
  'bank2-balance',
  'bank2-balance-update',
  'cash-balance',
  'cash-balance-update',
  'credit-balance',
  'credit-balance-update'
]

export const VIRTUAL_PREFIX = 'virtual-'

/** Settings the original screens use that are not stored in the database (kept in memory) */
export const MEMORY_FLAGS = [
  'initialBalanceSkipped',
  'hasSeenForecast',
  'tutorialCompleted'
]

/** Legacy payment mode -> account role */
export const ACCOUNT_TYPE_BY_MODE = { bank: 'bank', bank2: 'bank2', cash: 'cash', credit: 'card' }
/** Account role -> legacy payment mode */
export const MODE_BY_ACCOUNT_TYPE = { bank: 'bank', bank2: 'bank2', cash: 'cash', card: 'credit' }

export function isVirtual(id) {
  return String(id).startsWith(VIRTUAL_PREFIX)
}

/**
 * Rows to use for a YEAR view.
 * A year's balance is opening + the year's movements. Only the opening balance
 * (the carry dated 1 January) is kept; the carries for later months are left out,
 * so money isn't counted once per month.
 */
export function yearViewRows(rows, year) {
  const yearStart = `${year}-01-01`
  return rows.filter((r) => !r.isCarryForward || r.date === yearStart)
}

/** The account of a type that the app uses (not hidden), first by name */
export function primaryAccount(accounts, type) {
  return accounts.find((a) => a.type === type && !a.isDeleted) || null
}

/** Active bank accounts in order: index 0 is 'bank', index 1 is 'bank2' */
function activeBanks(accounts) {
  return accounts.filter((a) => a.type === 'bank' && !a.isDeleted)
}

/** The account that plays a given role: 'bank', 'bank2', 'cash' or 'card' */
export function roleAccount(accounts, role) {
  if (role === 'bank') return activeBanks(accounts)[0] || null
  if (role === 'bank2') return activeBanks(accounts)[1] || null
  return primaryAccount(accounts, role === 'card' ? 'card' : role)
}

/**
 * Which legacy role an account plays, or null if the legacy screens don't show it.
 * Only the first two bank accounts, the first cash account and the first card are shown.
 */
export function roleOf(accounts, accountId) {
  const account = accounts.find((a) => a.id === accountId)
  if (!account || account.isDeleted) return null
  if (account.type === 'bank') {
    if (roleAccount(accounts, 'bank')?.id === account.id) return 'bank'
    if (roleAccount(accounts, 'bank2')?.id === account.id) return 'bank2'
    return null
  }
  return roleAccount(accounts, account.type)?.id === account.id ? account.type : null
}

function monthKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}`
}

function nextMonthKey(key) {
  const [y, m] = key.split('-').map(Number)
  const index = y * 12 + (m - 1) + 1
  return `${Math.floor(index / 12)}-${pad((index % 12) + 1)}`
}

/** Category ID used for a manual balance change, by role */
function adjustmentCategoryId(role) {
  if (role === 'bank') return 'balance-update'
  if (role === 'bank2') return 'bank2-balance-update'
  if (role === 'cash') return 'cash-balance-update'
  return 'credit-balance-update'
}

/** Legacy version of one database transaction */
export function toLegacyTransaction(t, role, categoryById) {
  const paymentMode = MODE_BY_ACCOUNT_TYPE[role]
  const category = t.categoryId ? categoryById.get(t.categoryId) : null
  const base = {
    id: t.id,
    paymentMode,
    categoryId: t.categoryId || null,
    category: category ? category.name : null,
    date: t.occurredOn,
    note: t.note || null,
    classification: category ? category.classification || null : null,
    timestamp: Date.parse(t.createdAt) || 0,
    amount: Math.abs(t.amount)
  }

  switch (t.kind) {
    case 'income':
      return { ...base, type: 'income' }
    case 'expense':
      return { ...base, type: 'expense' }
    case 'payment':
      return { ...base, type: 'income', categoryId: null, category: null, classification: null }
    default: {
      // transfer and adjustment: change the balance, but are not income or expense
      const balanceChange = role === 'card' ? -t.amount : t.amount
      return {
        ...base,
        type: 'balance-update',
        categoryId: adjustmentCategoryId(role),
        category: null,
        classification: null,
        isBalanceUpdate: true,
        balanceChange
      }
    }
  }
}

/** Virtual carry rows: each month's opening balance, recalculated from the transactions */
export function carryRows(accounts, transactions, now = new Date()) {
  const rows = []
  const lastKey = monthKey(now)

  for (const role of ['bank', 'bank2', 'cash', 'card']) {
    const account = roleAccount(accounts, role)
    if (!account) continue

    // Total of each month's amounts for this account
    const totals = new Map()
    let firstKey = null
    for (const t of transactions) {
      if (t.accountId !== account.id) continue
      const key = t.occurredOn.slice(0, 7)
      totals.set(key, (totals.get(key) || 0) + t.amount)
      if (!firstKey || key < firstKey) firstKey = key
    }
    if (!firstKey) continue

    // Walk forward month by month. Carry = everything before the month.
    let running = 0
    let key = firstKey
    while (key <= lastKey) {
      if (key !== firstKey) {
        const figure = round(running) // bank/cash: balance; card: amount owed
        if (figure !== 0) rows.push(carryRow(account, role, key, figure))
      }
      running += totals.get(key) || 0
      key = nextMonthKey(key)
    }
  }
  return rows
}

function carryRow(account, role, key, figure) {
  const [year, month] = key.split('-').map(Number)
  const monthName = new Date(year, month - 1, 1).toLocaleDateString('en-US', { month: 'long' })
  const balanceChange = role === 'card' ? -figure : figure // legacy card balance is negative when owed
  const categoryId = role === 'bank' ? 'month-balance' : adjustmentCategoryId(role)
  const date = `${key}-01`
  return {
    id: `${VIRTUAL_PREFIX}${account.id}-${key}`,
    // Marks the row as a carried-forward balance, so year totals can leave it out
    isCarryForward: true,
    paymentMode: MODE_BY_ACCOUNT_TYPE[role],
    type: 'balance-update',
    categoryId,
    category: `${monthName}'s Balance`,
    date,
    note: null,
    classification: null,
    timestamp: new Date(`${date}T00:00:00`).getTime(),
    amount: Math.abs(balanceChange),
    isBalanceUpdate: true,
    balanceChange
  }
}

/**
 * Database data -> the shape the original screens use.
 * @param {{accounts, categories, transactions, profile, settings}} data
 * @param {object} flags  Settings kept in memory only (see MEMORY_FLAGS)
 */
export function toLegacy(data, flags = {}, now = new Date()) {
  const { accounts = [], categories = [], transactions = [], profile = null, settings = null } = data
  const categoryById = new Map(categories.map((c) => [c.id, c]))

  const rows = []
  for (const t of transactions) {
    const role = roleOf(accounts, t.accountId)
    if (role) rows.push(toLegacyTransaction(t, role, categoryById))
  }
  rows.push(...carryRows(accounts, transactions, now))

  // Newest first, matching the original order (date, then time entered)
  rows.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.timestamp - a.timestamp))

  const memory = {}
  for (const key of MEMORY_FLAGS) memory[key] = Boolean(flags[key])

  return {
    profile: profile ? { name: profile.name, dob: profile.dateOfBirth, country: profile.country } : null,
    settings: {
      carryBalanceToNextMonth: true,
      lastCheckedMonth: monthKey(now),
      resetBalanceEachMonth: false,
      ...memory,
      balanceTimestampsFixed: true,
      monthBalanceDoubleCountFixed: true,
      paymentModeMigrationDone: true,
      budget: {
        enabled: settings?.budgetEnabled ?? false,
        mode: settings?.budgetMode || 'spend',
        amount: settings?.budgetAmount ?? 0
      },
      predictMonthEnd: settings?.predictMonthEnd ?? true,
      cardOrder: settings?.cardOrder ?? null,
      // The name each account was given (for example the bank's name), by legacy payment mode
      accountNames: {
        bank: roleAccount(accounts, 'bank')?.name || null,
        bank2: roleAccount(accounts, 'bank2')?.name || null,
        cash: roleAccount(accounts, 'cash')?.name || null,
        credit: roleAccount(accounts, 'card')?.name || null
      },
      // Statement (billing) day and payment due day of the credit card, 1 to 31
      creditCard: roleAccount(accounts, 'card')
        ? { billingDay: roleAccount(accounts, 'card').billingDay ?? null, dueDay: roleAccount(accounts, 'card').dueDay ?? null }
        : null,
      isBank2Enabled: Boolean(roleAccount(accounts, 'bank2')),
      isCashEnabled: Boolean(roleAccount(accounts, 'cash')),
      isCreditEnabled: Boolean(roleAccount(accounts, 'card'))
    },
    payments: {
      categories: categories.map((c) => ({
        id: c.id,
        name: c.name,
        type: c.type,
        classification: c.classification || null,
        isDefault: false,
        isDeleted: c.isDeleted
      })),
      transactions: rows,
      previousCategories: [],
      cashBalance: 0,
      creditCardBalance: 0
    }
  }
}

/**
 * Original screen transaction -> database transaction (camelCase, as api.js expects).
 * Returns null for rows that don't change anything. Throws if the account is missing.
 */
export function toDbTransaction(l, ctx) {
  const role = ACCOUNT_TYPE_BY_MODE[l.paymentMode || 'bank'] || 'bank'
  const account = roleAccount(ctx.accounts, role)
  if (!account) throw new Error(`No ${role} account to save this to`)

  const isAdjustment = l.type === 'balance-update' || l.isBalanceUpdate || BALANCE_CATEGORY_IDS.includes(l.categoryId)
  const base = { id: l.id, userId: ctx.userId, userName: ctx.userName, accountId: account.id, occurredOn: l.date, note: l.note || null }

  let kind
  let amount
  let categoryId = null

  if (isAdjustment) {
    const change = l.balanceChange ?? (l.type === 'expense' ? -Math.abs(l.amount) : Math.abs(l.amount))
    kind = 'adjustment'
    amount = role === 'card' ? -change : change
  } else if (l.type === 'income') {
    if (role === 'card') {
      kind = 'payment'
      amount = -Math.abs(l.amount)
    } else {
      kind = 'income'
      amount = Math.abs(l.amount)
    }
    categoryId = validCategory(l.categoryId, ctx)
  } else if (l.type === 'expense') {
    kind = 'expense'
    amount = role === 'card' ? Math.abs(l.amount) : -Math.abs(l.amount)
    categoryId = validCategory(l.categoryId, ctx)
  } else {
    return null
  }

  amount = round(amount)
  if (amount === 0) return null
  return { ...base, categoryId, kind, amount }
}

function validCategory(categoryId, ctx) {
  if (!categoryId) return null
  return ctx.categories.some((c) => c.id === categoryId) ? categoryId : null
}

/** Original category -> database category */
export function toDbCategory(c, ctx) {
  return {
    id: c.id,
    userId: ctx.userId,
    userName: ctx.userName,
    name: c.name,
    type: c.type,
    classification: c.classification || null,
    isDeleted: Boolean(c.isDeleted)
  }
}

/** Which database settings changed between two original settings objects */
export function settingsPatch(previous, next) {
  const patch = {}
  if (!next) return patch
  const pb = previous?.budget
  const nb = next.budget
  if (nb && (!pb || pb.enabled !== nb.enabled || pb.mode !== nb.mode || pb.amount !== nb.amount)) {
    patch.budgetEnabled = Boolean(nb.enabled)
    patch.budgetMode = nb.mode || 'spend'
    patch.budgetAmount = Number(nb.amount) || 0
  }
  if (JSON.stringify(previous?.cardOrder ?? null) !== JSON.stringify(next.cardOrder ?? null)) {
    patch.cardOrder = next.cardOrder ?? null
  }
  if (previous && previous.predictMonthEnd !== next.predictMonthEnd) {
    patch.predictMonthEnd = Boolean(next.predictMonthEnd)
  }
  return patch
}
