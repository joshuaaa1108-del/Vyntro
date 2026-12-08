// Run with: node scripts/summary.test.mjs
import assert from 'node:assert/strict'
import { expenseByCategory, topWithOther, monthlySeries, fundsShare } from '../src/lib/summary.js'

const tx = [
  { type: 'expense', categoryId: 1, amount: 30_000, date: '2026-12-02' },
  { type: 'expense', categoryId: 2, amount: 50_000, date: '2026-12-03' },
  { type: 'expense', categoryId: 1, amount: 25_000, date: '2026-12-04' },
  { type: 'income', categoryId: 9, amount: 900_000, date: '2026-12-01' },
  { type: 'transfer', walletId: 1, toWalletId: 2, amount: 70_000, date: '2026-12-02' },
  { type: 'expense', categoryId: 1, amount: 10_000, date: '2026-11-30' },
]

// Per category: this month only, expenses only, biggest first.
assert.deepEqual(expenseByCategory(tx, '2026-12'), [
  { categoryId: 1, amount: 55_000 },
  { categoryId: 2, amount: 50_000 },
])
assert.deepEqual(expenseByCategory(tx, '2027-01'), [])

// Top N folds the rest into "other".
const rows = [10, 9, 8, 7, 6, 5, 4].map((n, i) => ({ categoryId: i + 1, amount: n }))
const top = topWithOther(rows, 5)
assert.equal(top.length, 6)
assert.deepEqual(top[5], { categoryId: 'other', amount: 9 })
assert.equal(topWithOther(rows.slice(0, 6), 5).length, 6) // 6 rows: nothing to fold
assert.equal(topWithOther(rows.slice(0, 3), 5).length, 3)

// Six months ending Dec 2026, across the year boundary too.
const series = monthlySeries(tx, '2026-12', 6)
assert.deepEqual(series.map((s) => s.month), ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12'])
assert.deepEqual(series[5], { month: '2026-12', income: 900_000, expense: 105_000 })
assert.deepEqual(series[4], { month: '2026-11', income: 0, expense: 10_000 })
assert.equal(monthlySeries([], '2026-02', 3)[0].month, '2025-12')

// Funds share ignores archived accounts and treats negatives as zero.
const wallets = [{ id: 1 }, { id: 2 }, { id: 3, archived: true }, { id: 4 }]
const balances = new Map([[1, 75_000], [2, 25_000], [3, 999_999], [4, -5_000]])
const share = fundsShare(wallets, balances)
assert.deepEqual(share.map((r) => r.wallet.id), [1, 2, 4])
assert.equal(share[0].share, 0.75)
assert.equal(share[2].share, 0)
assert.equal(fundsShare([{ id: 1 }], new Map([[1, 0]]))[0].share, 0)

console.log('summary: all good')
