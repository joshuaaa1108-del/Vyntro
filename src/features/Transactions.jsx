import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { db } from '../db/db'
import { currentMonth } from '../lib/balances'
import { categoryName } from '../lib/categories'
import { monthRange, parseDate, shiftMonth } from '../lib/dates'
import { filterTransactions, groupByDay, netOf, sortTransactions } from '../lib/ledger'
import { formatMoney } from '../lib/money'
import { usePrefs } from '../lib/prefs'
import EmptyState from '../components/EmptyState'
import Icon from '../components/Icon'
import PageHeader from '../components/PageHeader'
import ExportSheet from '../components/ExportSheet'
import { useToast } from '../components/Toast'
import { exportActivity } from '../lib/exportStore'
import TransactionRow from '../components/TransactionRow'

export default function Transactions() {
  const { t } = useTranslation()
  const { currency, language } = usePrefs()
  const navigate = useNavigate()
  const [month, setMonth] = useState(currentMonth())
  const [type, setType] = useState('all')
  const [categoryId, setCategoryId] = useState('all')
  const [exporting, setExporting] = useState(false)
  const toast = useToast()

  const [from, to] = monthRange(month)
  const items = useLiveQuery(() => db.transactions.where('date').between(from, to, true, true).toArray(), [from, to])
  const categories = useLiveQuery(() => db.categories.toArray(), [])
  const wallets = useLiveQuery(() => db.wallets.toArray(), [])
  if (!items || !categories || !wallets) return null
  const walletsById = new Map(wallets.map((w) => [w.id, w]))

  const locale = language === 'fil' ? 'fil-PH' : 'en-PH'
  const byId = new Map(categories.map((c) => [c.id, c]))
  const monthLabel = new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(parseDate(`${month}-01`))
  const dayLabel = (str) =>
    new Intl.DateTimeFormat(locale, { weekday: 'short', month: 'short', day: 'numeric' }).format(parseDate(str))
  const money = (n) => formatMoney(Math.abs(n), currency, language)

  const visible = filterTransactions(sortTransactions(items), { type, categoryId })
  const days = groupByDay(visible)
  const usable = categories.filter((c) => !c.archived || items.some((x) => x.categoryId === c.id))
  const isCurrent = month === currentMonth()

  return (
    <div className="page-enter">
      <PageHeader
        title={t('transactions.title')}
        action={
          <button className="icon-btn pull-right" aria-label={t('export.open')} onClick={() => setExporting(true)}>
            <Icon name="download" />
          </button>
        }
      />

      <div className="month-switch">
        <button aria-label={t('transactions.prevMonth')} onClick={() => setMonth(shiftMonth(month, -1))}>
          <Icon name="back" />
        </button>
        <span>{monthLabel}</span>
        <button aria-label={t('transactions.nextMonth')} disabled={isCurrent} onClick={() => setMonth(shiftMonth(month, 1))}>
          <Icon name="forward" />
        </button>
      </div>

      <div className="chips mt-16">
        {['all', 'expense', 'income'].map((k) => (
          <button key={k} className={`chip ${k}`} aria-pressed={type === k} onClick={() => setType(k)}>
            {t({ all: 'transactions.all', expense: 'transactions.expenses', income: 'transactions.income' }[k])}
          </button>
        ))}
      </div>
      <select
        className="field select"
        value={categoryId}
        onChange={(e) => setCategoryId(e.target.value)}
        aria-label={t('entry.category')}
      >
        <option value="all">{t('transactions.allCategories')}</option>
        {usable.map((c) => (
          <option key={c.id} value={c.id}>
            {categoryName(c, t)}
          </option>
        ))}
      </select>

      {items.length === 0 ? (
        <div className="mt-24">
          <EmptyState ghost title={t('transactions.emptyMonthTitle')} body={t('transactions.emptyMonthBody')} />
        </div>
      ) : days.length === 0 ? (
        <p className="muted mt-24">
          <b>{t('transactions.noMatchTitle')}.</b> {t('transactions.noMatchBody')}
        </p>
      ) : (
        days.map((day) => (
          <section key={day.date} className="day">
            <div className="day-head">
              <span className="label">{dayLabel(day.date)}</span>
              <span className="num day-net">
                {day.net < 0 ? '−' : day.net > 0 ? '+' : ''}
                {money(day.net)}
              </span>
            </div>
            <div className="group">
              {day.items.map((tx) => (
                <TransactionRow
                  key={tx.id}
                  transaction={tx}
                  wallets={walletsById}
                  category={byId.get(tx.categoryId)}
                  onClick={() => navigate(`/transactions/${tx.id}`)}
                />
              ))}
            </div>
          </section>
        ))
      )}
      {exporting && (
        <ExportSheet
          title={t('export.activityTitle')}
          hint={t('export.activityHint')}
          month={month}
          onClose={() => setExporting(false)}
          onCsv={async (range) => {
            const { result, count } = await exportActivity(range, { type, categoryId }, t, language)
            setExporting(false)
            if (result !== 'cancelled') toast.show({ message: t(count ? 'export.saved' : 'export.savedEmpty', { count }) })
          }}
        />
      )}
    </div>
  )
}
