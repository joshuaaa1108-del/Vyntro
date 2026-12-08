import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { dur, gsap } from '../lib/motion'

/*
  A small message at the bottom of the screen, with an optional action (used for Undo).
    const toast = useToast()
    toast.show({ message: 'Saved' })
    toast.show({ message: 'Entry deleted', actionLabel: 'Undo', onAction: () => restore() })
*/
const ToastContext = createContext(null)
const DURATION_MS = 5000

export function ToastProvider({ children }) {
  const [toast, setToast] = useState(null)
  const timer = useRef(null)
  const el = useRef(null)

  // Slide down and fade, then remove it.
  const dismiss = useCallback(() => {
    clearTimeout(timer.current)
    const node = el.current
    if (!node || !dur(0.25)) return setToast(null)
    gsap.to(node, { opacity: 0, y: 10, duration: 0.25, ease: 'power2.in', onComplete: () => setToast(null) })
  }, [])

  // A new toast rises into place.
  useLayoutEffect(() => {
    if (!toast || !el.current) return
    gsap.set(el.current, { xPercent: -50 })
    if (dur(0.35)) gsap.fromTo(el.current, { opacity: 0, y: 16 }, { opacity: 1, y: 0, duration: 0.35, ease: 'back.out(1.5)' })
  }, [toast?.key]) // eslint-disable-line react-hooks/exhaustive-deps

  const show = useCallback((next) => {
    clearTimeout(timer.current)
    setToast({ ...next, key: Date.now() })
    timer.current = setTimeout(() => dismiss(), next.actionLabel ? DURATION_MS : 2400)
  }, [dismiss])

  useEffect(() => () => clearTimeout(timer.current), [])
  const value = useMemo(() => ({ show, dismiss }), [show, dismiss])

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toast && (
        <div className="toast" role="status" key={toast.key} ref={el}>
          <span>{toast.message}</span>
          {toast.actionLabel && (
            <button
              onClick={() => {
                toast.onAction?.()
                dismiss()
              }}
            >
              {toast.actionLabel}
            </button>
          )}
        </div>
      )}
    </ToastContext.Provider>
  )
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside ToastProvider')
  return ctx
}
