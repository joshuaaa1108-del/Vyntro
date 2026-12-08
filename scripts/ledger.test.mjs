// Run with: node scripts/ledger.test.mjs
import assert from 'node:assert/strict'
import {
  addDays,
  isValidDateStr,
  monthRange,
  shiftMonth,
  todayStr,
  toDateStr,
} from '../src/lib/dates.js'
import { filterTransactions, groupByDay, netOf, sortTransactions } from '../src/lib/ledger.js'
import { applyKey, displayAmount } from '../src/lib/keypad.js'

// ---------- dates ----------
assert.equal(todayStr(new Date(2026, 11, 1, 23, 59)), '2026-12-01') // local day, even at 11:59pm
assert.equal(toDateStr(new Date(2026, 0, 5)), '2026-01-05')
assert.equal(addDays('2026-12-31', 1), '2027-01-01')
assert.equal(addDays('2026-03-01', -1), '2026-02-28')
assert.equal(addDays('2028-03-01', -1), '2028-02-29') // leap year
assert.equal(shiftMonth('2026-12', 1), '2027-01')
assert.equal(shiftMonth('2026-01', -1), '2025-12')
assert.equal(shiftMonth('2026-05', 0), '2026-05')
assert.equal(isValidDateStr('2026-02-28'), true)
assert.equal(isValidDateStr('2026-02-31'), false)
assert.equal(isValidDateStr('26-2-1'), false)
assert.equal(isValidDateStr(''), false)
const [lo, hi] = monthRange('2026-12')
assert.ok('2026-12-01' >= lo && '2026-12-31' <= hi && '2026-11-30' < lo && '2027-01-01' > hi)

// ---------- ledger ----------
const t = (id, date, type, amount, categoryId, createdAt = id) => ({ id, date, type, amount, categoryId, createdAt })
const list = [
  t(1, '2026-12-01', 'expense', 15000, 1),
  t(2, '2026-12-01', 'income', 100000, 10),
  t(3, '2026-11-30', 'expense', 2500, 2),
  t(4, '2026-12-01', 'expense', 5000, 1, 99), // recorded later on the same day
]
assert.deepEqual(sortTransactions(list).map((x) => x.id), [4, 2, 1, 3])
assert.deepEqual(list.map((x) => x.id), [1, 2, 3, 4], 'sorting must not mutate the input')

assert.deepEqual(filterTransactions(list, { type: 'expense' }).map((x) => x.id), [1, 3, 4])
assert.deepEqual(filterTransactions(list, { categoryId: '1' }).map((x) => x.id), [1, 4])
assert.deepEqual(filterTransactions(list, { type: 'expense', categoryId: 2 }).map((x) => x.id), [3])
assert.equal(filterTransactions(list).length, 4)

assert.equal(netOf(list), -15000 + 100000 - 2500 - 5000)
const days = groupByDay(list)
assert.deepEqual(days.map((d) => d.date), ['2026-12-01', '2026-11-30'])
assert.equal(days[0].items.length, 3)
assert.equal(days[0].net, 100000 - 15000 - 5000)
assert.equal(days[1].net, -2500)
assert.deepEqual(groupByDay([]), [])

// ---------- keypad ----------
const type = (keys, start = '') => [...keys].reduce((v, k) => applyKey(v, k === '<' ? 'back' : k), start)
assert.equal(type('1234'), '1234')
assert.equal(type('12.5'), '12.5')
assert.equal(type('12.567'), '12.56', 'at most two decimals')
assert.equal(type('1.2.3'), '1.23', 'one dot only')
assert.equal(type('.5'), '0.5', 'leading dot gets a zero')
assert.equal(type('007'), '7', 'no leading zeros')
assert.equal(type('000'), '0')
assert.equal(type('1234567890'), '123456789', 'nine digits before the dot')
assert.equal(type('12<<'), '')
assert.equal(type('1.5<<'), '1')
assert.equal(type('<'), '')
assert.equal(applyKey('5', 'x'), '5', 'ignores unknown keys')
assert.equal(displayAmount(''), '0')
assert.equal(displayAmount('1234.5'), '1,234.5')
assert.equal(displayAmount('1234567'), '1,234,567')
assert.equal(displayAmount('0.'), '0.')
assert.equal(displayAmount('12.'), '12.')

console.log('ledger, dates and keypad: all checks passed')
