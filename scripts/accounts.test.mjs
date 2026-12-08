import assert from 'node:assert/strict'
import { openingFor, validateAccountName } from '../src/lib/accounts.js'
import { netOf } from '../src/lib/ledger.js'
import { totalBalance, walletBalances } from '../src/lib/balances.js'

const wallets = [
  { id: 1, openingBalance: 100000 },
  { id: 2, openingBalance: 50000 },
]
const tx = [
  { type: 'income', amount: 30000, walletId: 1 },
  { type: 'expense', amount: 5000, walletId: 2 },
  { type: 'transfer', amount: 20000, walletId: 1, toWalletId: 2 },
]
const b = walletBalances(wallets, tx)
assert.equal(b.get(1), 100000 + 30000 - 20000)
assert.equal(b.get(2), 50000 - 5000 + 20000)
assert.equal(totalBalance(wallets, tx), 150000 + 30000 - 5000, 'a transfer never changes the total')
assert.equal(netOf(tx), 25000, 'transfers add nothing to a day net')

// "my GCash really has 1,200.00": the opening balance shifts by the difference
const w = wallets[0]
const now = b.get(1) // 110000
const opening = openingFor(w, now, 120000)
assert.equal(opening, 110000)
assert.equal(walletBalances([{ ...w, openingBalance: opening }], tx.filter((t) => t.walletId === 1 && t.type !== 'transfer')).get(1), 140000 - 0, 'sanity: income only')
assert.equal(openingFor(w, now, now), w.openingBalance, 'same balance keeps the opening balance')

assert.equal(validateAccountName('  '), 'empty')
assert.equal(validateAccountName('x'.repeat(25)), 'long')
assert.equal(validateAccountName('BDO Savings'), null)
console.log('accounts: all checks passed')
