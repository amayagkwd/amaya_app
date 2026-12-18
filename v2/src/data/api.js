/**
 * Data access: every Supabase read and write for the app goes through here.
 *
 * - Reads return camelCase objects the rest of the app uses.
 * - Writes take camelCase input and send snake_case columns.
 * - Nothing is stored in the browser. Everything comes from Supabase.
 */

import { supabase } from '../config/supabase'

const PAGE_SIZE = 1000

// ----------------------------------------------------------------------------
// Mappers: database row -> app object
// ----------------------------------------------------------------------------

function toProfile(row) {
  return {
    id: row.id,
    name: row.name,
    dateOfBirth: row.date_of_birth,
    country: row.country
  }
}

function toSettings(row) {
  return {
    userId: row.user_id,
    userName: row.user_name,
    budgetEnabled: row.budget_enabled,
    budgetMode: row.budget_mode,
    budgetAmount: Number(row.budget_amount) || 0,
    predictMonthEnd: row.predict_month_end,
    cardOrder: row.card_order ?? null
  }
}

function toAccount(row) {
  return {
    id: row.id,
    userId: row.user_id,
    userName: row.user_name,
    name: row.name,
    type: row.type,
    billingDay: row.billing_day,
    dueDay: row.due_day,
    balance: row.balance === null ? null : Number(row.balance),
    outstanding: row.outstanding === null ? null : Number(row.outstanding),
    isDeleted: row.is_deleted
  }
}

function toCategory(row) {
  return {
    id: row.id,
    userId: row.user_id,
    userName: row.user_name,
    name: row.name,
    type: row.type,
    classification: row.classification,
    isDeleted: row.is_deleted
  }
}

function toTransaction(row) {
  return {
    id: row.id,
    userId: row.user_id,
    userName: row.user_name,
    accountId: row.account_id,
    categoryId: row.category_id,
    kind: row.kind,
    amount: Number(row.amount),
    occurredOn: row.occurred_on,
    note: row.note,
    createdAt: row.created_at
  }
}

// ----------------------------------------------------------------------------
// Reads
// ----------------------------------------------------------------------------

/** Read every row of a query, one page at a time, so large histories aren't cut off */
async function fetchAllPages(buildQuery) {
  const rows = []
  let from = 0
  // Loop until a page comes back short
  for (;;) {
    const { data, error } = await buildQuery().range(from, from + PAGE_SIZE - 1)
    if (error) throw error
    rows.push(...data)
    if (data.length < PAGE_SIZE) break
    from += PAGE_SIZE
  }
  return rows
}

/**
 * Load everything the app needs for a signed-in user.
 * @returns {Promise<{profile, settings, accounts, categories, transactions}>}
 *   profile and settings are null until onboarding has created them.
 */
export async function fetchAll(userId) {
  const [profileRes, settingsRes, accountRows, categoryRows, transactionRows] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('user_settings').select('*').eq('user_id', userId).maybeSingle(),
    fetchAllPages(() =>
      supabase.from('accounts').select('*').eq('user_id', userId).order('name')
    ),
    fetchAllPages(() =>
      supabase.from('categories').select('*').eq('user_id', userId).order('name')
    ),
    fetchAllPages(() =>
      supabase
        .from('transactions')
        .select('*')
        .eq('user_id', userId)
        .order('occurred_on', { ascending: false })
        .order('created_at', { ascending: false })
        .order('id')
    )
  ])

  if (profileRes.error) throw profileRes.error
  if (settingsRes.error) throw settingsRes.error

  return {
    profile: profileRes.data ? toProfile(profileRes.data) : null,
    settings: settingsRes.data ? toSettings(settingsRes.data) : null,
    accounts: accountRows.map(toAccount),
    categories: categoryRows.map(toCategory),
    transactions: transactionRows.map(toTransaction)
  }
}

// ----------------------------------------------------------------------------
// Profile and settings
// ----------------------------------------------------------------------------

/**
 * Update the profile. The name is also copied into every table, so it is
 * updated everywhere to keep them in step.
 */
export async function updateProfile(userId, { name, dateOfBirth, country }) {
  const { error } = await supabase
    .from('profiles')
    .update({ name, date_of_birth: dateOfBirth, country })
    .eq('id', userId)
  if (error) throw error

  if (name !== undefined) {
    await Promise.all(
      ['accounts', 'categories', 'transactions', 'user_settings'].map(async (table) => {
        // Every one of these tables has a user_id column
        const { error: nameError } = await supabase
          .from(table)
          .update({ user_name: name })
          .eq('user_id', userId)
        if (nameError) throw nameError
      })
    )
  }
}

