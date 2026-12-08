/*
  Pure helpers for CSV export and the printable report (no database, no browser).
  Amounts are integer centavos in the app; in the file they become plain decimals ("1234.50")
  so Excel and Google Sheets can add them up. Dates stay 'YYYY-MM-DD'.
  A range is { scope: 'month' | 'year' | 'all', month: 'YYYY-MM' }.
*/

const BOM = '﻿' // makes Excel read the file as UTF-8 (so "₱" and Filipino letters survive)

/** Centavos as a plain decimal string: 123456 -> "1234.56". */
export const decimal = (centavos) => {
  const sign = centavos < 0 ? '-' : ''
  const abs = Math.abs(Math.round(centavos))
  return `${sign}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`
}

/** One CSV cell. Quotes when needed, and defuses text that a spreadsheet would run as a formula. */
export function cell(value) {
  let s = value === null || value === undefined ? '' : String(value)
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** Rows (arrays of cells) to a CSV string with BOM and Windows line endings. */
export const toCsv = (rows) => BOM + rows.map((r) => r.map(cell).join(',')).join('\r\n') + '\r\n'

/** Does this 'YYYY-MM-DD' date fall inside the range? */
export function inRange(date, { scope, month }) {
  if (!date) return false
  if (scope === 'all') return true
  return scope === 'year' ? date.slice(0, 4) === month.slice(0, 4) : date.slice(0, 7) === month
}

export const filterByRange = (transactions, range) => transactions.filter((t) => inRange(t.date, range))

/** Oldest first, the natural order for a spreadsheet. */
const byDateAsc = (a, b) => a.date.localeCompare(b.date) || (a.createdAt || 0) - (b.createdAt || 0) || a.id - b.id

/**
 * Activity file. `labels`: { header: [...6 titles], type: { income, expense, transfer } }.
 * `names`: { category(id) -> string, wallet(id) -> string }.
 * Columns: Date, Type, Category, Account, Amount, Note. Transfers show "From → To" as the account.
 */
export function activityCsv(transactions, { labels, names }) {
  const rows = [labels.header]
  for (const t of [...transactions].sort(byDateAsc)) {
    const account =
      t.type === 'transfer'
        ? `${names.wallet(t.walletId)} → ${names.wallet(t.toWalletId)}`
        : names.wallet(t.walletId)
    rows.push([
      t.date,
      labels.type[t.type] ?? t.type,
      t.type === 'transfer' ? '' : names.category(t.categoryId),
      account,
      decimal(t.amount),
      t.note || '',
    ])
  }
  return toCsv(rows)
}

/** Income, expenses and net per month inside the range, oldest first. Transfers never count. */
export function monthlyRows(transactions, range) {
  const map = new Map()
  for (const t of filterByRange(transactions, range)) {
    if (t.type !== 'income' && t.type !== 'expense') continue
    const m = t.date.slice(0, 7)
    const row = map.get(m) ?? { month: m, income: 0, expense: 0 }
    row[t.type] += t.amount
    map.set(m, row)
  }
  return [...map.values()]
    .sort((a, b) => a.month.localeCompare(b.month))
    .map((r) => ({ ...r, net: r.income - r.expense }))
}

/** Expenses per category inside the range, biggest first: [{ categoryId, amount }]. */
export function categoryRows(transactions, range) {
  const sums = new Map()
  for (const t of filterByRange(transactions, range)) {
    if (t.type !== 'expense') continue
    sums.set(t.categoryId, (sums.get(t.categoryId) || 0) + t.amount)
  }
  return [...sums]
    .map(([categoryId, amount]) => ({ categoryId, amount }))
    .sort((a, b) => b.amount - a.amount || (a.categoryId ?? 0) - (b.categoryId ?? 0))
}

/** Everything the Summary export and the printed report show, for one range. */
export function buildReport(transactions, range, balances) {
  const months = monthlyRows(transactions, range)
  const income = months.reduce((s, r) => s + r.income, 0)
  const expense = months.reduce((s, r) => s + r.expense, 0)
  return {
    range,
    income,
    expense,
    net: income - expense,
    months,
    categories: categoryRows(transactions, range),
    balances, // [{ walletId, balance }] as of today
  }
}

/**
 * Summary file in sections separated by a blank row: totals, expenses by category,
 * month by month, and today's money per account.
 * `labels`: { title, rangeLabel, income, expenses, net, total, category, month, account, balance, ... }.
 */
export function summaryCsv(report, { labels, names }) {
  const rows = [
    [labels.title],
    [labels.range, labels.rangeLabel],
    [],
    [labels.income, decimal(report.income)],
    [labels.expenses, decimal(report.expense)],
    [labels.net, decimal(report.net)],
    [],
    [labels.whereItWent],
    [labels.category, labels.amount, labels.percent],
    ...report.categories.map((c) => [
      names.category(c.categoryId),
      decimal(c.amount),
      report.expense > 0 ? `${Math.round((c.amount / report.expense) * 100)}%` : '',
    ]),
    [],
    [labels.byMonth],
    [labels.month, labels.income, labels.expenses, labels.net],
    ...report.months.map((m) => [names.month(m.month), decimal(m.income), decimal(m.expense), decimal(m.net)]),
    [],
    [labels.byAccount],
    [labels.account, labels.balance],
    ...report.balances.map((b) => [names.wallet(b.walletId), decimal(b.balance)]),
    [labels.total, decimal(report.balances.reduce((s, b) => s + b.balance, 0))],
  ]
  return toCsv(rows)
}

/** File name: vyntro-activity-2026-12.csv, vyntro-summary-2026.csv, vyntro-activity-all.csv */
export function exportFileName(kind, { scope, month }) {
  const part = scope === 'all' ? 'all' : scope === 'year' ? month.slice(0, 4) : month
  return `vyntro-${kind}-${part}.csv`
}
