// Run with: node scripts/exportCsv.test.mjs
import assert from 'node:assert/strict'
import {
  decimal, cell, toCsv, inRange, filterByRange, activityCsv, monthlyRows, categoryRows,
  buildReport, summaryCsv, exportFileName,
} from '../src/lib/exportCsv.js'

// decimal
assert.equal(decimal(123456), '1234.56')
assert.equal(decimal(5), '0.05')
assert.equal(decimal(0), '0.00')
assert.equal(decimal(-250050), '-2500.50')

// cell: quoting and formula defence
assert.equal(cell('plain'), 'plain')
assert.equal(cell('a,b'), '"a,b"')
assert.equal(cell('say "hi"'), '"say ""hi"""')
assert.equal(cell('two\nlines'), '"two\nlines"')
assert.equal(cell('=SUM(A1)'), "'=SUM(A1)")
assert.equal(cell('+63 917'), "'+63 917")
assert.equal(cell('@x'), "'@x")
assert.equal(cell(null), '')
assert.equal(cell(0), '0')
assert.equal(cell('Café ₱'), 'Café ₱')

// toCsv: BOM and CRLF
const csv = toCsv([['a', 'b'], ['1', '2']])
assert.ok(csv.startsWith('﻿a,b\r\n1,2'))
assert.ok(csv.endsWith('\r\n'))

// ranges
const tx = [
  { id: 1, type: 'expense', amount: 10_000, walletId: 1, categoryId: 1, date: '2026-12-05', note: 'Lunch, rice' },
  { id: 2, type: 'income', amount: 500_000, walletId: 1, categoryId: 9, date: '2026-12-01', note: '' },
  { id: 3, type: 'expense', amount: 20_000, walletId: 2, categoryId: 2, date: '2026-11-20' },
  { id: 4, type: 'expense', amount: 30_000, walletId: 2, categoryId: 1, date: '2025-12-31' },
  { id: 5, type: 'transfer', amount: 100_000, walletId: 1, toWalletId: 2, date: '2026-12-02' },
]
assert.equal(inRange('2026-12-05', { scope: 'month', month: '2026-12' }), true)
assert.equal(inRange('2026-11-20', { scope: 'month', month: '2026-12' }), false)
assert.equal(inRange('2026-01-01', { scope: 'year', month: '2026-12' }), true)
assert.equal(inRange('2025-12-31', { scope: 'year', month: '2026-12' }), false)
assert.equal(inRange('1999-01-01', { scope: 'all', month: '2026-12' }), true)
assert.equal(inRange('', { scope: 'all', month: '2026-12' }), false)
assert.equal(filterByRange(tx, { scope: 'month', month: '2026-12' }).length, 3)
assert.equal(filterByRange(tx, { scope: 'year', month: '2026-12' }).length, 4)
assert.equal(filterByRange(tx, { scope: 'all', month: '2026-12' }).length, 5)

// activity file: oldest first, transfers as From → To
const names = {
  category: (id) => ({ 1: 'Food', 2: 'Transport', 9: 'Salary' })[id] ?? '',
  wallet: (id) => ({ 1: 'Cash', 2: 'GCash' })[id] ?? '',
  month: (m) => m,
}
const labels = {
  header: ['Date', 'Type', 'Category', 'Account', 'Amount', 'Note'],
  type: { income: 'Income', expense: 'Expense', transfer: 'Transfer' },
}
const lines = activityCsv(filterByRange(tx, { scope: 'month', month: '2026-12' }), { labels, names })
  .replace('﻿', '').trim().split('\r\n')
assert.deepEqual(lines, [
  'Date,Type,Category,Account,Amount,Note',
  '2026-12-01,Income,Salary,Cash,5000.00,',
  '2026-12-02,Transfer,,Cash → GCash,1000.00,',
  '2026-12-05,Expense,Food,Cash,100.00,"Lunch, rice"',
])

// monthly + category rows (transfers ignored)
const year = { scope: 'year', month: '2026-12' }
assert.deepEqual(monthlyRows(tx, year), [
  { month: '2026-11', income: 0, expense: 20_000, net: -20_000 },
  { month: '2026-12', income: 500_000, expense: 10_000, net: 490_000 },
])
assert.deepEqual(categoryRows(tx, year), [
  { categoryId: 2, amount: 20_000 },
  { categoryId: 1, amount: 10_000 },
])
assert.deepEqual(categoryRows(tx, { scope: 'all', month: '2026-12' })[0], { categoryId: 1, amount: 40_000 })

// report + summary file
const report = buildReport(tx, year, [{ walletId: 1, balance: 400_000 }, { walletId: 2, balance: 100_000 }])
assert.equal(report.income, 500_000)
assert.equal(report.expense, 30_000)
assert.equal(report.net, 470_000)
const sLabels = {
  title: 'Vyntro summary', range: 'Period', rangeLabel: '2026', income: 'Income', expenses: 'Expenses', net: 'Net',
  whereItWent: 'Where it went', category: 'Category', amount: 'Amount', percent: 'Share',
  byMonth: 'By month', month: 'Month', byAccount: 'Money by account', account: 'Account', balance: 'Balance', total: 'Total',
}
const out = summaryCsv(report, { labels: sLabels, names }).replace('﻿', '').trim().split('\r\n')
assert.equal(out[0], 'Vyntro summary')
assert.ok(out.includes('Income,5000.00'))
assert.ok(out.includes('Net,4700.00'))
assert.ok(out.includes('Transport,200.00,67%'))
assert.ok(out.includes('Food,100.00,33%'))
assert.ok(out.includes('2026-12,5000.00,100.00,4900.00'))
assert.ok(out.includes('Total,5000.00'))

// empty range does not crash and shows no percent
const empty = buildReport([], { scope: 'month', month: '2026-12' }, [])
assert.equal(summaryCsv(empty, { labels: sLabels, names }).includes('Total,0.00'), true)

// file names
assert.equal(exportFileName('activity', { scope: 'month', month: '2026-12' }), 'vyntro-activity-2026-12.csv')
assert.equal(exportFileName('summary', { scope: 'year', month: '2026-12' }), 'vyntro-summary-2026.csv')
assert.equal(exportFileName('activity', { scope: 'all', month: '2026-12' }), 'vyntro-activity-all.csv')

console.log('exportCsv tests passed')