/** Save settings for a user. Fields left out are not changed. */
export async function updateSettings(userId, userName, patch) {
  const row = { user_id: userId, user_name: userName }
  if (patch.budgetEnabled !== undefined) row.budget_enabled = patch.budgetEnabled
  if (patch.budgetMode !== undefined) row.budget_mode = patch.budgetMode
  if (patch.budgetAmount !== undefined) row.budget_amount = patch.budgetAmount
  if (patch.predictMonthEnd !== undefined) row.predict_month_end = patch.predictMonthEnd
  if (patch.cardOrder !== undefined) row.card_order = patch.cardOrder

  const { error } = await supabase.from('user_settings').upsert(row, { onConflict: 'user_id' })
  if (error) throw error
}

// ----------------------------------------------------------------------------
// Accounts
// ----------------------------------------------------------------------------

/** Create an account and return its new ID */
export async function createAccount({ userId, userName, name, type, billingDay = null, dueDay = null }) {
  const { data, error } = await supabase
    .from('accounts')
    .insert([
      {
        user_id: userId,
        user_name: userName,
        name,
        type,
        billing_day: type === 'card' ? billingDay : null,
        due_day: type === 'card' ? dueDay : null
      }
    ])
    .select('id')
    .single()
  if (error) throw error
  return data.id
}

/** Rename or change billing and due days. The type can't be changed. */
export async function updateAccount(id, { name, billingDay, dueDay }) {
  const { error } = await supabase
    .from('accounts')
    .update({ name, billing_day: billingDay ?? null, due_day: dueDay ?? null })
    .eq('id', id)
  if (error) throw error
}

/** Hide an account (keeps its transactions) or show it again */
export async function setAccountDeleted(id, isDeleted) {
  const { error } = await supabase.from('accounts').update({ is_deleted: isDeleted }).eq('id', id)
  if (error) throw error
}

/** Permanently delete an account and all its transactions */
export async function deleteAccountPermanently(id) {
  const { error } = await supabase.from('accounts').delete().eq('id', id)
  if (error) throw error
}

// ----------------------------------------------------------------------------
// Categories
// ----------------------------------------------------------------------------

export async function createCategory({ userId, userName, name, type, classification = null }) {
  const { error } = await supabase.from('categories').insert([
    { user_id: userId, user_name: userName, name, type, classification }
  ])
  if (error) throw error
}

export async function updateCategory(id, { name, classification }) {
  const { error } = await supabase
    .from('categories')
    .update({ name, classification: classification ?? null })
    .eq('id', id)
  if (error) throw error
}

/** Hide a category (its transactions keep it) or show it again */
export async function setCategoryDeleted(id, isDeleted) {
  const { error } = await supabase.from('categories').update({ is_deleted: isDeleted }).eq('id', id)
  if (error) throw error
}

/** Permanently delete a category and all transactions that use it */
export async function deleteCategoryPermanently(id) {
  const { error } = await supabase.from('categories').delete().eq('id', id)
  if (error) throw error
}

// ----------------------------------------------------------------------------
// Transactions
// ----------------------------------------------------------------------------

/**
 * Insert one or more transactions in a single request.
 * Several rows sent together are saved together or not at all, which is how
 * transfers are kept whole.
 */
export async function insertTransactions(rows) {
  const { error } = await supabase.from('transactions').insert(
    rows.map((r) => ({
      user_id: r.userId,
      user_name: r.userName,
      account_id: r.accountId,
      category_id: r.categoryId ?? null,
      kind: r.kind,
      amount: r.amount,
      occurred_on: r.occurredOn,
      note: r.note || null
    }))
  )
  if (error) throw error
}

export async function updateTransaction(id, { accountId, categoryId, kind, amount, occurredOn, note }) {
  const { error } = await supabase
    .from('transactions')
    .update({
      account_id: accountId,
      category_id: categoryId ?? null,
      kind,
      amount,
      occurred_on: occurredOn,
      note: note || null
    })
    .eq('id', id)
  if (error) throw error
}

export async function deleteTransactions(ids) {
  const { error } = await supabase.from('transactions').delete().in('id', ids)
  if (error) throw error
}

/**
 * Save transactions that already have an ID: insert if new, update if they exist.
 * Writing the same row twice is harmless, which keeps the save logic simple.
 */
export async function upsertTransactions(rows) {
  if (rows.length === 0) return
  const { error } = await supabase.from('transactions').upsert(
    rows.map((r) => ({
      id: r.id,
      user_id: r.userId,
      user_name: r.userName,
      account_id: r.accountId,
      category_id: r.categoryId ?? null,
      kind: r.kind,
      amount: r.amount,
      occurred_on: r.occurredOn,
      note: r.note ?? null
    })),
    { onConflict: 'id' }
  )
  if (error) throw error
}

/** Save categories that already have an ID (insert or update, including the deleted flag) */
export async function upsertCategories(rows) {
  if (rows.length === 0) return
  const { error } = await supabase.from('categories').upsert(
    rows.map((r) => ({
      id: r.id,
      user_id: r.userId,
      user_name: r.userName,
      name: r.name,
      type: r.type,
      classification: r.classification ?? null,
      is_deleted: Boolean(r.isDeleted)
    })),
    { onConflict: 'id' }
  )
  if (error) throw error
}
