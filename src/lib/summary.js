/*
  Pure helpers for the Summary charts (no database), so they are easy to test.
  Amounts are integer centavos; months are 'YYYY-MM'. Transfers are never counted.
*/
import { shiftMonth } from './dates.js'

/** Expense totals per category for one month, biggest first: [{ categoryId, amount }]. */
export function expenseByCategory(transactions, month) {
  const sums = new Map()
  for (const t of transactions) {
    if (t.type !== 'expense' || !t.date || t.date.slice(0, 7) !== month) continue
    sums.set(t.categoryId, (sums.get(t.categoryId) || 0) + t.amount)
  }
  return [...sums]
    .map(([categoryId, amount]) => ({ categoryId, amount }))
    .sort((a, b) => b.amount - a.amount || (a.categoryId ?? 0) - (b.categoryId ?? 0))
}

/** Keep the biggest `max` rows and fold the rest into one { categoryId: 'other' } row. */
export function topWithOther(rows, max = 5) {
  if (rows.length <= max + 1) return rows
  const rest = rows.slice(max).reduce((sum, r) => sum + r.amount, 0)
  return [...rows.slice(0, max), { categoryId: 'other', amount: rest }]
}

/** Income and expenses for the `count` months ending at `endMonth`, oldest first. */
export function monthlySeries(transactions, endMonth, count = 6) {
  const months = Array.from({ length: count }, (_, i) => shiftMonth(endMonth, i - (count - 1)))
  const rows = new Map(months.map((m) => [m, { month: m, income: 0, expense: 0 }]))
  for (const t of transactions) {
    const row = t.date && rows.get(t.date.slice(0, 7))
    if (!row) continue
    if (t.type === 'income') row.income += t.amount
    else if (t.type === 'expense') row.expense += t.amount
  }
  return months.map((m) => rows.get(m))
}

/** Each account's share of the money held (negative balances count as 0). Biggest first. */
export function fundsShare(wallets, balances) {
  const rows = wallets
    .filter((w) => !w.archived)
    .map((w) => ({ wallet: w, balance: balances.get(w.id) ?? 0 }))
  const positive = rows.reduce((sum, r) => sum + Math.max(r.balance, 0), 0)
  return rows
    .map((r) => ({ ...r, share: positive > 0 ? Math.max(r.balance, 0) / positive : 0 }))
    .sort((a, b) => b.balance - a.balance)
}
