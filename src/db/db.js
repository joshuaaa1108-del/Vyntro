import Dexie from 'dexie'

/*
  The database lives on the user's device (IndexedDB).

  Money is stored as whole centavos (integers) to avoid rounding errors.
  Dates are 'YYYY-MM-DD' strings so they sort and range-query correctly.

  wallets      { id, name, kind, openingBalance, archived, sort, createdAt }
               These are the user's accounts (Cash, GCash, Maya, a bank...). `kind` picks the
               look (see lib/accounts.js). Balance = openingBalance + income - expense +/- transfers.
  categories   { id, name, nameKey, kind: 'expense'|'income', icon, color, isDefault, archived }
               `name` is set when the user renames or creates a category;
               otherwise the label comes from the translation under `categories.<nameKey>`.
  transactions { id, type: 'income'|'expense'|'transfer', amount, walletId, toWalletId (transfers),
                 categoryId (null for transfers), date, note, isDemo, createdAt, updatedAt }
  budgets      { id, categoryId, month: 'YYYY-MM', limit }
  settings     { key, value }
*/
export const db = new Dexie('kita-t-gastos')

const STORES = {
  wallets: '++id, name, archived',
  categories: '++id, kind, archived',
  transactions: '++id, type, walletId, toWalletId, categoryId, date, isDemo',
  budgets: '++id, &[categoryId+month], month',
  settings: 'key',
}

db.version(1).stores(STORES)

// v2: category icons changed from emoji to icon keys (see lib/categoryIcons.js).
const EMOJI_TO_KEY = {
  food: 'utensils',
  transport: 'bus',
  bills: 'receipt',
  load: 'smartphone',
  shopping: 'shopping-bag',
  health: 'heart-pulse',
  education: 'graduation-cap',
  savings: 'piggy-bank',
  other: 'sparkles',
  salary: 'briefcase',
  allowance: 'backpack',
  business: 'store',
  otherIncome: 'coins',
}
db.version(2)
  .stores(STORES)
  .upgrade((tx) =>
    tx
      .table('categories')
      .toCollection()
      .modify((c) => {
        if (c.isDefault && EMOJI_TO_KEY[c.nameKey]) c.icon = EMOJI_TO_KEY[c.nameKey]
      }),
  )

// v3: accounts. The old single hidden wallet becomes the visible "Cash" account.
db.version(3)
  .stores({ ...STORES, wallets: '++id, name, archived, sort' })
  .upgrade((tx) =>
    tx
      .table('wallets')
      .toCollection()
      .modify((w) => {
        w.kind = w.kind || 'cash'
        if (w.name === 'Main') w.name = 'Cash'
        w.sort = w.sort ?? w.id
      }),
  )

// Muted, slightly desaturated colors that sit well on both light and dark surfaces.
export const CATEGORY_COLORS = [
  '#D4963A', // amber
  '#E27D5F', // coral
  '#D9607A', // rose
  '#A8579B', // plum
  '#8B6FD1', // violet
  '#5E6AD2', // indigo
  '#4C8DD6', // sky
  '#2FA49A', // teal
  '#7BA05B', // moss
  '#B59A6C', // sand
  '#8A94A6', // slate
]

export const DEFAULT_CATEGORIES = [
  { nameKey: 'food', kind: 'expense', icon: 'utensils', color: '#D4963A' },
  { nameKey: 'transport', kind: 'expense', icon: 'bus', color: '#4C8DD6' },
  { nameKey: 'bills', kind: 'expense', icon: 'receipt', color: '#8B6FD1' },
  { nameKey: 'load', kind: 'expense', icon: 'smartphone', color: '#2FA49A' },
  { nameKey: 'shopping', kind: 'expense', icon: 'shopping-bag', color: '#D9607A' },
  { nameKey: 'health', kind: 'expense', icon: 'heart-pulse', color: '#E27D5F' },
  { nameKey: 'education', kind: 'expense', icon: 'graduation-cap', color: '#5E6AD2' },
  { nameKey: 'savings', kind: 'expense', icon: 'piggy-bank', color: '#7BA05B' },
  { nameKey: 'other', kind: 'expense', icon: 'sparkles', color: '#8A94A6' },
  { nameKey: 'salary', kind: 'income', icon: 'briefcase', color: '#7BA05B' },
  { nameKey: 'allowance', kind: 'income', icon: 'backpack', color: '#2FA49A' },
  { nameKey: 'business', kind: 'income', icon: 'store', color: '#D4963A' },
  { nameKey: 'otherIncome', kind: 'income', icon: 'coins', color: '#B59A6C' },
]

// Runs once, when the database is first created on a device.
db.on('populate', (tx) => {
  tx.table('categories').bulkAdd(
    DEFAULT_CATEGORIES.map((c) => ({ ...c, name: null, isDefault: true, archived: 0 })),
  )
})

/** The first account (Cash). Created on first use so entries always have somewhere to go. */
export async function ensureDefaultWallet() {
  const existing = await db.wallets.orderBy('id').first()
  if (existing) return existing
  const id = await db.wallets.add({
    name: 'Cash',
    kind: 'cash',
    openingBalance: 0,
    archived: 0,
    sort: 0,
    createdAt: Date.now(),
  })
  return db.wallets.get(id)
}
