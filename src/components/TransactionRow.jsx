import { useTranslation } from 'react-i18next'
import { accountName } from '../lib/accounts'
import { categoryName } from '../lib/categories'
import { CategoryGlyph } from '../lib/categoryIcons'
import { formatMoney } from '../lib/money'
import { usePrefs } from '../lib/prefs'
import Icon from './Icon'

/**
 * One entry in a list. Income is green with a plus, expenses red with a minus, transfers neutral.
 * `wallets` is a Map(id -> wallet); the account name shows only when there is more than one.
 */
export default function TransactionRow({ transaction, category, wallets, onClick }) {
  const { t } = useTranslation()
  const { currency, language } = usePrefs()
  const kind = transaction.type
  const amount = formatMoney(transaction.amount, currency, language)
  const multi = wallets && wallets.size > 1
  const wallet = wallets?.get(transaction.walletId)
  const walletLabel = multi && wallet ? accountName(wallet, t) : null

  if (kind === 'transfer') {
    const to = wallets?.get(transaction.toWalletId)
    const route = `${wallet ? accountName(wallet, t) : '—'} \u2192 ${to ? accountName(to, t) : '—'}`
    return (
      <button className="row" onClick={onClick}>
        <span className="glyph neutral">
          <Icon name="swap" size={20} />
        </span>
        <span className="grow">
          <span className="title block">{transaction.note || t('transactions.transfer')}</span>
          <span className="hint">{route}</span>
        </span>
        <span className="num fw-bold text-2">{amount}</span>
      </button>
    )
  }

  const income = kind === 'income'
  const label = category ? categoryName(category, t) : '\u2014'
  const hint = [transaction.note ? label : null, walletLabel].filter(Boolean).join(' \u00b7 ')

  return (
    <button className="row" onClick={onClick}>
      <span className="glyph" style={{ '--c': category?.color ?? '#8A94A6' }}>
        <CategoryGlyph icon={category?.icon} />
      </span>
      <span className="grow">
        <span className="title block">{transaction.note || label}</span>
        {hint && <span className="hint">{hint}</span>}
      </span>
      <span className={`num fw-bold ${income ? 'amt-income' : 'amt-expense'}`}>
        {income ? '+' : '\u2212'}
        {amount}
      </span>
    </button>
  )
}
