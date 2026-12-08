import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { dur, gsap } from '../lib/motion'

/** Bottom sheet. Slides up, and slides back down when dismissed with Escape or a tap on the dimmed area. */
export default function Sheet({ title, onClose, children }) {
  const scrim = useRef(null)
  const sheet = useRef(null)
  const closing = useRef(false)

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      gsap.from(scrim.current, { opacity: 0, duration: dur(0.22) })
      gsap.from(sheet.current, { yPercent: 100, duration: dur(0.5), ease: 'power4.out', clearProps: 'transform' })
    })
    return () => ctx.revert()
  }, [])

  const dismiss = useCallback(() => {
    if (closing.current) return
    closing.current = true
    const time = dur(0.28)
    if (!time) return onClose()
    gsap.to(sheet.current, { yPercent: 100, duration: time, ease: 'power2.in' })
    gsap.to(scrim.current, { opacity: 0, duration: time, onComplete: onClose })
  }, [onClose])

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && dismiss()
    document.addEventListener('keydown', onKey)
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = previous
    }
  }, [dismiss])

  return createPortal(
    <div className="scrim" ref={scrim} onMouseDown={(e) => e.target === e.currentTarget && dismiss()}>
      <div className="sheet" ref={sheet} role="dialog" aria-modal="true" aria-label={title}>
        <div className="grabber" />
        <h2>{title}</h2>
        {children}
      </div>
    </div>,
    document.body,
  )
}
