import { useEffect, useRef } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Icon from './Icon'
import { gsap, reduced } from '../lib/motion'

function Tab({ to, icon, label, end, onActiveTap }) {
  const onClick = (e) => {
    // Tapping the tab you are already on: don't navigate, run the "back to top" moment instead.
    if (e.currentTarget.classList.contains('active')) {
      e.preventDefault()
      onActiveTap(e.currentTarget)
    }
  }
  return (
    <NavLink to={to} end={end} onClick={onClick} className={({ isActive }) => `tab${isActive ? ' active' : ''}`}>
      <span className="tab-icon">
        <span className="ti base">
          <Icon name={icon} size={21} />
        </span>
        <span className="ti arrow">
          <Icon name="up" size={21} strokeWidth={2.4} />
        </span>
      </span>
      <span>{label}</span>
    </NavLink>
  )
}

/**
 * Tapping the active tab: its icon turns into an up arrow, the screen glides to the top,
 * then an "Updating" pill flashes and the icon turns back.
 */
function playBackToTop(link, pill, handle) {
  const base = link.querySelector('.ti.base')
  const arrow = link.querySelector('.ti.arrow')
  const ring = pill.querySelector('.ring')
  const finish = () => {
    gsap.killTweensOf([base, arrow, pill, ring])
    gsap.set([base, arrow, pill, ring], { clearProps: 'all' })
    handle.tl = null
    handle.stop = null
  }
  const startY = window.scrollY

  if (reduced()) {
    window.scrollTo(0, 0)
    handle.tl = gsap.timeline({ onComplete: finish }).set(pill, { autoAlpha: 1 }).set(pill, { autoAlpha: 0 }, '+=1.1')
    handle.stop = finish
    return
  }

  const pos = { y: startY }
  const distance = Math.min(0.35 + startY / 3200, 0.9)
  const tl = gsap.timeline({ onComplete: finish })
  handle.tl = tl
  handle.stop = finish

  // 1. the icon becomes an up arrow
  tl.to(base, { scale: 0.4, rotation: -90, autoAlpha: 0, duration: 0.18, ease: 'power2.in' }, 0)
    .fromTo(arrow, { scale: 0.4, y: 8, autoAlpha: 0 }, { scale: 1, y: 0, autoAlpha: 1, duration: 0.3, ease: 'back.out(2.2)' }, 0.08)

  // 2. the screen glides to the top (stops if the person grabs the screen)
  const stopOnTouch = () => scroll.kill()
  const scroll = gsap.to(pos, {
    y: 0,
    duration: startY > 2 ? distance : 0.01,
    delay: 0.1,
    ease: 'power3.inOut',
    onUpdate: () => window.scrollTo(0, pos.y),
    onComplete: () => {
      window.removeEventListener('touchstart', stopOnTouch)
      window.removeEventListener('wheel', stopOnTouch)
    },
  })
  window.addEventListener('touchstart', stopOnTouch, { passive: true })
  window.addEventListener('wheel', stopOnTouch, { passive: true })
  tl.add(scroll, 0)

  // 3. then the Updating pill flashes
  tl.add('arrived', startY > 2 ? 0.1 + distance : 0.2)
    .fromTo(pill, { autoAlpha: 0, y: -14, scale: 0.9 }, { autoAlpha: 1, y: 0, scale: 1, duration: 0.3, ease: 'back.out(1.8)' }, 'arrived')
    .fromTo(ring, { rotation: 0 }, { rotation: 360, duration: 0.6, ease: 'none', repeat: 1 }, 'arrived')
    .to(pill, { autoAlpha: 0, y: -10, duration: 0.25, ease: 'power2.in' }, 'arrived+=1')

  // 4. the arrow turns back into the tab's icon
  tl.to(arrow, { scale: 0.4, y: -6, autoAlpha: 0, duration: 0.2, ease: 'power2.in' }, '<')
    .to(base, { scale: 1, rotation: 0, autoAlpha: 1, duration: 0.3, ease: 'back.out(2)' }, '<0.05')
}

export default function BottomNav() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const pill = useRef(null)
  const handle = useRef({ tl: null, stop: null })

  const onActiveTap = (link) => {
    if (handle.current.tl) return // already playing
    playBackToTop(link, pill.current, handle.current)
  }

  // Going to another screen (or leaving) cancels whatever is playing and resets the icons.
  useEffect(() => () => handle.current.stop?.(), [pathname])

  return (
    <>
      <nav className="nav" aria-label="Main">
        <div className="nav-inner">
          <Tab to="/" end icon="home" label={t('nav.home')} onActiveTap={onActiveTap} />
          <Tab to="/transactions" icon="list" label={t('nav.transactions')} onActiveTap={onActiveTap} />
          <Link to="/add" className="add" aria-label={t('nav.add')}>
            <Icon name="plus" size={24} strokeWidth={2.4} />
          </Link>
          <Tab to="/budgets" icon="target" label={t('nav.budgets')} onActiveTap={onActiveTap} />
          <Tab to="/summary" icon="chart" label={t('nav.summary')} onActiveTap={onActiveTap} />
        </div>
      </nav>
      {/* outside the nav on purpose: the nav's blur would otherwise pin this pill inside the bar */}
      <div className="updating-pill" ref={pill} role="status" aria-live="polite">
        <span className="ring" aria-hidden="true" />
        {t('nav.updating')}
      </div>
    </>
  )
}
