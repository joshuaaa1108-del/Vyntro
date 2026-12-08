// Run with: node scripts/balances.test.mjs
import assert from 'node:assert/strict'
import { walletBalances, totalBalance, monthTotals } from '../src/lib/balances.js'

const wallets = [
  { id: 1, openingBalance: 100_000 }, // ₱1,000.00 cash
  { id: 2, openingBalance: 50_000 }, // ₱500.00 GCash
]
const txns = [
  { type: 'income', walletId: 1, amount: 200_000, date: '2026-11-03' },
  { type: 'expense', walletId: 1, amount: 35_050, date: '2026-11-05' },
  { type: 'transfer', walletId: 1, toWalletId: 2, amount: 100_000, date: '2026-11-06' },
  { type: 'expense', walletId: 2, amount: 12_000, date: '2026-10-28' },
]

const b = walletBalances(wallets, txns)
assert.equal(b.get(1), 100_000 + 200_000 - 35_050 - 100_000) // 164,950
assert.equal(b.get(2), 50_000 + 100_000 - 12_000) // 138,000

// Transfers move money between wallets; the total only changes by income and expenses.
assert.equal(totalBalance(wallets, txns), 150_000 + 200_000 - 35_050 - 12_000)

// Month totals ignore transfers and other months.
assert.deepEqual(monthTotals(txns, '2026-11'), { income: 200_000, expense: 35_050 })
assert.deepEqual(monthTotals(txns, '2026-10'), { income: 0, expense: 12_000 })

// Unknown wallet ids are ignored instead of throwing.
assert.equal(totalBalance(wallets, [{ type: 'income', walletId: 99, amount: 5, date: '2026-11-01' }]), 150_000)

console.log('balances: all checks passed')
