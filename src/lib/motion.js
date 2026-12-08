/*
  Shared motion for the whole app, built on GSAP.
  One place for the feel: the same ease and similar durations everywhere, and everything
  becomes instant when the phone asks for reduced motion.
*/
import { gsap } from 'gsap'

gsap.defaults({ ease: 'power3.out' })
gsap.config({ nullTargetWarn: false })

export { gsap }

export const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
/** A duration in seconds, or 0 when the person prefers reduced motion. */
export const dur = (seconds) => (reduced() ? 0 : seconds)

const CHILDREN =
  ':scope > .section, :scope > .group, :scope > .day, :scope > .stat-row, :scope > .month-switch, :scope > .chips, ' +
  ':scope > .alert-banner, :scope > .hero-card, :scope > .budget-hero, :scope > .howto-hero, :scope > .options, ' +
  ':scope > .cat-grid, :scope > .cat-list, :scope > .empty'

/** A screen arrives: it fades up, then its blocks follow one after another. */
export function enterPage(el) {
  if (reduced() || !el) return
  gsap.fromTo(el, { opacity: 0, y: 8 }, { opacity: 1, y: 0, duration: 0.32, clearProps: 'opacity,transform' })
  const blocks = [...el.querySelectorAll(CHILDREN)].slice(0, 10)
  if (blocks.length) {
    gsap.fromTo(
      blocks,
      { opacity: 0, y: 16 },
      { opacity: 1, y: 0, duration: 0.45, stagger: 0.055, delay: 0.04, clearProps: 'opacity,transform' },
    )
  }
}

/**
 * Animates every screen the moment it appears inside `host` (a direct child with class "page-enter").
 * Screens mount at different times (they wait for their data), so this watches for them.
 */
export function watchPages(host) {
  const run = (node) => node.nodeType === 1 && node.classList.contains('page-enter') && enterPage(node)
  host.childNodes.forEach(run)
  const observer = new MutationObserver((records) => records.forEach((r) => r.addedNodes.forEach(run)))
  observer.observe(host, { childList: true })
  return () => observer.disconnect()
}
