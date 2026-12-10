import { useLayoutEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import MoneyCount from '../../components/MoneyCount'
import { dur, gsap, reduced } from '../../lib/motion'
import { formatMoney } from '../../lib/money'
import { usePrefs } from '../../lib/prefs'

const SHADOW = '0 1px 0 rgb(255 255 255 / 14%) inset, 0 10px 28px -10px rgb(10 58 134 / 55%)'
const SHADOW_UP = '0 1px 0 rgb(255 255 255 / 18%) inset, 0 18px 36px -12px rgb(10 58 134 / 65%)'
// The glare waits invisible off the left edge, crosses fast (it speeds up, never slows near the end),
// leaves the card completely, and is hidden again so nothing is ever left sitting in a corner.
const GLARE_FROM = { xPercent: -130, skewX: -18, autoAlpha: 0 }
const GLARE_GO = { xPercent: 420, skewX: -18, autoAlpha: 1 }
const SWEEP = 0.6

/**
 * The Total funds card. Its motion, all GSAP:
 *  - the numbers count up, and the half-ring gauge sweeps to its value
 *  - with a mouse: hovering lifts the card and a glare sweeps across once (fast, then hidden), then resets without animating back
 *  - on touch screens: the glare sweeps by itself every 2.5s, and pressing the card lifts it
 */
export default function HeroCard({ balance, income, expense, spentPct, accountCount, monthLabel }) {
  const { t } = useTranslation()
  const { currency, language } = usePrefs()
  const card = useRef(null)
  const used = useRef(null)
  const pct = useRef(null)
  const shown = useRef(0)
  const money = (n) => formatMoney(n, currency, language)
  const pctText = (v) => (income > 0 ? `${Math.round(v)}%` : expense > 0 ? '100%' : '0%')

  // Gauge: sweep from where it was to the new value, with the percentage following.
  useLayoutEffect(() => {
    const path = used.current
    const apply = (v) => {
      shown.current = v
      path.style.strokeDasharray = `${v} 100`
      path.style.opacity = v > 0.05 ? 1 : 0 // a round cap would show as a dot at zero
      pct.current.textContent = pctText(v)
    }
    if (reduced()) return apply(spentPct)
    const o = { v: shown.current }
    const tween = gsap.to(o, { v: spentPct, duration: 1.1, ease: 'power3.out', onUpdate: () => apply(o.v) })
    return () => tween.kill()
  }, [spentPct]) // eslint-disable-line react-hooks/exhaustive-deps

  // Hover and touch behavior.
  useLayoutEffect(() => {
    const el = card.current
    const glare = el.querySelector('.glare')
    gsap.set(glare, GLARE_FROM)
    if (reduced()) return
    const mm = gsap.matchMedia()
    const lift = (up) =>
      gsap.to(el, { y: up ? -4 : 0, boxShadow: up ? SHADOW_UP : SHADOW, duration: 0.3, ease: 'power2.out', overwrite: 'auto' })

    mm.add('(hover: hover)', () => {
      const enter = () => {
        lift(true)
        gsap.killTweensOf(glare)
        gsap.fromTo(glare, { ...GLARE_FROM, autoAlpha: 1 }, { ...GLARE_GO, duration: SWEEP, ease: 'power1.in', onComplete: () => gsap.set(glare, GLARE_FROM) })
      }
      const leave = () => {
        lift(false)
        gsap.killTweensOf(glare)
        gsap.set(glare, GLARE_FROM) // the glare resets at once instead of sweeping back
      }
      el.addEventListener('pointerenter', enter)
      el.addEventListener('pointerleave', leave)
      return () => {
        el.removeEventListener('pointerenter', enter)
        el.removeEventListener('pointerleave', leave)
      }
    })

    mm.add('(hover: none)', () => {
      const loop = gsap
        .timeline({ repeat: -1 })
        .fromTo(glare, { ...GLARE_FROM, autoAlpha: 1 }, { ...GLARE_GO, duration: SWEEP, ease: 'power1.in' })
        .set(glare, GLARE_FROM)
        .to({}, { duration: 1.9 })
      const down = () => lift(true)
      const up = () => lift(false)
      el.addEventListener('pointerdown', down)
      el.addEventListener('pointerup', up)
      el.addEventListener('pointercancel', up)
      el.addEventListener('pointerleave', up)
      return () => {
        loop.kill()
        el.removeEventListener('pointerdown', down)
        el.removeEventListener('pointerup', up)
        el.removeEventListener('pointercancel', up)
        el.removeEventListener('pointerleave', up)
      }
    })
    return () => mm.revert()
  }, [])

  return (
    <div className="hero-card" ref={card} style={{ '--len': Math.max(formatMoney(balance, currency, language).length, 6) }}>
      <span className="glare" aria-hidden="true" />
      <div className="label">{t('home.balance')}</div>
      <div className={`balance num${balance < 0 ? ' negative' : ''}`}>
        <MoneyCount value={balance} currency={currency} language={language} duration={1.1} />
      </div>
      <div className="across">{t('home.acrossAccounts', { count: accountCount })}</div>
      <div className="label month">{monthLabel}</div>
      <div className="gauge" role="img" aria-label={`${t('home.income')} ${money(income)}, ${t('home.expense')} ${money(expense)}`}>
        <svg viewBox="0 0 340 128" aria-hidden="true">
          <path className="track" d="M50 118 A120 120 0 0 1 290 118" pathLength="100" />
          <path className="used" ref={used} d="M50 118 A120 120 0 0 1 290 118" pathLength="100" strokeDasharray={`${spentPct} 100`} />
        </svg>
        <div className="read">
          <div className="pct num" ref={pct}>{pctText(spentPct)}</div>
          <div className="sub">{t('home.spentOfIncome')}</div>
        </div>
      </div>
      <div className="flow-legend">
        <div className="item">
          <div className="name">
            <i className="dot dot-in" />
            {t('home.income')}
          </div>
          <div className="value num income">
            <MoneyCount value={income} currency={currency} language={language} />
          </div>
        </div>
        <div className="item">
          <div className="name">
            <i className="dot dot-out" />
            {t('home.expense')}
          </div>
          <div className="value num expense">
            <MoneyCount value={expense} currency={currency} language={language} />
          </div>
        </div>
      </div>
    </div>
  )
}
