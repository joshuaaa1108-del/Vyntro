import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { dur, gsap } from './lib/motion'
import { registerSW } from 'virtual:pwa-register'
import { initI18n } from './i18n'
import { ensureDefaultWallet } from './db/db'
import { loadPrefs, PrefsProvider } from './lib/prefs'
import App from './App'
import './styles/tokens.css'
import './styles/base.css'

const prefs = loadPrefs()
initI18n(prefs.language)
const ready = ensureDefaultWallet() // the single wallet behind the overall balance

// Keeps the app up to date in the background and enables offline use.
registerSW({ immediate: true })

// Hide the splash once the app is ready, but never flash it away: show it at least MIN_SPLASH_MS.
const MIN_SPLASH_MS = 4200
function hideSplash() {
  const splash = document.getElementById('splash')
  if (!splash) return
  const wait = Math.max(0, MIN_SPLASH_MS - performance.now())
  setTimeout(() => {
    // the splash itself is plain CSS (it must play before any script loads); only its exit is GSAP
    splash.style.pointerEvents = 'none'
    splash.style.transition = 'none'
    gsap.to(splash, { opacity: 0, duration: dur(0.5), ease: 'power2.inOut', onComplete: () => splash.remove() })
  }, wait)
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <PrefsProvider initial={prefs}>
      <App />
    </PrefsProvider>
  </StrictMode>,
)

// Ask the browser not to clear our data when the phone runs low on space. It decides on its own
// (installed apps are usually granted it); nothing is shown to the user and failure is harmless.
navigator.storage?.persist?.().catch(() => {})

ready.catch(() => {}).finally(hideSplash)
