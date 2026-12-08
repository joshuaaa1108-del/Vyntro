import assert from 'node:assert/strict'
import { OVERALL, alertLines, budgetLines, crossings, effectiveLimit, spentByCategory, statusOf } from '../src/lib/budgets.js'

const budgets = [
  { categoryId: 1, month: '2026-10', limit: 500000 },
  { categoryId: 1, month: '2026-12', limit: 600000 },
  { categoryId: 2, month: '2026-11', limit: 100000 },
  { categoryId: 2, month: '2026-12', limit: 0 },
  { categoryId: OVERALL, month: '2026-11', limit: 2000000 },
]
assert.equal(effectiveLimit(budgets, 1, '2026-09'), null)
assert.equal(effectiveLimit(budgets, 1, '2026-11'), 500000, 'carries forward')
assert.equal(effectiveLimit(budgets, 1, '2026-12'), 600000, 'newer value wins')
assert.equal(effectiveLimit(budgets, 2, '2026-12'), null, 'limit 0 removes it')
assert.equal(effectiveLimit(budgets, 2, '2026-11'), 100000, 'removal does not touch earlier months')

assert.equal(statusOf(79999, 100000), 'ok')
assert.equal(statusOf(80000, 100000), 'warn')
assert.equal(statusOf(100000, 100000), 'warn', 'exactly at the limit is not over')
assert.equal(statusOf(100001, 100000), 'over')

const tx = [
  { type: 'expense', categoryId: 1, amount: 450000, date: '2026-11-05' },
  { type: 'expense', categoryId: 2, amount: 120000, date: '2026-11-06' },
  { type: 'income', categoryId: 9, amount: 999999, date: '2026-11-06' },
  { type: 'expense', categoryId: 1, amount: 777, date: '2026-10-31' },
]
const spent = spentByCategory(tx, '2026-11')
assert.equal(spent.get(1), 450000)
assert.equal(spent.get(OVERALL), 570000, 'income and other months are ignored')

const lines = budgetLines(budgets, tx, '2026-11')
assert.deepEqual(lines.map((l) => l.categoryId), [OVERALL, 2, 1], 'overall first, then worst ratio')
assert.equal(lines[1].status, 'over')
assert.equal(lines[2].status, 'warn')
assert.equal(lines[1].left, -20000)
assert.deepEqual(alertLines(lines).map((l) => l.categoryId), [2, 1])

// 450000 of 500000 is 90% (warn); adding 60000 goes over
assert.deepEqual(crossings(budgets, tx, 1, 60000, '2026-11'), [{ categoryId: 1, status: 'over' }])
assert.deepEqual(crossings(budgets, tx, 1, 10, '2026-11'), [], 'already warn, stays warn')
assert.deepEqual(crossings(budgets, [], 1, 400000, '2026-11'), [{ categoryId: 1, status: 'warn' }])
console.log('budgets: all checks passed')
