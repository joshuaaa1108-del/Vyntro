import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { formatMoney } from '../lib/money'
import { nameLookups, rangeLabel } from '../lib/exportStore'
import { usePrefs } from '../lib/prefs'

/**
 * A plain black-on-white report that only exists on paper. It sits outside the app, and the print
 * stylesheet hides the app while it is shown, so "Print / Save as PDF" gives a clean page.
 */
export default function PrintReport({ data }) {
  const { t } = useTranslation()
  const { currency, language } = usePrefs()
  const { report, wallets, categories, range } = data
  const names = nameLookups(categories, wallets, t, language)
  const money = (n) => formatMoney(n, currency, language)
  const signed = (n) => `${n < 0 ? '−' : ''}${money(Math.abs(n))}`
  const total = report.balances.reduce((s, b) => s + b.balance, 0)
  const made = new Intl.DateTimeFormat(language === 'fil' ? 'fil-PH' : 'en-PH', { dateStyle: 'long' }).format(new Date())

  return createPortal(
    <div className="print-report">
      <header>
        <h1>Vyntro</h1>
        <p>{t('export.summaryTitle')} · {rangeLabel(range, t, language)}</p>
        <p className="muted">{t('export.madeOn', { date: made })}</p>
      </header>

      <table className="pr-totals">
        <tbody>
          <tr><th>{t('summary.income')}</th><td className="inc">{money(report.income)}</td></tr>
          <tr><th>{t('summary.expenses')}</th><td className="exp">{money(report.expense)}</td></tr>
          <tr><th>{t('summary.net')}</th><td className={report.net < 0 ? 'exp' : 'inc'}>{signed(report.net)}</td></tr>
        </tbody>
      </table>

      <h2>{t('summary.whereItWent')}</h2>
      {report.categories.length === 0 ? (
        <p className="muted">{t('summary.noExpenses')}</p>
      ) : (
        <table>
          <tbody>
            {report.categories.map((c) => (
              <tr key={c.categoryId ?? 'none'}>
                <td>{names.category(c.categoryId)}</td>
                <td className="r">{report.expense > 0 ? `${Math.round((c.amount / report.expense) * 100)}%` : ''}</td>
                <td className="r">{money(c.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {report.months.length > 1 && (
        <>
          <h2>{t('export.byMonth')}</h2>
          <table>
            <thead>
              <tr><th>{t('export.month')}</th><th className="r">{t('summary.income')}</th><th className="r">{t('summary.expenses')}</th><th className="r">{t('summary.net')}</th></tr>
            </thead>
            <tbody>
              {report.months.map((m) => (
                <tr key={m.month}>
                  <td>{names.month(m.month)}</td>
                  <td className="r">{money(m.income)}</td>
                  <td className="r">{money(m.expense)}</td>
                  <td className="r">{signed(m.net)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <h2>{t('summary.byAccount')}</h2>
      <table>
        <tbody>
          {report.balances.map((b) => (
            <tr key={b.walletId}><td>{names.wallet(b.walletId)}</td><td className="r">{signed(b.balance)}</td></tr>
          ))}
          <tr className="sum"><td>{t('export.total')}</td><td className="r">{signed(total)}</td></tr>
        </tbody>
      </table>

      <p className="pr-foot">{t('export.printNote')}</p>
    </div>,
    document.body,
  )
}
