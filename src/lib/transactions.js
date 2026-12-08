import { db, ensureDefaultWallet } from '../db/db'

/*
  Database operations for transactions. `amount` is integer centavos, `date` is 'YYYY-MM-DD'.
  In v1 every transaction belongs to the single hidden wallet behind the overall balance.
*/
const NOTE_MAX = 80

export async function addTransaction({ type, amount, categoryId, date, note = '', walletId }) {
  const wallet = walletId ? { id: walletId } : await ensureDefaultWallet()
  const now = Date.now()
  return db.transactions.add({
    type,
    amount,
    walletId: wallet.id,
    categoryId,
    date,
    note: note.trim().slice(0, NOTE_MAX),
    isDemo: 0,
    createdAt: now,
    updatedAt: now,
  })
}

export function updateTransaction(id, { type, amount, categoryId, date, note = '', walletId }) {
  return db.transactions.update(id, {
    type,
    ...(walletId ? { walletId } : {}),
    amount,
    categoryId,
    date,
    note: note.trim().slice(0, NOTE_MAX),
    updatedAt: Date.now(),
  })
}

export const deleteTransaction = (id) => db.transactions.delete(id)

/** Undo a delete: put the exact record back, with its original id. */
export const restoreTransaction = (transaction) => db.transactions.put(transaction)

export const NOTE_MAX_LENGTH = NOTE_MAX

/** Move money between two of the user's accounts. Totals don't change; the two balances do. */
export async function addTransfer({ amount, fromId, toId, date, note = '' }) {
  if (!fromId || !toId || fromId === toId) throw new Error('A transfer needs two different accounts')
  const now = Date.now()
  return db.transactions.add({
    type: 'transfer',
    amount,
    walletId: fromId,
    toWalletId: toId,
    categoryId: null,
    date,
    note: note.trim().slice(0, NOTE_MAX),
    isDemo: 0,
    createdAt: now,
    updatedAt: now,
  })
}
