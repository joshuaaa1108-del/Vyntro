import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { db } from '../db/db'
import AccountStack from './home/AccountStack'
import HeroCard from './home/HeroCard'
import { currentMonth, monthTotals, totalBalance, walletBalances } from '../lib/balances'
import { formatMoney } from '../lib/money'
import { usePrefs } from '../lib/prefs'
import { HeaderLink } from '../components/PageHeader'
import Logo from '../components/Logo'
import { alertLines, budgetLines } from '../lib/budgets'
import { categoryName } from '../lib/categories'
import Icon from '../components/Icon'
import { daysSince, shouldRemind } from '../lib/backup'
import { getLastBackup, getSnooze, snoozeReminder } from '../lib/backupStore'

export default function Dashboard() {
  const { t } = useTranslation()
  const { currency, language } = usePrefs()
  const navigate = useNavigate()
  const [snoozed, setSnoozed] = useState(false)

  // Live queries re-render this screen whenever the data changes.
  const allWallets = useLiveQuery(() => db.wallets.orderBy('sort').toArray(), [])
  const transactions = useLiveQuery(() => db.transactions.toArray(), [])
  const categories = useLiveQuery(() => db.categories.toArray(), [])
  const budgets = useLiveQuery(() => db.budgets.toArray(), [])

  if (!allWallets || !transactions || !categories || !budgets) return null // first read from IndexedDB, a few milliseconds

  const wallets = allWallets.filter((w) => !w.archived)
  const walletsById = new Map(allWallets.map((w) => [w.id, w]))
  const perAccount = walletBalances(wallets, transactions)
  const stack = wallets.map((w) => ({ wallet: w, balance: perAccount.get(w.id) ?? 0 })).sort((a, b) => b.balance - a.balance)
  const byId = new Map(categories.map((c) => [c.id, c]))
  const alerts = alertLines(budgetLines(budgets, transactions, currentMonth()))
  const worst = alerts[0]
  const worstName = worst && (worst.categoryId === 0 ? t('budgets.overall') : categoryName(byId.get(worst.categoryId), t))
  const balance = totalBalance(wallets, transactions)
  const money = (n) => formatMoney(n, currency, language)
  const { income, expense } = monthTotals(transactions, currentMonth())
  const monthLabel = new Intl.DateTimeFormat(language === 'fil' ? 'fil-PH' : 'en-PH', {
    month: 'long',
    year: 'numeric',
  }).format(new Date())

  const lastBackup = getLastBackup()
  const remind =
    !snoozed &&
    shouldRemind({ lastBackup, snoozedUntil: getSnooze(), transactionCount: transactions.length })

  const spentPct = income > 0 ? Math.min(100, (expense / income) * 100) : expense > 0 ? 100 : 0

  return (
    <div className="page-enter">
      <div className="topbar">
        <Logo height={30} />
        <HeaderLink to="/settings" icon="settings" label={t('settings.title')} />
      </div>

      <HeroCard
        balance={balance}
        income={income}
        expense={expense}
        spentPct={spentPct}
        accountCount={wallets.length}
        monthLabel={monthLabel}
      />

      {worst && (
        <button className={`alert-banner ${worst.status}`} onClick={() => navigate('/budgets')}>
          <Icon name="target" size={20} />
          <span className="grow flex-1">
            {alerts.length > 1
              ? t('budgets.alertMore', { name: worstName, count: alerts.length - 1 })
              : t(worst.status === 'over' ? 'budgets.alertOver' : 'budgets.alertWarn', { name: worstName })}
          </span>
          <Icon name="forward" size={18} />
        </button>
      )}

      {remind && (
        <div className="alert-banner backup-nudge">
          <Icon name="download" size={20} />
          <button className="grow flex-1" onClick={() => navigate('/settings')}>
            {daysSince(lastBackup) === null ? t('backup.remindNever') : t('backup.remindOld')}
          </button>
          <button
            className="link-btn"
            onClick={() => {
              snoozeReminder(7)
              setSnoozed(true)
            }}
          >
            {t('backup.remindLater')}
          </button>
        </div>
      )}

      <section className="section">
        <div className="section-head">
          <span className="label">{t('home.accounts')}</span>
        </div>
        <AccountStack accounts={stack} />
        {stack.length > 0 && stack.every((a) => a.balance === 0) && (
          <Link to="/accounts" className="btn block mt-12">
            {t('home.setBalances')}
          </Link>
        )}
      </section>
    </div>
  )
}
