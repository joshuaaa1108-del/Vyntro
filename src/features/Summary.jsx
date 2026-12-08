import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { db } from '../db/db'
import { accountName, presetOf } from '../lib/accounts'
import { currentMonth, monthTotals, walletBalances } from '../lib/balances'
import { categoryName } from '../lib/categories'
import { CategoryGlyph } from '../lib/categoryIcons'
import { parseDate, shiftMonth } from '../lib/dates'
import { formatMoney } from '../lib/money'
import { usePrefs } from '../lib/prefs'
import { expenseByCategory, fundsShare, monthlySeries, topWithOther } from '../lib/summary'
import EmptyState from '../components/EmptyState'
import Icon from '../components/Icon'
import PageHeader from '../components/PageHeader'
import ExportSheet from '../components/ExportSheet'
import PrintReport from '../components/PrintReport'
import { useToast } from '../components/Toast'
import { exportSummary, loadReport } from '../lib/exportStore'
import MoneyCount from '../components/MoneyCount'
import { dur, gsap } from '../lib/motion'

const OTHER_COLOR = '#8A94A6'

/** Ring chart: one arc per row, starting at the top. `rows` carry { amount, color }. */
function Donut({ rows, total }) {
  let start = 0
  return (
    <svg viewBox="0 0 42 42" className="donut-svg" aria-hidden="true">
      <circle cx="21" cy="21" r="15.9155" className="donut-track" />
      {rows.map((r, i) => {
        const pct = (r.amount / total) * 100
        const gap = rows.length > 1 ? Math.min(0.8, pct / 2) : 0
        const el = (
          <circle
            key={i}
            cx="21"
            cy="21"
            r="15.9155"
            className="donut-arc"
            stroke={r.color}
            strokeDasharray={`${Math.max(pct - gap, 0)} ${100 - Math.max(pct - gap, 0)}`}
            strokeDashoffset={25 - start}
          />
        )
        start += pct
        return el
      })}
    </svg>
  )
}

