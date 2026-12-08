import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import i18n, { detectLanguage } from '../i18n'
import { db } from '../db/db'

const KEY = 'kg.prefs'
const DEFAULTS = { theme: 'system', language: 'en', currency: 'PHP', onboarded: false }

/** Read preferences synchronously so the first paint already has the right theme and language. */
export function loadPrefs() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null')
    if (saved) return { ...DEFAULTS, ...saved }
  } catch {
    /* fall through to defaults */
  }
  return { ...DEFAULTS, language: detectLanguage() }
}

const PrefsContext = createContext(null)

export function PrefsProvider({ initial, children }) {
  const [prefs, setPrefs] = useState(initial)

  const applyToPage = useCallback((p) => {
    const root = document.documentElement
    if (p.theme === 'light' || p.theme === 'dark') root.setAttribute('data-theme', p.theme)
    else root.removeAttribute('data-theme')
    root.setAttribute('lang', p.language === 'fil' ? 'fil' : 'en')
    const dark =
      p.theme === 'dark' ||
      (p.theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', dark ? '#090B0A' : '#F1F5F2')
  }, [])

  useEffect(() => {
    applyToPage(prefs)
    if (i18n.language !== prefs.language) i18n.changeLanguage(prefs.language)
  }, [prefs, applyToPage])

  // Re-evaluate the status-bar color when the phone switches theme while we follow it.
  useEffect(() => {
    if (prefs.theme !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => applyToPage(prefs)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [prefs, applyToPage])

  const update = useCallback((patch) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch }
      try {
        localStorage.setItem(KEY, JSON.stringify(next))
      } catch {
        /* storage may be unavailable; the in-memory value still works */
      }
      // Mirror into the database so a backup carries the user's preferences.
      db.settings
        .bulkPut(Object.entries(next).map(([key, value]) => ({ key, value })))
        .catch(() => {})
      return next
    })
  }, [])

  const value = useMemo(() => ({ ...prefs, update }), [prefs, update])
  return <PrefsContext.Provider value={value}>{children}</PrefsContext.Provider>
}

export function usePrefs() {
  const ctx = useContext(PrefsContext)
  if (!ctx) throw new Error('usePrefs must be used inside PrefsProvider')
  return ctx
}
