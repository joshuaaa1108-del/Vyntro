import { db } from '../db/db'

/**
 * Set (or change) the limit that applies from `month` on. Pass limit 0 to remove the budget
 * from that month on. One row per category and month, so saving twice in a month just updates it.
 */
export async function setBudget(categoryId, month, limit) {
  const row = await db.budgets.where('[categoryId+month]').equals([categoryId, month]).first()
  if (row) return db.budgets.update(row.id, { limit })
  if (limit === 0) {
    // Nothing earlier to remove? Then there is nothing to store.
    const earlier = await db.budgets.filter((b) => b.categoryId === categoryId).count()
    if (!earlier) return
  }
  return db.budgets.add({ categoryId, month, limit })
}
