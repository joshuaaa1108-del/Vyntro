import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { accountName, isLightTone, onColorOf, presetOf } from '../../lib/accounts'
import { dur, gsap } from '../../lib/motion'
import { formatMoney } from '../../lib/money'
import { usePrefs } from '../../lib/prefs'

const CARD_H = 130 // height of each card when fanned out
const FRONT_H = 272 // the stacked front card is as big as the Total funds card
const PEEK = 38 // how much of each card behind shows above the front card
const GAP = 10 // space between cards when fanned out
const STACK_MAX = 3
const SWIPE_AT = 60 // px of sideways drag that counts as a swipe

/** Where a card sits for its rank (0 = front): in the stacked pile, or fanned out as a list. */
function targetFor(rank, { expanded, slots }) {
  const layer = Math.min(rank, slots - 1)
  const hidden = !expanded && rank >= STACK_MAX
  return {
    y: expanded ? rank * (CARD_H + GAP) : (slots - 1 - layer) * PEEK,
    scale: expanded ? 1 : 1 - layer * 0.045,
    rotation: expanded || layer === 0 ? 0 : layer % 2 ? -2.5 : 2.5,
    opacity: hidden ? 0 : 1,
    height: expanded ? CARD_H : FRONT_H,
  }
}

/**
 * The user's accounts as overlapping cards in their brand tones. All the motion is GSAP.
 *  - Drag the front card sideways and let go: past the threshold it flies off and goes to the back
 *    while the others glide forward; otherwise it springs back. Vertical drags are left to the page.
 *  - A tap on the card does nothing, so an accidental touch changes nothing. "Show all" fans the stack out.
 *  - Balances are updated in Accounts (the "Manage" link); entries are added with the + button.
 * `accounts` is [{ wallet, balance }]; the first one starts in front.
 */
