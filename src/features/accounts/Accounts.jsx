import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { db } from '../../db/db'
import { ACCOUNT_PRESETS, MAX_ACCOUNT_NAME, accountName, openingFor, presetOf, validateAccountName } from '../../lib/accounts'
import { addAccount, renameAccount, setAccountArchived, setAccountOpening } from '../../lib/accountStore'
import { walletBalances } from '../../lib/balances'
import { currencySymbol, formatMoney, parseAmount, toInputValue } from '../../lib/money'
import { usePrefs } from '../../lib/prefs'
import AccountGlyph from '../../components/AccountGlyph'
import AmountInput from '../../components/AmountInput'
import Icon from '../../components/Icon'
import PageHeader from '../../components/PageHeader'
import Sheet from '../../components/Sheet'
import { useToast } from '../../components/Toast'

const SINGLE = ['cash', 'gcash', 'maya', 'maribank', 'gotyme', 'atome'] // one each; banks and "other" can repeat

/** Add, rename, update the balance of, archive and restore accounts. */
export default function Accounts() {
  const { t } = useTranslation()
  const { currency, language } = usePrefs()
  const toast = useToast()
  const wallets = useLiveQuery(() => db.wallets.orderBy('sort').toArray(), [])
  const transactions = useLiveQuery(() => db.transactions.toArray(), [])
  const [sheet, setSheet] = useState(null) // { mode: 'add' } | { mode: 'edit', wallet }
  const [kind, setKind] = useState('gcash')
  const [name, setName] = useState('')
  const [balance, setBalance] = useState('')
  const [error, setError] = useState('')

  if (!wallets || !transactions) return null

  const money = (n) => formatMoney(n, currency, language)
  const balances = walletBalances(wallets, transactions)
  const active = wallets.filter((w) => !w.archived)
  const archived = wallets.filter((w) => w.archived)
  const taken = new Set(active.map((w) => w.kind))
  const needsName = (k) => k === 'bank' || k === 'other'

  function openAdd() {
    const first = ACCOUNT_PRESETS.find((p) => !p.hidden && (!SINGLE.includes(p.kind) || !taken.has(p.kind)))
    setKind(first.kind)
    setName(first.name ?? '')
    setBalance('')
    setError('')
    setSheet({ mode: 'add' })
  }
  function openEdit(wallet) {
    setName(wallet.name ?? '')
    setBalance(toInputValue(balances.get(wallet.id) ?? 0))
    setError('')
    setSheet({ mode: 'edit', wallet })
  }
  const close = () => setSheet(null)

  function choose(p) {
    setKind(p.kind)
    setName(p.name ?? '')
    setError('')
  }

  async function save() {
    const editing = sheet.mode === 'edit'
    const k = editing ? sheet.wallet.kind : kind
    if (needsName(k)) {
      const problem = validateAccountName(name)
      if (problem) return setError(t(problem === 'empty' ? 'accounts.nameEmpty' : 'accounts.nameLong'))
    } else if (name.trim().length > MAX_ACCOUNT_NAME) return setError(t('accounts.nameLong'))
    const cents = balance.trim() === '' ? 0 : parseAmount(balance)
    if (cents == null) return setError(t('accounts.invalid'))

    if (editing) {
      const w = sheet.wallet
      await renameAccount(w.id, name)
      await setAccountOpening(w.id, openingFor(w, balances.get(w.id) ?? 0, cents))
    } else {
      await addAccount({ kind, name, balance: cents })
    }
    toast.show({ message: t('accounts.saved') })
    close()
  }

  async function archive() {
    await setAccountArchived(sheet.wallet.id, true)
    close()
  }

  const editing = sheet?.mode === 'edit'
  const editKind = editing ? sheet.wallet.kind : kind

  return (
    <div className="page-enter">
      <PageHeader title={t('accounts.title')} sub={t('accounts.sub')} back />

      <div className="group">
        {active.map((w) => (
          <button className="row" key={w.id} onClick={() => openEdit(w)}>
            <AccountGlyph kind={w.kind} size={40} />
            <span className="grow">
              <span className="title block">{accountName(w, t)}</span>
              <span className="hint">{t(`accounts.kindHint.${w.kind}`)}</span>
            </span>
            <span className="num fw-bold">{money(balances.get(w.id) ?? 0)}</span>
          </button>
        ))}
      </div>

      <button className="btn block mt-20" onClick={openAdd}>
        {t('accounts.add')}
      </button>

      {archived.length > 0 && (
        <>
          <div className="label section-title">{t('accounts.archived')}</div>
          <div className="group">
            {archived.map((w) => (
              <div className="row" key={w.id}>
                <AccountGlyph kind={w.kind} size={36} />
                <span className="grow title">{accountName(w, t)}</span>
                <button className="link-btn" onClick={() => setAccountArchived(w.id, false)}>
                  {t('accounts.restore')}
                </button>
              </div>
            ))}
          </div>
        </>
      )}

      {sheet && (
        <Sheet title={t(editing ? 'accounts.editTitle' : 'accounts.addTitle')} onClose={close}>
          {!editing && (
            <>
              <div className="label">{t('accounts.kindsTitle')}</div>
              <div className="kind-grid">
                {ACCOUNT_PRESETS.filter((p) => !p.hidden).map((p) => {
                  const used = SINGLE.includes(p.kind) && taken.has(p.kind)
                  return (
                    <button
                      key={p.kind}
                      className="cat"
                      aria-pressed={kind === p.kind}
                      disabled={used}
                      onClick={() => choose(p)}
                    >
                      <AccountGlyph kind={p.kind} size={36} />
                      <span className="cat-name">{p.name ?? t(`accounts.kinds.${p.kind}`)}</span>
                      {used && <span className="cat-note">{t('accounts.used')}</span>}
                    </button>
                  )
                })}
              </div>
            </>
          )}

          <div className="label mt-18">{t('accounts.name')}</div>
          <input
            className="field"
            value={name}
            maxLength={MAX_ACCOUNT_NAME}
            placeholder={needsName(editKind) ? t('accounts.namePlaceholder') : t(`accounts.kinds.${editKind}`)}
            onChange={(e) => { setName(e.target.value); setError('') }}
            aria-label={t('accounts.name')}
          />

          <div className="label mt-18">{t('accounts.balance')}</div>
          <AmountInput
            value={balance}
            onChange={(v) => { setBalance(v); setError('') }}
            symbol={currencySymbol(currency, language)}
            ariaLabel={t('accounts.balance')}
            onEnter={save}
          />
          <div className="hint mt-6">{t('accounts.balanceHelp')}</div>
          {error && <div className="field-error">{error}</div>}

          <button className="btn block mt-20" onClick={save}>
            {t('entry.save')}
          </button>
          {editing && (
            <div className="mt-12 text-center">
              {active.length > 1 ? (
                <>
                  <button className="link-btn danger" onClick={archive}>{t('accounts.archive')}</button>
                  <div className="hint mt-4">{t('accounts.archiveNote')}</div>
                </>
              ) : (
                <div className="hint">{t('accounts.onlyOne')}</div>
              )}
            </div>
          )}
        </Sheet>
      )}
    </div>
  )
}