export default function Summary() {
  const { t } = useTranslation()
  const { currency, language } = usePrefs()
  const [month, setMonth] = useState(currentMonth())
  const transactions = useLiveQuery(() => db.transactions.toArray(), [])
  const categories = useLiveQuery(() => db.categories.toArray(), [])
  const wallets = useLiveQuery(() => db.wallets.toArray(), [])
  const [exporting, setExporting] = useState(false)
  const [printData, setPrintData] = useState(null) // the report being sent to paper
  const toast = useToast()
  const root = useRef(null)
  const ready = Boolean(transactions && categories && wallets && transactions.length)

  // Print once the report is on the page, then clear it when the print dialog closes.
  useEffect(() => {
    if (!printData) return
    const done = () => setPrintData(null)
    document.body.classList.add('printing')
    window.addEventListener('afterprint', done)
    const id = setTimeout(() => window.print(), 150)
    return () => {
      clearTimeout(id)
      window.removeEventListener('afterprint', done)
      document.body.classList.remove('printing')
    }
  }, [printData])

  // The donut redraws for each month; the bars and account bars grow in once.
  useLayoutEffect(() => {
    if (!ready || !root.current) return
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.donut-arc',
        { strokeDasharray: '0 100' },
        {
          strokeDasharray: (i, el) => el.getAttribute('stroke-dasharray'),
          duration: dur(0.9),
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'strokeDasharray',
        },
      )
      gsap.from('.donut-center', { opacity: 0, scale: 0.9, duration: dur(0.5), delay: 0.15 })
    }, root)
    return () => ctx.revert()
  }, [month, ready]) // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    if (!ready || !root.current) return
    const ctx = gsap.context(() => {
      gsap.from('.b-income, .b-expense', {
        scaleY: 0,
        transformOrigin: '50% 100%',
        duration: dur(0.7),
        stagger: 0.035,
        ease: 'back.out(1.3)',
        clearProps: 'transform',
      })
      gsap.from('.fund-bar span', {
        scaleX: 0,
        transformOrigin: '0 50%',
        duration: dur(0.8),
        stagger: 0.07,
        delay: 0.2,
        clearProps: 'transform',
      })
    }, root)
    return () => ctx.revert()
  }, [ready])

  if (!transactions || !categories || !wallets) return null

  if (transactions.length === 0) {
    return (
      <div className="page-enter">
        <PageHeader title={t('summary.title')} />
        <EmptyState ghost title={t('summary.emptyTitle')} body={t('summary.emptyBody')} />
      </div>
    )
  }

  const locale = language === 'fil' ? 'fil-PH' : 'en-PH'
  const money = (n) => formatMoney(n, currency, language)
  const monthName = (m, style) => new Intl.DateTimeFormat(locale, style).format(parseDate(`${m}-01`))
  const isCurrent = month === currentMonth()

  const { income, expense } = monthTotals(transactions, month)
  const net = income - expense

  const byId = new Map(categories.map((c) => [c.id, c]))
  const rows = topWithOther(expenseByCategory(transactions, month), 5).map((r) => {
    const c = byId.get(r.categoryId)
    return {
      ...r,
      name: c ? categoryName(c, t) : t('summary.other'),
      icon: c?.icon,
      color: c?.color || OTHER_COLOR,
    }
  })

  const series = monthlySeries(transactions, currentMonth(), 6)
  const peak = Math.max(1, ...series.flatMap((s) => [s.income, s.expense]))
  const funds = fundsShare(wallets, walletBalances(wallets, transactions))

  return (
    <div className="page-enter" ref={root}>
      <PageHeader
        title={t('summary.title')}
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
        <span>{monthName(month, { month: 'long', year: 'numeric' })}</span>
        <button aria-label={t('transactions.nextMonth')} disabled={isCurrent} onClick={() => setMonth(shiftMonth(month, 1))}>
          <Icon name="forward" />
        </button>
      </div>

      <div className="stat-row">
        <div className="stat" style={{ '--len': money(income).length }}>
          <span className="label">{t('summary.income')}</span>
          <span className="num income"><MoneyCount value={income} currency={currency} language={language} duration={0.7} /></span>
        </div>
        <div className="stat" style={{ '--len': money(expense).length }}>
          <span className="label">{t('summary.expenses')}</span>
          <span className="num expense"><MoneyCount value={expense} currency={currency} language={language} duration={0.7} /></span>
        </div>
        <div className="stat" style={{ '--len': money(net).length }}>
          <span className="label">{t('summary.net')}</span>
          <span className={`num ${net < 0 ? 'expense' : 'income'}`}>
            <MoneyCount value={net} currency={currency} language={language} duration={0.7} />
          </span>
        </div>
      </div>

      <section className="section">
        <div className="section-head">
          <span className="label">{t('summary.whereItWent')}</span>
        </div>
        {rows.length === 0 ? (
          <p className="hint">{t('summary.noExpenses')}</p>
        ) : (
          <>
            <div className="donut">
              <Donut rows={rows} total={expense} />
              <div className="donut-center">
                <span className="label">{t('summary.spent')}</span>
                <span className="num"><MoneyCount value={expense} currency={currency} language={language} duration={0.7} /></span>
              </div>
            </div>
            <div className="group mt-16">
              {rows.map((r) => (
                <div className="row" key={r.categoryId}>
                  <span className="glyph" style={{ '--c': r.color }}>
                    {r.icon ? <CategoryGlyph icon={r.icon} /> : <i className="dot" />}
                  </span>
                  <span className="grow">
                    <span className="title block">{r.name}</span>
                    <span className="hint">{Math.round((r.amount / expense) * 100)}%</span>
                  </span>
                  <span className="num fw-bold">{money(r.amount)}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </section>

      <section className="section">
        <div className="section-head">
          <span className="label">{t('summary.lastMonths')}</span>
        </div>
        <svg viewBox="0 0 340 150" className="bars-svg" role="img" aria-label={t('summary.lastMonths')}>
          {series.map((s, i) => {
            const x = i * (340 / 6)
            const h = (v) => (v / peak) * 104
            const on = s.month === month
            const pick = () => setMonth(s.month)
            return (
              <g
                key={s.month}
                className={`bar-col${on ? ' on' : ''}`}
                role="button"
                tabIndex={0}
                aria-label={`${monthName(s.month, { month: 'long', year: 'numeric' })}: ${t('summary.income')} ${money(s.income)}, ${t('summary.expenses')} ${money(s.expense)}`}
                aria-pressed={on}
                onClick={pick}
                onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), pick())}
              >
                <rect x={x} y="0" width={340 / 6} height="150" className="hit" />
                <rect x={x + 10} y={116 - h(s.income)} width="16" height={Math.max(h(s.income), s.income ? 3 : 0)} rx="4" className="b-income" />
                <rect x={x + 30} y={116 - h(s.expense)} width="16" height={Math.max(h(s.expense), s.expense ? 3 : 0)} rx="4" className="b-expense" />
                <text x={x + 28} y="140" textAnchor="middle" className="b-label">
                  {monthName(s.month, { month: 'short' })}
                </text>
              </g>
            )
          })}
        </svg>
        <div className="legend">
          <span><i className="sw income" />{t('summary.income')}</span>
          <span><i className="sw expense" />{t('summary.expenses')}</span>
        </div>
      </section>

      {funds.length > 1 && (
        <section className="section">
          <div className="section-head">
            <span className="label">{t('summary.byAccount')}</span>
          </div>
          <div className="group">
            {funds.map(({ wallet, balance, share }) => {
              const tone = presetOf(wallet.kind).color
              return (
                <div className="fund" key={wallet.id}>
                  <div className="fund-top">
                    <span className="title">{accountName(wallet, t)}</span>
                    <span className="num fw-bold">{money(balance)}</span>
                  </div>
                  <div className="fund-bar" aria-hidden="true">
                    <span style={{ width: `${share * 100}%`, background: tone.toUpperCase() === '#FFFFFF' ? 'var(--text-3)' : tone }} />
                  </div>
                  <span className="hint">{t('summary.ofFunds', { pct: Math.round(share * 100) })}</span>
                </div>
              )
            })}
          </div>
        </section>
      )}
      {exporting && (
        <ExportSheet
          title={t('export.summaryTitle')}
          hint={t('export.summaryHint')}
          month={month}
          onClose={() => setExporting(false)}
          onCsv={async (range) => {
            const { result } = await exportSummary(range, t, language)
            setExporting(false)
            if (result !== 'cancelled') toast.show({ message: t('export.savedFile') })
          }}
          onPrint={async (range) => {
            setPrintData({ ...(await loadReport(range)), range })
            setExporting(false)
          }}
        />
      )}
      {printData && <PrintReport data={printData} />}
    </div>
  )
}
