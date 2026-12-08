import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LANGUAGES } from '../../i18n'
import { db, ensureDefaultWallet } from '../../db/db'
import { MAX_ACCOUNT_NAME, presetOf } from '../../lib/accounts'
import { addAccount, setAccountOpening } from '../../lib/accountStore'
import AccountGlyph from '../../components/AccountGlyph'
import { CURRENCIES, currencySymbol, parseAmount } from '../../lib/money'
import { usePrefs } from '../../lib/prefs'
import AmountInput from '../../components/AmountInput'
import Flag from '../../components/Flag'
import { gsap, reduced } from '../../lib/motion'
import Icon from '../../components/Icon'
import Logo from '../../components/Logo'
import HowItWorks from '../../components/HowItWorks'

const STEPS = 4
// What the user can pick from. Nothing is chosen for them: the app stays neutral.
// Names only; no logos. A `bank` with no name is one the user types in (any bank).
const ACCOUNT_CHOICES = [
  { group: 'cash', items: [{ kind: 'cash' }] },
  { group: 'wallets', items: [{ kind: 'gcash' }, { kind: 'maya' }] },
  { group: 'digital', items: [{ kind: 'maribank' }, { kind: 'gotyme' }] },
  { group: 'banks', items: [] },
]
const labelOf = (pick, t) => pick.name ?? presetOf(pick.kind).name ?? t(`accounts.kinds.${pick.kind}`)

function Option({ selected, onClick, children, sub }) {
  return (
    <button className="option" aria-pressed={selected} onClick={onClick}>
      <span className="radio">{selected && <Icon name="check" size={13} strokeWidth={3} />}</span>
      {children}
      {sub && <span className="sub">{sub}</span>}
    </button>
  )
}

/**
 * First-run flow: language, currency, starting balance.
 * Language changes apply immediately so the rest of the flow is already in the right language.
 */
