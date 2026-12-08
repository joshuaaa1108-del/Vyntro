/*
  Pure helpers for listing transactions (no database), so they are easy to test.
  Newest first: by date, then by when it was recorded, then by id.
*/

export function sortTransactions(list) {
  return [...list].sort(
    (a, b) =>
      b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0) || b.id - a.id,
  )
}

/** `type`: 'all' | 'income' | 'expense'. `categoryId`: 'all' or a category id. */
export function filterTransactions(list, { type = 'all', categoryId = 'all' } = {}) {
  return list.filter(
    (t) =>
      (type === 'all' || t.type === type) &&
      (categoryId === 'all' || t.categoryId === Number(categoryId)),
  )
}

/** Net of a list: income minus expense, in centavos. */
export function netOf(list) {
  let net = 0
  for (const t of list) {
    if (t.type === 'income') net += t.amount
    else if (t.type === 'expense') net -= t.amount // transfers move money, they don't change it
  }
  return net
}

/** [{ date, items, net }], newest day first. */
export function groupByDay(list) {
  const days = new Map()
  for (const t of sortTransactions(list)) {
    if (!days.has(t.date)) days.set(t.date, { date: t.date, items: [] })
    days.get(t.date).items.push(t)
  }
  return [...days.values()].map((day) => ({ ...day, net: netOf(day.items) }))
}
