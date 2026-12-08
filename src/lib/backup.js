/*
  Pure helpers for backup files (no database, no browser), so they are easy to test.
  A backup is one JSON file holding every table. Amounts are integer centavos.
*/
import { toDateStr } from './dates.js'

export const BACKUP_APP = 'vyntro'
export const BACKUP_FORMAT = 1
export const REMIND_AFTER_DAYS = 30
export const FIRST_REMINDER_AT = 5 // transactions logged before we nag a user who never backed up

const CORE = ['wallets', 'categories', 'transactions', 'budgets']
export const TABLES = [...CORE, 'settings']

export function buildBackup(tables, now = new Date()) {
  return {
    app: BACKUP_APP,
    format: BACKUP_FORMAT,
    exportedAt: now.toISOString(),
    tables: Object.fromEntries(TABLES.map((name) => [name, tables[name] ?? []])),
  }
}

export const backupFileName = (now = new Date()) => `vyntro-backup-${toDateStr(now)}.json`

const isInt = (n) => Number.isInteger(n)
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)

/**
 * Check an object read from a file before it is allowed anywhere near the database.
 * Returns { ok: true, counts } or { ok: false, error } where error is
 * 'notBackup' | 'newer' | 'broken'.
 */
export function validateBackup(data) {
  if (!data || typeof data !== 'object' || data.app !== BACKUP_APP) return { ok: false, error: 'notBackup' }
  if (!isInt(data.format) || data.format < 1) return { ok: false, error: 'broken' }
  if (data.format > BACKUP_FORMAT) return { ok: false, error: 'newer' }
  const tables = data.tables
  if (!tables || typeof tables !== 'object') return { ok: false, error: 'broken' }
  for (const name of CORE) if (!Array.isArray(tables[name])) return { ok: false, error: 'broken' }
  if (tables.settings !== undefined && !Array.isArray(tables.settings)) return { ok: false, error: 'broken' }

  const { wallets, categories, transactions, budgets } = tables
  const walletIds = new Set()
  for (const w of wallets) {
    if (!w || !isInt(w.id) || !isInt(w.openingBalance ?? 0)) return { ok: false, error: 'broken' }
    walletIds.add(w.id)
  }
  for (const c of categories) if (!c || !isInt(c.id)) return { ok: false, error: 'broken' }
  for (const t of transactions) {
    const kindOk = t && ['income', 'expense', 'transfer'].includes(t.type)
    if (!kindOk || !isInt(t.id) || !isInt(t.amount) || t.amount < 0 || !isDate(t.date)) {
      return { ok: false, error: 'broken' }
    }
    if (!walletIds.has(t.walletId)) return { ok: false, error: 'broken' }
    if (t.type === 'transfer' && !walletIds.has(t.toWalletId)) return { ok: false, error: 'broken' }
  }
  for (const b of budgets) {
    if (!b || !isInt(b.limit) || b.limit < 0 || !/^\d{4}-\d{2}$/.test(b.month ?? '')) {
      return { ok: false, error: 'broken' }
    }
  }
  return {
    ok: true,
    counts: {
      accounts: wallets.length,
      transactions: transactions.length,
      categories: categories.length,
      budgets: budgets.length,
    },
  }
}

/** Whole days between an ISO timestamp and now, or null when there is no timestamp. */
export function daysSince(iso, now = new Date()) {
  const then = Date.parse(iso ?? '')
  if (Number.isNaN(then)) return null
  return Math.max(0, Math.floor((now.getTime() - then) / 86_400_000))
}

/**
 * Should Home nudge the user to back up?
 *  - never backed up: once they have logged a few transactions
 *  - backed up before: once it has been 30 days
 *  - never while snoozed ("Later")
 */
export function shouldRemind({ lastBackup, snoozedUntil, transactionCount }, now = new Date()) {
  if (snoozedUntil && Date.parse(snoozedUntil) > now.getTime()) return false
  const days = daysSince(lastBackup, now)
  if (days === null) return transactionCount >= FIRST_REMINDER_AT
  return transactionCount > 0 && days >= REMIND_AFTER_DAYS
}