export default function Onboarding() {
  const { t } = useTranslation()
  const prefs = usePrefs()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [picks, setPicks] = useState([]) // [{ id, kind, name, balance }] in the order the user added them
  const [menu, setMenu] = useState(false)
  const list = useRef(null)
  const chev = useRef(null)
  const count = useRef(0)

  // The dropdown unrolls from its button.
  const panelRef = useCallback((el) => {
    if (el && !reduced()) gsap.fromTo(el, { opacity: 0, y: -10, scaleY: 0.94, transformOrigin: '50% 0' }, { opacity: 1, y: 0, scaleY: 1, duration: 0.3, clearProps: 'transform,opacity' })
  }, [])
  // The arrow turns, and a newly picked account slides in.
  useLayoutEffect(() => {
    if (chev.current) gsap.to(chev.current, { rotation: menu ? -90 : 90, duration: reduced() ? 0 : 0.25, ease: 'power2.out' })
  }, [menu, step])
  useLayoutEffect(() => {
    const row = list.current?.lastElementChild
    if (row && picks.length > count.current && !reduced()) {
      gsap.fromTo(row, { opacity: 0, y: -12, scale: 0.97 }, { opacity: 1, y: 0, scale: 1, duration: 0.4, ease: 'back.out(1.4)', clearProps: 'transform,opacity' })
    }
    count.current = picks.length
  }, [picks.length])
  const [saving, setSaving] = useState(false)

  async function finish() {
    setSaving(true)
    // The Cash account already exists (created on first launch); the others are added.
    const cash = await ensureDefaultWallet()
    for (const pick of picks) {
      const cents = parseAmount(pick.balance) ?? 0
      if (pick.kind === 'cash') await setAccountOpening(cash.id, cents)
      else await addAccount({ kind: pick.kind, name: pick.name ?? presetOf(pick.kind).name, balance: cents })
    }
    if (!picks.some((p) => p.kind === 'cash')) await db.wallets.delete(cash.id) // nothing has been recorded yet
    prefs.update({ onboarded: true })
    navigate('/', { replace: true })
  }

  const last = step === STEPS - 1
  const namesOk = picks.every((p) => p.kind !== 'bank' || (p.name ?? '').trim().length > 0)
  const taken = (item) =>
    picks.some((p) => (item.kind === 'bank' ? item.name && p.name === item.name : p.kind === item.kind))
  const add = (item) => {
    setPicks((cur) => [...cur, { id: Date.now() + Math.random(), kind: item.kind, name: item.name ?? null, custom: Boolean(item.custom), balance: '' }])
    setMenu(false)
  }
  const patch = (id, change) => setPicks((cur) => cur.map((p) => (p.id === id ? { ...p, ...change } : p)))
  const remove = (id) => setPicks((cur) => cur.filter((p) => p.id !== id))

  return (
    <div className="onboarding page-enter" key={step}>
      <Logo height={30} />
      <div className="progress" aria-hidden="true">
        {Array.from({ length: STEPS }, (_, i) => (
          <span key={i} className={i <= step ? 'done' : ''} />
        ))}
      </div>

      {step === 0 && (
        <>
          <h1>{t('onboarding.languageTitle')}</h1>
          <p className="lead">{t('onboarding.languageBody')}</p>
          <div className="options">
            {LANGUAGES.map(({ code, label }) => (
              <Option
                key={code}
                selected={prefs.language === code}
                onClick={() => prefs.update({ language: code })}
              >
                {label}
              </Option>
            ))}
          </div>
        </>
      )}

      {step === 1 && <HowItWorks />}

      {step === 2 && (
        <>
          <h1>{t('onboarding.currencyTitle')}</h1>
          <p className="lead">{t('onboarding.currencyBody')}</p>
          <div className="options">
            {CURRENCIES.map(({ code, label }) => (
              <Option
                key={code}
                selected={prefs.currency === code}
                onClick={() => prefs.update({ currency: code })}
                sub={code}
              >
                <Flag currency={code} size={30} />
                {label.replace(/\s*\(.*\)$/, '')}
              </Option>
            ))}
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <h1>{t('onboarding.accountsTitle')}</h1>
          <p className="lead">{t('onboarding.accountsBody')}</p>

          <div className="dd">
            <button type="button" className="dd-btn" aria-expanded={menu} onClick={() => setMenu((v) => !v)}>
              <span>{t('onboarding.addAccount')}</span>
              <span ref={chev} className="dd-chev">
                <Icon name="forward" size={18} />
              </span>
            </button>
            {menu && (
              <div className="dd-panel" ref={panelRef} role="listbox" aria-label={t('onboarding.addAccount')}>
                {ACCOUNT_CHOICES.map(({ group, items }) => (
                  <div key={group} className="dd-group">
                    <div className="label">{t(`onboarding.group.${group}`)}</div>
                    {items.map((item) => {
                      const used = taken(item)
                      const text = item.name ?? presetOf(item.kind).name ?? t(`accounts.kinds.${item.kind}`)
                      return (
                        <button
                          key={item.name ?? item.kind}
                          type="button"
                          role="option"
                          aria-selected={used}
                          className="dd-item"
                          disabled={used}
                          onClick={() => add(item)}
                        >
                          <AccountGlyph kind={item.kind} size={26} />
                          {text}
                          {used && <Icon name="check" size={16} className="dd-done" />}
                        </button>
                      )
                    })}
                    {group === 'banks' && (
                      <button type="button" role="option" className="dd-item" onClick={() => add({ kind: 'bank', name: '', custom: true })}>
                        <AccountGlyph kind="bank" size={26} />
                        {t('onboarding.otherBank')}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="options mt-12" ref={list}>
            {picks.map((pick) => (
              <div key={pick.id} className="acct-pick on">
                <div className="option picked">
                  <AccountGlyph kind={pick.kind} size={28} />
                  {pick.custom ? (
                    <input
                      className="bank-name"
                      value={pick.name}
                      maxLength={MAX_ACCOUNT_NAME}
                      placeholder={t('onboarding.bankName')}
                      aria-label={t('onboarding.bankName')}
                      autoFocus
                      onChange={(e) => patch(pick.id, { name: e.target.value })}
                    />
                  ) : (
                    <span>{labelOf(pick, t)}</span>
                  )}
                  <button type="button" className="icon-btn rm" aria-label={`${t('onboarding.remove')}: ${labelOf(pick, t)}`} onClick={() => remove(pick.id)}>
                    <Icon name="close" size={18} />
                  </button>
                </div>
                <AmountInput
                  compact
                  value={pick.balance}
                  onChange={(v) => patch(pick.id, { balance: v })}
                  symbol={currencySymbol(prefs.currency, prefs.language)}
                  ariaLabel={`${labelOf(pick, t)} ${t('accounts.balance')}`}
                />
              </div>
            ))}
          </div>
          {picks.length === 0 && <p className="muted">{t('onboarding.accountsNeed')}</p>}
        </>
      )}

      <div className="footer">
        <button
          className="btn block"
          disabled={saving || (last && (picks.length === 0 || !namesOk))}
          onClick={last ? finish : () => setStep(step + 1)}
        >
          {last ? t('onboarding.finish') : t('onboarding.next')}
        </button>
        {step > 0 && (
          <button className="btn quiet block" onClick={() => setStep(step - 1)}>
            {t('onboarding.back')}
          </button>
        )}
      </div>
    </div>
  )
}
