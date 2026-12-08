import { db } from '../db/db'
import { accountName } from './accounts'
import { walletBalances } from './balances'
import { categoryName } from './categories'
import { parseDate } from './dates'
import { activityCsv, buildReport, exportFileName, filterByRange, summaryCsv } from './exportCsv'
import { filterTransactions } from './ledger'

/** Human text for a range: "December 2026", "2026" or "All time". */
export function rangeLabel(range, t, language, short = false) {
  if (range.scope === 'all') return t('export.allTime')
  const locale = language === 'fil' ? 'fil-PH' : 'en-PH'
  if (range.scope === 'year') return range.month.slice(0, 4)
  return new Intl.DateTimeFormat(locale, { month: short ? 'short' : 'long', year: 'numeric' }).format(parseDate(`${range.month}-01`))
}

/** Names for category, account and month ids, in the user's language. */
export function nameLookups(categories, wallets, t, language) {
  const cats = new Map(categories.map((c) => [c.id, c]))
  const accts = new Map(wallets.map((w) => [w.id, w]))
  const locale = language === 'fil' ? 'fil-PH' : 'en-PH'
  return {
    category: (id) => (cats.get(id) ? categoryName(cats.get(id), t) : t('summary.other')),
    wallet: (id) => (accts.get(id) ? accountName(accts.get(id), t) : ''),
    month: (m) => new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(parseDate(`${m}-01`)),
  }
}

/** What the Summary screen and the printed report show for a range, read from the database. */
export async function loadReport(range) {
  const [transactions, wallets, categories] = await Promise.all([
    db.transactions.toArray(),
    db.wallets.toArray(),
    db.categories.toArray(),
  ])
  const bal = walletBalances(wallets, transactions)
  const balances = wallets.filter((w) => !w.archived).map((w) => ({ walletId: w.id, balance: bal.get(w.id) ?? 0 }))
  return { report: buildReport(transactions, range, balances), wallets, categories }
}

export const summaryLabels = (t, range, language) => ({
  title: t('export.summaryTitle'),
  range: t('export.period'),
  rangeLabel: rangeLabel(range, t, language),
  income: t('summary.income'),
  expenses: t('summary.expenses'),
  net: t('summary.net'),
  whereItWent: t('summary.whereItWent'),
  category: t('entry.category'),
  amount: t('export.amount'),
  percent: t('export.share'),
  byMonth: t('export.byMonth'),
  month: t('export.month'),
  byAccount: t('summary.byAccount'),
  account: t('export.account'),
  balance: t('export.balance'),
  total: t('export.total'),
})

/** Save a CSV: the phone's share sheet when it has one, otherwise a download. */
export async function shareOrDownload(csv, fileName) {
  const file = new File([csv], fileName, { type: 'text/csv' })
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: fileName })
      return 'shared'
    } catch (e) {
      if (e?.name === 'AbortError') return 'cancelled'
    }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
  return 'downloaded'
}

/** Activity CSV for a range. `filters` ({ type, categoryId }) narrow it like the Activity screen does. */
export async function exportActivity(range, filters, t, language) {
  const [transactions, wallets, categories] = await Promise.all([
    db.transactions.toArray(),
    db.wallets.toArray(),
    db.categories.toArray(),
  ])
  const rows = filterTransactions(filterByRange(transactions, range), filters)
  const csv = activityCsv(rows, {
    labels: {
      header: [t('export.date'), t('export.type'), t('entry.category'), t('export.account'), t('export.amount'), t('export.note')],
      type: { income: t('summary.income'), expense: t('summary.expenses'), transfer: t('export.transfer') },
    },
    names: nameLookups(categories, wallets, t, language),
  })
  return { result: await shareOrDownload(csv, exportFileName('activity', range)), count: rows.length }
}

/** Summary CSV for a range. */
export async function exportSummary(range, t, language) {
  const { report, wallets, categories } = await loadReport(range)
  const csv = summaryCsv(report, {
    labels: summaryLabels(t, range, language),
    names: nameLookups(categories, wallets, t, language),
  })
  return { result: await shareOrDownload(csv, exportFileName('summary', range)) }
}
