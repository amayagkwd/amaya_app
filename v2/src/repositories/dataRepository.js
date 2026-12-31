/**
 * Data repository for the original screens.
 *
 * The screens work on one data object (profile, settings, payments). This module
 * reads that object from Supabase and, whenever the screens change it, works out
 * what changed and saves only those rows.
 *
 * Nothing is stored in the browser. Settings the database doesn't hold (for example,
 * "has seen the forecast") are kept in memory only.
 *
 * The translation between the two shapes lives in ./legacyMapping.js.
 */

import { supabase } from '../config/supabase'
import * as api from '../data/api'
import {
  toLegacy,
  toDbTransaction,
  toDbCategory,
  settingsPatch,
  primaryAccount,
  roleAccount,
  isVirtual,
  MEMORY_FLAGS
} from './legacyMapping'

const BANK_NAME = 'Bank'
const BANK2_NAME = 'Bank Two'
const CASH_NAME = 'Cash'
const CARD_NAME = 'Credit Card'

// In-memory only: never written to the browser
const memoryFlags = Object.fromEntries(MEMORY_FLAGS.map((key) => [key, false]))

let raw = null        // last data read from Supabase
let snapshot = null   // the data last given to the screens (what we diff against)

async function currentUser() {
  const { data } = await supabase.auth.getSession()
  return data.session?.user ?? null
}

/**
 * Accounts in the order they were first used (earliest transaction first), then by name.
 * Keeps bank one and bank two in the same roles after either is renamed.
 */
function inUseOrder(accounts, transactions) {
  const first = new Map()
  for (const t of transactions) {
    const at = Date.parse(t.createdAt) || 0
    if (!first.has(t.accountId) || at < first.get(t.accountId)) first.set(t.accountId, at)
  }
  return accounts
    .map((a, i) => ({ a, i }))
    .sort((x, y) => (first.get(x.a.id) ?? Infinity) - (first.get(y.a.id) ?? Infinity) || x.i - y.i)
    .map((x) => x.a)
}

/** Read everything from Supabase and make sure a bank account exists */
async function readFromSupabase(user) {
  let data = await api.fetchAll(user.id)
  const profile = data.profile

  // A new user needs a bank account to save bank transactions to
  if (profile && !primaryAccount(data.accounts, 'bank')) {
    await api.createAccount({ userId: user.id, userName: profile.name, name: BANK_NAME, type: 'bank' })
    data = await api.fetchAll(user.id)
  }

  data = { ...data, accounts: inUseOrder(data.accounts || [], data.transactions || []) }
  raw = { ...data, userId: user.id, userName: profile?.name || '' }
  return raw
}

function contextFor(data) {
  return { accounts: data.accounts, categories: data.categories, userId: data.userId, userName: data.userName }
}

/** Read the current data and return it in the shape the screens use */
export async function loadData() {
  const user = await currentUser()
  if (!user) return toLegacy({ accounts: [], categories: [], transactions: [] }, memoryFlags)

  await readFromSupabase(user)
  snapshot = toLegacy(raw, memoryFlags)
  return snapshot
}

export async function refreshCache() {
  return loadData()
}

async function current() {
  return snapshot ?? loadData()
}

function withPayments(state, payments) {
  return { ...state, payments: { ...state.payments, ...payments } }
}

function copyMemoryFlags(settings) {
  if (!settings) return
  for (const key of MEMORY_FLAGS) {
    if (key in settings) memoryFlags[key] = Boolean(settings[key])
  }
}

const sameJson = (a, b) => JSON.stringify(a) === JSON.stringify(b)

/**
 * Save a new version of the data. Works out what changed since the last
 * version and writes only those rows.
 */
export async function saveData(next) {
  const previous = snapshot
  snapshot = next
  try {
    await writeChanges(previous, next)
  } catch (error) {
    // The save failed, so the change isn't in the database. Forget it, so the next save tries again.
    if (snapshot === next) snapshot = previous
    throw error
  }
}

