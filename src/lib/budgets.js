/*
  Monthly budgets. A budget set for one month carries forward to later months until it is changed,
  so people set it once. Stored rows: { categoryId, month: 'YYYY-MM', limit } in centavos.
  categoryId OVERALL (0) is the total monthly budget; limit 0 means "removed from this month on".
  Pure functions, no database.
*/
export const OVERALL = 0
export const WARN_AT = 0.8

/** The limit in force for a category in a month, or null if none. */
export function effectiveLimit(budgets, categoryId, month) {
  let best = null
  for (const b of budgets) {
    if (b.categoryId !== categoryId || b.month > month) continue
    if (!best || b.month > best.month) best = b
  }
  return best && best.limit > 0 ? best.limit : null
}

/** Expense spent in a month, per category id, plus the total under OVERALL. */
export function spentByCategory(transactions, month) {
  const spent = new Map([[OVERALL, 0]])
  for (const t of transactions) {
    if (t.type !== 'expense' || !t.date || t.date.slice(0, 7) !== month) continue
    spent.set(t.categoryId, (spent.get(t.categoryId) || 0) + t.amount)
    spent.set(OVERALL, spent.get(OVERALL) + t.amount)
  }
  return spent
}

/** 'ok' below 80%, 'warn' from 80% up to the limit, 'over' once spending exceeds the limit. */
export function statusOf(spent, limit) {
  if (spent > limit) return 'over'
  if (spent >= limit * WARN_AT) return 'warn'
  return 'ok'
}

/** One line per active budget: { categoryId, limit, spent, left, ratio, status }. Overall first. */
export function budgetLines(budgets, transactions, month) {
  const spent = spentByCategory(transactions, month)
  const ids = new Set(budgets.map((b) => b.categoryId))
  const lines = []
  for (const id of ids) {
    const limit = effectiveLimit(budgets, id, month)
    if (!limit) continue
    const s = spent.get(id) || 0
    lines.push({ categoryId: id, limit, spent: s, left: limit - s, ratio: s / limit, status: statusOf(s, limit) })
  }
  return lines.sort((a, b) => (a.categoryId === OVERALL ? -1 : b.categoryId === OVERALL ? 1 : b.ratio - a.ratio))
}

/** Lines that need attention (warn or over), worst first. */
export function alertLines(lines) {
  return lines.filter((l) => l.status !== 'ok').sort((a, b) => b.ratio - a.ratio)
}

/**
 * Did adding `added` centavos push this category (or the overall total) to a worse status?
 * Returns [{ categoryId, status }] for each budget that just changed to 'warn' or 'over'.
 */
export function crossings(budgets, transactionsBefore, categoryId, added, month) {
  const before = spentByCategory(transactionsBefore, month)
  const out = []
  for (const id of [categoryId, OVERALL]) {
    const limit = effectiveLimit(budgets, id, month)
    if (!limit) continue
    const b = before.get(id) || 0
    const was = statusOf(b, limit)
    const now = statusOf(b + added, limit)
    if (now !== was && now !== 'ok') out.push({ categoryId: id, status: now })
  }
  return out
}
