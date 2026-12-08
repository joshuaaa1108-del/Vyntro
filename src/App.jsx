import { useEffect, useRef } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { watchPages } from './lib/motion'
import { usePrefs } from './lib/prefs'
import BottomNav from './components/BottomNav'
import HowTo from './features/HowTo'
import Dashboard from './features/Dashboard'
import EntryForm from './features/entry/EntryForm'
import Transactions from './features/Transactions'
import { ToastProvider } from './components/Toast'
import Settings from './features/Settings'
import Categories from './features/categories/Categories'
import Onboarding from './features/onboarding/Onboarding'
import Accounts from './features/accounts/Accounts'
import Budgets from './features/Budgets'
import Summary from './features/Summary'

// The bottom bar shows on the four main tabs only; add, settings and categories are full screens.
const NAV_ROUTES = ['/', '/transactions', '/budgets', '/summary']

function Shell() {
  const { pathname } = useLocation()
  const { onboarded } = usePrefs()
  const showNav = onboarded && NAV_ROUTES.includes(pathname)
  const main = useRef(null)
  useEffect(() => watchPages(main.current), [])

  return (
    <>
      <main className={`app${showNav ? '' : ' no-nav'}`} ref={main}>
        {onboarded ? (
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/transactions" element={<Transactions />} />
            <Route path="/budgets" element={<Budgets />} />
            <Route path="/summary" element={<Summary />} />
            <Route path="/add" element={<EntryForm />} />
            <Route path="/accounts" element={<Accounts />} />
            <Route path="/transactions/:id" element={<EntryForm />} />
            <Route path="/how-it-works" element={<HowTo />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/categories" element={<Categories />} />
            <Route path="*" element={<Dashboard />} />
          </Routes>
        ) : (
          <Onboarding />
        )}
      </main>
      {showNav && <BottomNav />}
    </>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <Shell />
      </ToastProvider>
    </BrowserRouter>
  )
}
