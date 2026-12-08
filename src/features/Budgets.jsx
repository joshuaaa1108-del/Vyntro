import { useLayoutEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { db } from '../db/db'
import { currentMonth } from '../lib/balances'
import { OVERALL, budgetLines, effectiveLimit } from '../lib/budgets'
import { setBudget } from '../lib/budgetStore'
import { categoryName } from '../lib/categories'
import { CategoryGlyph } from '../lib/categoryIcons'
import { currencySymbol, formatMoney, parseAmount, toInputValue } from '../lib/money'
import { usePrefs } from '../lib/prefs'
import AmountInput from '../components/AmountInput'
import EmptyState from '../components/EmptyState'
import PageHeader from '../components/PageHeader'
import Sheet from '../components/Sheet'
import { dur, gsap } from '../lib/motion'

function Bar({ ratio, status }) {
  const fill = useRef(null)
  // grows from empty the first time it appears; later changes ease with the CSS width transition
  useLayoutEffect(() => {
    const tween = gsap.from(fill.current, { scaleX: 0, transformOrigin: '0 50%', duration: dur(0.8), ease: 'power3.out', clearProps: 'transform' })
    return () => tween.kill()
  }, [])
  return (
    <div className={`bar ${status}`} role="progressbar" aria-valuenow={Math.round(ratio * 100)} aria-valuemin={0} aria-valuemax={100}>
      <span ref={fill} style={{ width: `${Math.min(ratio, 1) * 100}%` }} />
    </div>
  )
}

export default function Budgets() {
  const { t } = useTranslation()
  const { currency, language } = usePrefs()
  const month = currentMonth()
  const budgets = useLiveQuery(() => db.budgets.toArray(), [])
  const transactions = useLiveQuery(() => db.transactions.toArray(), [])
  const categories = useLiveQuery(() => db.categories.toArray(), [])
  const [editing, setEditing] = useState(null) // { categoryId } while the sheet is open
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const [pickId, setPickId] = useState(null)

  if (!budgets || !transactions || !categories) return null

  const money = (n) => formatMoney(n, currency, language)
  const byId = new Map(categories.map((c) => [c.id, c]))
  const lines = budgetLines(budgets, transactions, month)
  const overall = lines.find((l) => l.categoryId === OVERALL)
  const rest = lines.filter((l) => l.categoryId !== OVERALL)
  const used = new Set(lines.map((l) => l.categoryId))
  const free = categories.filter((c) => c.kind === 'expense' && !c.archived && !used.has(c.id))

  function open(categoryId) {
    const limit = effectiveLimit(budgets, categoryId, month)
    setValue(limit ? toInputValue(limit) : '')
    setPickId(categoryId === 'new' ? (free[0]?.id ?? null) : categoryId)
    setEditing({ categoryId })
    setError('')
  }
  const close = () => setEditing(null)

  async function save() {
    const cents = parseAmount(value)
    if (!cents) return setError(t('budgets.invalid'))
    await setBudget(editing.categoryId === 'new' ? pickId : editing.categoryId, month, cents)
    close()
  }
  async function remove() {
    await setBudget(editing.categoryId, month, 0)
    close()
  }

  const label = (id) => (id === OVERALL ? t('budgets.overall') : categoryName(byId.get(id), t))
  const statusText = (l) =>
    l.left >= 0
      ? t('budgets.left', { amount: money(l.left) })
      : t('budgets.over', { amount: money(-l.left) })

  return (
    <div className="page-enter">
      <PageHeader
        title={t('budgets.title')}
        sub={new Intl.DateTimeFormat(language === 'fil' ? 'fil-PH' : 'en-PH', { month: 'long', year: 'numeric' }).format(new Date())}
      />

      {lines.length === 0 ? (
        <EmptyState ghost title={t('budgets.emptyTitle')} body={t('budgets.emptyBody')} />
      ) : (
        <>
          {overall && (
            <button className="budget-hero" onClick={() => open(OVERALL)}>
              <span className="label">{t('budgets.overall')}</span>
              <span className={`num hero-left ${overall.status}`}>{statusText(overall)}</span>
              <Bar ratio={overall.ratio} status={overall.status} />
              <span className="hint num">
                {money(overall.spent)} / {money(overall.limit)}
              </span>
            </button>
          )}
          {rest.length > 0 && (
            <div className="group mt-20">
              {rest.map((l) => {
                const c = byId.get(l.categoryId)
                return (
                  <button key={l.categoryId} className="row budget-row" onClick={() => open(l.categoryId)}>
                    <span className="glyph" style={{ '--c': c?.color }}>
                      <CategoryGlyph icon={c?.icon} />
                    </span>
                    <span className="grow">
                      <span className="title block">{label(l.categoryId)}</span>
                      <Bar ratio={l.ratio} status={l.status} />
                      <span className={`hint num status-${l.status}`}>
                        {statusText(l)} · {money(l.spent)} / {money(l.limit)}
                      </span>
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </>
      )}

      <div className="mt-20 stack-10">
        {!overall && (
          <button className="btn quiet block" onClick={() => open(OVERALL)}>
            {t('budgets.addOverall')}
          </button>
        )}
        {free.length > 0 && (
          <button className="btn block" onClick={() => open('new')}>
            {t('budgets.addCategory')}
          </button>
        )}
      </div>

      {editing && (
        <Sheet
          title={
            editing.categoryId === 'new' ? t('budgets.addCategory') : t('budgets.editTitle', { name: label(editing.categoryId) })
          }
          onClose={close}
        >
          {editing.categoryId === 'new' && (
            <>
              <div className="label">{t('entry.category')}</div>
              <div className="cat-grid mb-20">
                {free.map((c) => (
                  <button key={c.id} className="cat" aria-pressed={pickId === c.id} onClick={() => setPickId(c.id)}>
                    <span className="glyph" style={{ '--c': c.color }}>
                      <CategoryGlyph icon={c.icon} size={20} />
                    </span>
                    <span className="cat-name">{categoryName(c, t)}</span>
                  </button>
                ))}
              </div>
            </>
          )}
          <div className="label">{t('budgets.monthlyLimit')}</div>
          <AmountInput
            value={value}
            onChange={(v) => { setValue(v); setError('') }}
            symbol={currencySymbol(currency, language)}
            autoFocus
            ariaLabel={t('budgets.monthlyLimit')}
            onEnter={save}
          />
          {error && <div className="field-error">{error}</div>}
          <button className="btn block mt-20" onClick={save}>
            {t('entry.save')}
          </button>
          {editing.categoryId !== 'new' && (
            <div className="mt-12 text-center">
              <button className="link-btn danger" onClick={remove}>{t('budgets.remove')}</button>
            </div>
          )}
        </Sheet>
      )}
    </div>
  )
}
