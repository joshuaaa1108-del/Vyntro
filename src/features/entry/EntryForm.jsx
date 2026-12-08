import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { db } from '../../db/db'
import { categoryName } from '../../lib/categories'
import { CategoryGlyph } from '../../lib/categoryIcons'
import { addDays, isValidDateStr, todayStr } from '../../lib/dates'
import { applyKey, displayAmount } from '../../lib/keypad'
import { currencySymbol, parseAmount, toInputValue } from '../../lib/money'
import { usePrefs } from '../../lib/prefs'
import {
  NOTE_MAX_LENGTH,
  addTransaction,
  deleteTransaction,
  restoreTransaction,
  updateTransaction,
} from '../../lib/transactions'
import { crossings } from '../../lib/budgets'
import { monthOf } from '../../lib/dates'
import AccountGlyph from '../../components/AccountGlyph'
import { accountName } from '../../lib/accounts'
import Keypad from '../../components/Keypad'
import PageHeader from '../../components/PageHeader'
import { useToast } from '../../components/Toast'

/**
 * One screen for both adding (/add) and editing (/transactions/:id) an entry.
 * The keypad edits the amount; the physical keyboard works too (digits, dot, Backspace, Enter).
 */
export default function EntryForm() {
  const { id } = useParams()
  const editing = Boolean(id)
  const { t } = useTranslation()
  const { currency, language } = usePrefs()
  const navigate = useNavigate()
  const toast = useToast()
  const categories = useLiveQuery(() => db.categories.toArray(), [])
  const wallets = useLiveQuery(() => db.wallets.orderBy('sort').toArray(), [])
  const [walletId, setWalletId] = useState(null)

  const [ready, setReady] = useState(!editing)
  const [original, setOriginal] = useState(null)
  const [type, setType] = useState('expense')
  const [amount, setAmount] = useState('')
  const [categoryId, setCategoryId] = useState(null)
  const [date, setDate] = useState(todayStr())
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)

  // Editing: load the existing entry once.
  useEffect(() => {
    if (!editing) return
    db.transactions.get(Number(id)).then((tx) => {
      if (!tx) return navigate('/transactions', { replace: true })
      setOriginal(tx)
      setType(tx.type)
      setAmount(toInputValue(tx.amount))
      setCategoryId(tx.categoryId)
      setWalletId(tx.walletId)
      setDate(tx.date)
      setNote(tx.note || '')
      setReady(true)
    })
  }, [editing, id, navigate])

  const cents = parseAmount(amount)
  const activeWallets = (wallets ?? []).filter((w) => !w.archived || w.id === walletId)
  const accountId = walletId ?? activeWallets[0]?.id ?? null
  const valid = Boolean(cents) && categoryId != null && accountId != null && isValidDateStr(date)

  async function save() {
    if (!valid || saving) return
    setSaving(true)
    const fields = { type, amount: cents, categoryId, date, note, walletId: accountId }
    let message = t('entry.saved')
    if (!editing && type === 'expense') {
      const month = monthOf(date)
      const [budgets, before] = await Promise.all([db.budgets.toArray(), db.transactions.toArray()])
      const hits = crossings(budgets, before, categoryId, cents, month)
      const hit = hits.find((h) => h.status === 'over') ?? hits[0]
      if (hit) {
        const name = hit.categoryId === 0 ? t('budgets.overall') : categoryName(categories.find((c) => c.id === hit.categoryId), t)
        message = t(hit.status === 'over' ? 'budgets.toastOver' : 'budgets.toastWarn', { name })
      }
    }
    if (editing) await updateTransaction(original.id, fields)
    else await addTransaction(fields)
    toast.show({ message })
    navigate(editing ? '/transactions' : '/', { replace: true })
  }

  async function remove() {
    const snapshot = original
    await deleteTransaction(snapshot.id)
    toast.show({
      message: t('entry.deleted'),
      actionLabel: t('entry.undo'),
      onAction: () => restoreTransaction(snapshot),
    })
    navigate('/transactions', { replace: true })
  }

  // Physical keyboard, handled once; the refs keep it pointing at the latest save().
  const saveRef = useRef(save)
  saveRef.current = save
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.target.closest?.('input, textarea, select, button')) return
      if (/^[0-9.]$/.test(e.key)) setAmount((v) => applyKey(v, e.key))
      else if (e.key === 'Backspace') setAmount((v) => applyKey(v, 'back'))
      else if (e.key === 'Enter') saveRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (!categories || !wallets || !ready) return null

  function changeType(next) {
    setType(next)
    const chosen = categories.find((c) => c.id === categoryId)
    if (chosen && chosen.kind !== next) setCategoryId(null)
  }

  // Archived categories stay hidden, except the one this entry already uses.
  const choices = categories.filter((c) => c.kind === type && (!c.archived || c.id === categoryId))
  const today = todayStr()
  const yesterday = addDays(today, -1)

  return (
    <div className="page-enter">
      <PageHeader title={t(editing ? 'entry.editTitle' : 'entry.addTitle')} back />

      <div className="segmented" role="group" aria-label={t('entry.addTitle')}>
        {['expense', 'income'].map((kind) => (
          <button key={kind} className={kind} aria-pressed={type === kind} onClick={() => changeType(kind)}>
            {t(`entry.${kind}`)}
          </button>
        ))}
      </div>

      <div
        className={`amount-display num ${type}`}
        aria-live="polite"
        aria-label={`${currencySymbol(currency, language)} ${displayAmount(amount, language)}`}
      >
        <span className="symbol">{currencySymbol(currency, language)}</span>
        <span className={amount ? '' : 'empty'}>{displayAmount(amount, language)}</span>
      </div>

      <Keypad onKey={(key) => setAmount((v) => applyKey(v, key))} />

      <div className="label section-title">{t('entry.category')}</div>
      {choices.length === 0 ? (
        <p className="muted">{t('entry.noCategories')}</p>
      ) : (
        <div className="cat-grid">
          {choices.map((c) => (
            <button
              key={c.id}
              className="cat"
              aria-pressed={categoryId === c.id}
              onClick={() => setCategoryId(c.id)}
            >
              <span className="glyph" style={{ '--c': c.color }}>
                <CategoryGlyph icon={c.icon} size={20} />
              </span>
              <span className="cat-name">{categoryName(c, t)}</span>
            </button>
          ))}
        </div>
      )}

      <div className="label section-title">{t('entry.date')}</div>
      <div className="chips">
        <button className="chip" aria-pressed={date === today} onClick={() => setDate(today)}>
          {t('entry.today')}
        </button>
        <button className="chip" aria-pressed={date === yesterday} onClick={() => setDate(yesterday)}>
          {t('entry.yesterday')}
        </button>
        <input
          className="field date-field"
          type="date"
          value={date}
          onChange={(e) => e.target.value && setDate(e.target.value)}
          aria-label={t('entry.date')}
        />
      </div>

      {activeWallets.length > 1 && (
        <>
          <div className="label section-title">{t('entry.account')}</div>
          <div className="chips scroll">
            {activeWallets.map((w) => (
              <button key={w.id} className="chip acct" aria-pressed={accountId === w.id} onClick={() => setWalletId(w.id)}>
                <AccountGlyph kind={w.kind} size={22} />
                {accountName(w, t)}
              </button>
            ))}
          </div>
        </>
      )}

      <div className="label section-title">{t('entry.note')}</div>
      <input
        className="field"
        value={note}
        maxLength={NOTE_MAX_LENGTH}
        placeholder={t('entry.notePlaceholder')}
        onChange={(e) => setNote(e.target.value)}
        aria-label={t('entry.note')}
      />

      {editing && (
        <div className="mt-24 text-center">
          <button className="link-btn danger" onClick={remove}>
            {t('entry.delete')}
          </button>
        </div>
      )}

      <div className="sticky-save">
        <button className="btn block" disabled={!valid || saving} onClick={save}>
          {t('entry.save')}
        </button>
      </div>
    </div>
  )
}
