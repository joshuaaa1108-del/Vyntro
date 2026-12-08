// Run with: node scripts/backup.test.mjs
import assert from 'node:assert/strict'
import {
  buildBackup, validateBackup, backupFileName, daysSince, shouldRemind, BACKUP_FORMAT,
} from '../src/lib/backup.js'

const tables = {
  wallets: [{ id: 1, kind: 'cash', openingBalance: 100_000 }, { id: 2, kind: 'gcash', openingBalance: 0 }],
  categories: [{ id: 1, kind: 'expense' }],
  transactions: [
    { id: 1, type: 'expense', amount: 5_000, walletId: 1, categoryId: 1, date: '2026-12-01' },
    { id: 2, type: 'transfer', amount: 1_000, walletId: 1, toWalletId: 2, date: '2026-12-02' },
  ],
  budgets: [{ id: 1, categoryId: 1, month: '2026-12', limit: 500_000 }],
  settings: [{ key: 'language', value: 'fil' }],
}

// Round trip: what we export is accepted, with counts.
const file = buildBackup(tables, new Date('2026-12-07T01:00:00Z'))
assert.equal(file.app, 'vyntro')
assert.equal(file.format, BACKUP_FORMAT)
const parsed = JSON.parse(JSON.stringify(file))
const ok = validateBackup(parsed)
assert.equal(ok.ok, true)
assert.deepEqual(ok.counts, { accounts: 2, transactions: 2, categories: 1, budgets: 1 })

// A backup without settings is still fine (older exports).
assert.equal(validateBackup({ ...parsed, tables: { ...parsed.tables, settings: undefined } }).ok, true)

// Rejections.
const bad = (patch) => validateBackup(patch(structuredClone(parsed)))
assert.equal(validateBackup(null).error, 'notBackup')
assert.equal(validateBackup({ hello: 1 }).error, 'notBackup')
assert.equal(validateBackup([1, 2]).error, 'notBackup')
assert.equal(bad((d) => ({ ...d, format: 99 })).error, 'newer')
assert.equal(bad((d) => { delete d.tables.transactions; return d }).error, 'broken')
assert.equal(bad((d) => { d.tables.transactions[0].amount = 12.5; return d }).error, 'broken') // not centavos
assert.equal(bad((d) => { d.tables.transactions[0].amount = -1; return d }).error, 'broken')
assert.equal(bad((d) => { d.tables.transactions[0].date = '12/01/2026'; return d }).error, 'broken')
assert.equal(bad((d) => { d.tables.transactions[0].type = 'gift'; return d }).error, 'broken')
assert.equal(bad((d) => { d.tables.transactions[0].walletId = 99; return d }).error, 'broken') // orphan
assert.equal(bad((d) => { d.tables.transactions[1].toWalletId = 99; return d }).error, 'broken')
assert.equal(bad((d) => { d.tables.budgets[0].month = 'Dec'; return d }).error, 'broken')

// File name uses the local date.
assert.equal(backupFileName(new Date(2026, 11, 7, 23, 30)), 'vyntro-backup-2026-12-07.json')

// Days since.
const now = new Date('2026-12-07T00:00:00Z')
assert.equal(daysSince('2026-12-07T00:00:00Z', now), 0)
assert.equal(daysSince('2026-11-07T00:00:00Z', now), 30)
assert.equal(daysSince(null, now), null)
assert.equal(daysSince('garbage', now), null)

// Reminder rules.
assert.equal(shouldRemind({ lastBackup: null, transactionCount: 4 }, now), false) // too early
assert.equal(shouldRemind({ lastBackup: null, transactionCount: 5 }, now), true)
assert.equal(shouldRemind({ lastBackup: '2026-12-01T00:00:00Z', transactionCount: 50 }, now), false)
assert.equal(shouldRemind({ lastBackup: '2026-11-01T00:00:00Z', transactionCount: 50 }, now), true)
assert.equal(shouldRemind({ lastBackup: '2026-11-01T00:00:00Z', transactionCount: 0 }, now), false)
assert.equal(
  shouldRemind({ lastBackup: null, transactionCount: 9, snoozedUntil: '2026-12-10T00:00:00Z' }, now),
  false,
)
assert.equal(
  shouldRemind({ lastBackup: null, transactionCount: 9, snoozedUntil: '2026-12-01T00:00:00Z' }, now),
  true,
)

console.log('backup: all good')
