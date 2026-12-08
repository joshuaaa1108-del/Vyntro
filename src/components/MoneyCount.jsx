import { useLayoutEffect, useRef } from 'react'
import { formatMoney } from '../lib/money'
import { dur, gsap } from '../lib/motion'

const text = (v, currency, language) => `${v < 0 ? '−' : ''}${formatMoney(Math.abs(v), currency, language)}`

/**
 * An amount in centavos that counts up from where it was to where it is now.
 * The first time it counts up from zero. Negative amounts keep their minus sign.
 */
export default function MoneyCount({ value, currency, language, duration = 0.9 }) {
  const el = useRef(null)
  const shown = useRef(0)

  useLayoutEffect(() => {
    const node = el.current
    const from = shown.current
    if (reduced0(duration) || from === value) {
      shown.current = value
      node.textContent = text(value, currency, language)
      return
    }
    const o = { v: from }
    const tween = gsap.to(o, {
      v: value,
      duration: dur(duration),
      ease: 'power2.out',
      onUpdate: () => {
        shown.current = o.v
        node.textContent = text(Math.round(o.v), currency, language)
      },
      onComplete: () => {
        shown.current = value
        node.textContent = text(value, currency, language)
      },
    })
    return () => tween.kill()
  }, [value, currency, language, duration])

  return <span ref={el}>{text(value, currency, language)}</span>
}

const reduced0 = (d) => d === 0 || dur(d) === 0
