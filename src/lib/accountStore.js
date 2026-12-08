import { db } from '../db/db'

export async function addAccount({ kind, name, balance = 0 }) {
  const last = await db.wallets.orderBy('sort').last()
  return db.wallets.add({
    name: name?.trim() || null,
    kind,
    openingBalance: balance,
    archived: 0,
    sort: (last?.sort ?? 0) + 1,
    createdAt: Date.now(),
  })
}

export const renameAccount = (id, name) => db.wallets.update(id, { name: name.trim() || null })
export const setAccountOpening = (id, opening) => db.wallets.update(id, { openingBalance: opening })
export const setAccountArchived = (id, archived) => db.wallets.update(id, { archived: archived ? 1 : 0 })