async function writeChanges(previous, next) {
  copyMemoryFlags(next.settings)

  const user = await currentUser()
  if (!user) return
  if (!raw) await readFromSupabase(user)
  const profile = next.profile

  // 1. Profile
  if (profile && previous?.profile && !sameJson(previous.profile, profile)) {
    await api.updateProfile(user.id, {
      name: profile.name,
      dateOfBirth: profile.dob,
      country: profile.country
    })
  }

  // 2. Settings stored in the database
  const patch = settingsPatch(previous?.settings, next.settings)
  if (Object.keys(patch).length > 0) {
    await api.updateSettings(user.id, profile?.name || raw?.userName || '', patch)
  }

  // 3. Cash and credit card on/off switches create or hide the account
  let accountsChanged = false
  for (const [flag, role, name] of [
    ['isBank2Enabled', 'bank2', BANK2_NAME],
    ['isCashEnabled', 'cash', CASH_NAME],
    ['isCreditEnabled', 'card', CARD_NAME]
  ]) {
    if (!previous?.settings || previous.settings[flag] === next.settings?.[flag]) continue
    const type = role === 'bank2' ? 'bank' : role
    const account = roleAccount(raw.accounts, role)
    if (next.settings[flag]) {
      const mode = role === 'card' ? 'credit' : role
      const given = next.settings.accountNames?.[mode]?.trim()
      const days = role === 'card' ? next.settings.creditCard || {} : {}
      if (!account) {
        await api.createAccount({
          userId: user.id,
          userName: raw.userName,
          name: given || name,
          type,
          billingDay: days.billingDay ?? null,
          dueDay: days.dueDay ?? null
        })
      }
    } else if (account) {
      await api.setAccountDeleted(account.id, true)
    }
    accountsChanged = true
  }
  // 3b. Account names (for example the bank's name) and the card's billing and due days
  for (const [mode, role] of [['bank', 'bank'], ['bank2', 'bank2'], ['cash', 'cash'], ['credit', 'card']]) {
    const account = roleAccount(raw.accounts, role)
    if (!account) continue
    const given = next.settings?.accountNames?.[mode]?.trim()
    const days = role === 'card' ? next.settings?.creditCard || {} : {}
    const nameChanged = Boolean(given) && given !== account.name
    const daysChanged = role === 'card' && ((days.billingDay ?? null) !== (account.billingDay ?? null) || (days.dueDay ?? null) !== (account.dueDay ?? null))
    if (!nameChanged && !daysChanged) continue
    await api.updateAccount(account.id, {
      name: given || account.name,
      billingDay: role === 'card' ? days.billingDay ?? null : null,
      dueDay: role === 'card' ? days.dueDay ?? null : null
    })
    accountsChanged = true
  }

  if (accountsChanged) await readFromSupabase(user)

  const ctx = contextFor(raw)

  // 4. Categories: new or changed ones are saved; removed ones are hidden (kept on old transactions)
  const previousCategories = new Map((previous?.payments.categories || []).map((c) => [c.id, c]))
  const nextCategories = new Map(next.payments.categories.map((c) => [c.id, c]))

  const categoryRows = []
  for (const [id, c] of nextCategories) {
    if (!previousCategories.has(id) || !sameJson(previousCategories.get(id), c)) {
      categoryRows.push(toDbCategory(c, ctx))
    }
  }
  await api.upsertCategories(categoryRows)
  for (const id of previousCategories.keys()) {
    if (!nextCategories.has(id)) await api.setCategoryDeleted(id, true)
  }

  // 5. Transactions: new or changed rows are saved; removed rows are deleted.
  // Virtual balance rows are calculated, never saved.
  const previousTx = new Map((previous?.payments.transactions || []).filter((t) => !isVirtual(t.id)).map((t) => [t.id, t]))
  const nextTx = new Map(next.payments.transactions.filter((t) => !isVirtual(t.id)).map((t) => [t.id, t]))

  const rowsToSave = []
  const idsToDelete = []
  for (const [id, t] of nextTx) {
    if (previousTx.has(id) && sameJson(previousTx.get(id), t)) continue
    const row = toDbTransaction(t, ctx)
    if (row) rowsToSave.push(row)
    else if (previousTx.has(id)) idsToDelete.push(id)
  }
  for (const id of previousTx.keys()) {
    if (!nextTx.has(id)) idsToDelete.push(id)
  }

  await api.upsertTransactions(rowsToSave)
  await api.deleteTransactions(idsToDelete)
}

export async function addTransaction(transaction) {
  const state = await current()
  return saveData(withPayments(state, { transactions: [...state.payments.transactions, transaction] }))
}

export async function updateTransaction(id, updates) {
  const state = await current()
  return saveData(
    withPayments(state, {
      transactions: state.payments.transactions.map((t) => (t.id === id ? { ...t, ...updates, id } : t))
    })
  )
}

export async function deleteTransaction(id) {
  const state = await current()
  return saveData(withPayments(state, { transactions: state.payments.transactions.filter((t) => t.id !== id) }))
}

export async function addCategory(category) {
  const state = await current()
  return saveData(withPayments(state, { categories: [...state.payments.categories, category] }))
}

export async function updateCategory(id, updates) {
  const state = await current()
  return saveData(
    withPayments(state, {
      categories: state.payments.categories.map((c) => (c.id === id ? { ...c, ...updates, id } : c))
    })
  )
}

/**
 * Delete a category.
 * keepTransactions true: hide it, and its transactions keep showing it as deleted.
 * keepTransactions false: remove the category and all its transactions for good.
 */
export async function deleteCategory(id, keepTransactions = true) {
  if (keepTransactions) {
    const state = await current()
    return saveData(
      withPayments(state, {
        categories: state.payments.categories.map((c) => (c.id === id ? { ...c, isDeleted: true } : c))
      })
    )
  }
  await api.deleteCategoryPermanently(id)
  return loadData()
}

export async function updateSettings(settings) {
  const state = await current()
  return saveData({ ...state, settings })
}

export async function updateProfile(profile) {
  const state = await current()
  return saveData({ ...state, profile: { ...state.profile, ...profile } })
}

/** Category names now come from the categories table, so nothing needs updating */
export async function updateTransactionsCategoryName() {
  return 0
}

export async function getCurrentUser() {
  return currentUser()
}

// Migration from the old local storage is no longer needed
export async function hasMigrated() {
  return true
}

export function hasLocalStorageData() {
  return false
}

export async function migrateLocalStorageToSupabase() {
  return { success: false, message: 'Nothing to migrate' }
}
