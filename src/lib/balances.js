/*
  Pure functions (no database) so the money logic is easy to test.
  Amounts are integer centavos.
*/

/** Balance per wallet id: opening balance + income - expense, with transfers moving money. */
export function walletBalances(wallets, transactions) {
  const balances = new Map(wallets.map((w) => [w.id, w.openingBalance || 0]))
  const add = (id, delta) => {
    if (balances.has(id)) balances.set(id, balances.get(id) + delta)
  }
  for (const t of transactions) {
    if (t.type === 'income') add(t.walletId, t.amount)
    else if (t.type === 'expense') add(t.walletId, -t.amount)
    else if (t.type === 'transfer') {
      add(t.walletId, -t.amount)
      add(t.toWalletId, t.amount)
    }
  }
  return balances
}

/** Sum of every wallet balance (transfers cancel out between wallets). */
export function totalBalance(wallets, transactions) {
  let total = 0
  for (const v of walletBalances(wallets, transactions).values()) total += v
  return total
}

/** Income and expense totals for transactions in a 'YYYY-MM' month. Transfers are ignored. */
export function monthTotals(transactions, month) {
  let income = 0
  let expense = 0
  for (const t of transactions) {
    if (!t.date || t.date.slice(0, 7) !== month) continue
    if (t.type === 'income') income += t.amount
    else if (t.type === 'expense') expense += t.amount
  }
  return { income, expense }
}

export function currentMonth(now = new Date()) {
  const m = String(now.getMonth() + 1).padStart(2, '0')
  return `${now.getFullYear()}-${m}`
}