export default function AccountStack({ accounts }) {
  const { t } = useTranslation()
  const { currency, language } = usePrefs()
  const n = accounts.length
  const [frontId, setFrontId] = useState(null) // sticks to an account even if the order changes
  const [open, setOpen] = useState(false)
  const [flying, setFlying] = useState(null) // the card that is leaving the front: stays on top until it lands
  const stackEl = useRef(null)
  const cards = useRef(new Map()) // wallet id -> element
  const gesture = useRef(null)
  const busy = useRef(false)
  const mounted = useRef(false)
  const flyingRef = useRef(null)

  const canFan = n > 1
  const expanded = open && canFan
  const slots = Math.min(n, STACK_MAX)
  const f = Math.max(0, accounts.findIndex((a) => a.wallet.id === frontId))
  const money = (v) => formatMoney(v, currency, language)
  const key = accounts.map((a) => a.wallet.id).join(',')

  // Put every card (and the pile's height) where it belongs. Animated, except on first show.
  useLayoutEffect(() => {
    const animate = mounted.current
    mounted.current = true
    accounts.forEach(({ wallet }, i) => {
      const el = cards.current.get(wallet.id)
      if (!el || flyingRef.current === wallet.id) return
      const to = targetFor((i - f + n) % n, { expanded, slots })
      if (animate) gsap.to(el, { ...to, x: 0, duration: dur(0.55), ease: 'power3.out', overwrite: 'auto' })
      else gsap.set(el, { ...to, x: 0, transformOrigin: '50% 100%' })
    })
    const height = expanded ? n * CARD_H + (n - 1) * GAP : FRONT_H + (slots - 1) * PEEK
    if (animate) gsap.to(stackEl.current, { height, duration: dur(0.55), ease: 'power3.out', overwrite: 'auto' })
    else gsap.set(stackEl.current, { height })
  }, [f, expanded, key, slots]) // eslint-disable-line react-hooks/exhaustive-deps

  const frontEl = () => cards.current.get(accounts[f]?.wallet.id)

  // The front card leaves in the swiped direction (-1 left, 1 right) and lands at the back of the pile.
  function advance(dir) {
    if (!canFan || busy.current || expanded) return
    busy.current = true
    const id = accounts[f].wallet.id
    const el = cards.current.get(id)
    flyingRef.current = id
    setFlying(id)
    setFrontId(accounts[(f + 1) % n].wallet.id) // the others start gliding forward right away
    gsap.to(el, {
      x: dir * 460,
      rotation: dir * 12,
      opacity: 0,
      duration: dur(0.24),
      ease: 'power2.in',
      overwrite: 'auto',
      onComplete: () => {
        const to = targetFor(n - 1, { expanded: false, slots })
        gsap.set(el, { ...to, x: 0, opacity: 0 })
        gsap.to(el, { opacity: to.opacity, duration: dur(0.35), delay: 0.05 })
        flyingRef.current = null
        busy.current = false
        setFlying(null)
      },
    })
  }

  const toggle = () => canFan && setOpen((v) => !v)

  const onDown = (e) => {
    if (busy.current) return
    gesture.current = { x: e.clientX, moved: false }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const onMove = (e) => {
    const g = gesture.current
    if (!g) return
    const dx = e.clientX - g.x
    if (Math.abs(dx) > 6) g.moved = true
    const el = frontEl()
    if (g.moved && canFan && !expanded && el) gsap.set(el, { x: dx, rotation: dx / 22 })
  }
  const settle = () => {
    const el = frontEl()
    if (el) gsap.to(el, { x: 0, rotation: 0, duration: dur(0.5), ease: 'back.out(1.7)', overwrite: 'auto' })
  }
  const onUp = (e) => {
    const g = gesture.current
    gesture.current = null
    if (!g) return
    const dx = e.clientX - g.x
    if (g.moved && !expanded && Math.abs(dx) >= SWIPE_AT) advance(dx < 0 ? -1 : 1)
    else settle()
  }
  const onCancel = () => {
    gesture.current = null
    settle()
  }

  return (
    <div>
      <div
        ref={stackEl}
        className={`stack${expanded ? ' open' : ''}${canFan ? ' can-fan' : ''}`}
        tabIndex={canFan ? 0 : undefined}
        aria-label={t('home.accounts')}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onCancel}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') advance(-1)
          else if (e.key === 'ArrowRight') advance(1)
        }}
      >
        {accounts.map(({ wallet, balance }, i) => {
          const r = (i - f + n) % n // 0 = front card
          const isFront = r === 0
          const hidden = !expanded && r >= STACK_MAX
          const color = presetOf(wallet.kind).color
          const showFull = isFront || expanded
          const name = accountName(wallet, t)

          return (
            <div
              key={wallet.id}
              ref={(el) => (el ? cards.current.set(wallet.id, el) : cards.current.delete(wallet.id))}
              className={`acct-card${isLightTone(wallet.kind) ? ' light' : ''}${showFull || isFront ? '' : ' inert'}`}
              style={{
                '--c': color,
                '--shade': `${presetOf(wallet.kind).shade ?? 62}%`,
                '--on': onColorOf(wallet.kind),
                '--len': Math.max(money(balance).length, 6),
                zIndex: flying === wallet.id ? n + 1 : n - r,
              }}
              aria-hidden={hidden || undefined}
            >
              <span className={`face big${isFront && !expanded ? ' on' : ''}`}>
                <span className="top">
                  <span className="acct-name">{name}</span>
                  <span className="pill">{t(`accounts.kindHint.${wallet.kind}`)}</span>
                </span>
                <span className="bottom">
                  <span className="lab">{t('home.cardBalance')}</span>
                  <span className="acct-balance num">{money(balance)}</span>
                </span>
              </span>
              <span className={`face full${expanded ? ' on' : ''}`}>
                <span className="acct-meta">
                  <span className="acct-name">{name}</span>
                  <span className="acct-kind">{t(`accounts.kindHint.${wallet.kind}`)}</span>
                </span>
                <span className="acct-balance num">{money(balance)}</span>
              </span>
              <span className={`face strip${!isFront && !expanded ? ' on' : ''}`}>
                <span className="acct-name">{name}</span>
                <span className="acct-balance num">{money(balance)}</span>
              </span>
            </div>
          )
        })}
      </div>

      {canFan && !expanded && (
        <div className="stack-hint">{t('home.swipeHint')}</div>
      )}

      {canFan && !expanded && (
        <div className="stack-dots" aria-hidden="true">
          {accounts.map(({ wallet }, i) => (
            <i key={wallet.id} className={i === f ? 'on' : ''} />
          ))}
        </div>
      )}

      <div className="stack-foot">
        {canFan ? (
          <button type="button" className="link-btn" aria-expanded={expanded} onClick={toggle}>
            {expanded ? t('home.collapse') : t('home.showAll')}
          </button>
        ) : (
          <span />
        )}
        <Link to="/accounts" className="link-btn">
          {t('home.manage')}
        </Link>
      </div>
    </div>
  )
}
