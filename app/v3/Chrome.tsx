'use client'

import { useCallback, useEffect, useState } from 'react'
import { BRAND } from '@/brand'
import type { Logo } from './types'
import { cx, LogoMark, Mark } from './ui/base'

/** An open recording keeps the keys: Space pauses it, and Escape closes it without ending the call view. */
const playing = () => document.querySelector('dialog[open]')

/** Top bar, reading position, and the presenter's keys. */
export function Chrome({
  links,
  forName,
  client,
  logo,
  present: startPresenting = false,
}: {
  /** `call` marks one that shows only while presenting. */
  links: Array<{ id: string; nav: string; call?: boolean }>
  forName: string
  client: string
  logo?: Logo
  present?: boolean
}) {
  const [active, setActive] = useState('')
  const [past, setPast] = useState(false)
  const [menu, setMenu] = useState(false)
  const [present, setPresent] = useState(false)
  const [spot, setSpot] = useState({ at: 0, of: 1 })

  /** A screen that is folded away while presenting has no height, so the keys and the dots pass over it. */
  const screens = () => Array.from(document.querySelectorAll<HTMLElement>('[data-screen]')).filter((s) => s.offsetHeight > 0)
  /** The screen whose top edge is nearest the top of the window. */
  const current = useCallback(() => {
    const all = screens()
    let best = 0
    all.forEach((s, i) => {
      if (s.getBoundingClientRect().top <= window.innerHeight * 0.4) best = i
    })
    return best
  }, [])

  const go = useCallback((i: number) => {
    const all = screens()
    const next = all[Math.max(0, Math.min(all.length - 1, i))]
    if (!next) return
    next.setAttribute('data-in', '')
    next.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' })
  }, [])

  /** On a call the menu opens what the keys pass over, so a question about the team or a client is one click away. */
  const pick = (id: string) => {
    setMenu(false)
    if (present) document.querySelectorAll(`[data-chapter="${id}"] [data-alone="aside"]`).forEach((s) => s.setAttribute('data-open', ''))
  }

  const toggle = useCallback((on: boolean) => {
    document.querySelectorAll('[data-open]').forEach((s) => s.removeAttribute('data-open'))
    setPresent(on)
    const root = document.documentElement
    root.classList.toggle('pv-present', on)
    if (on && !document.fullscreenElement) root.requestFullscreen?.().catch(() => {})
    if (!on && document.fullscreenElement) document.exitFullscreen?.().catch(() => {})
  }, [])

  useEffect(() => {
    if (startPresenting) {
      setPresent(true)
      document.documentElement.classList.add('pv-present')
    }
    return () => document.documentElement.classList.remove('pv-present')
  }, [startPresenting])

  /* A slider keeps the arrow keys once somebody drags it. On a call it lets go of them, so the next press moves the page. */
  useEffect(() => {
    if (!present) return
    const letGo = () => requestAnimationFrame(() => playing() || document.querySelector<HTMLElement>('.pv :focus')?.blur())
    window.addEventListener('pointerup', letGo)
    window.addEventListener('close', letGo, true)
    return () => {
      window.removeEventListener('pointerup', letGo)
      window.removeEventListener('close', letGo, true)
    }
  }, [present])

  useEffect(() => {
    let raf = 0
    const read = () => {
      raf = 0
      setPast(window.scrollY > window.innerHeight * 0.55)
      let on = ''
      document.querySelectorAll<HTMLElement>('[data-chapter]').forEach((c) => {
        if (c.getBoundingClientRect().top <= window.innerHeight * 0.4) on = c.dataset.chapter ?? ''
      })
      setActive(on)
      setSpot({ at: current(), of: screens().length })
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(read)
    }
    read()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [current])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (playing() || e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable) return
      if (e.key === 'p' || e.key === 'P') {
        toggle(!present)
        return
      }
      if (e.key === 'Escape' && present) {
        toggle(false)
        return
      }
      const forward = e.key === 'PageDown' || (present && (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === ' '))
      const back = e.key === 'PageUp' || (present && (e.key === 'ArrowLeft' || e.key === 'ArrowUp'))
      if (!forward && !back) return
      if (e.key === ' ' && /^(BUTTON|A|SUMMARY)$/.test(el.tagName)) return
      const at = current()
      const here = screens()[at]
      /* A stepped exhibit uses the key first, so one clicker walks the whole page. */
      const step = new CustomEvent('pv:step', { cancelable: true, detail: { by: forward ? 1 : -1 } })
      if (here && !here.dispatchEvent(step)) {
        e.preventDefault()
        return
      }
      e.preventDefault()
      go(at + (forward ? 1 : -1))
    }
    const onFull = () => {
      if (!document.fullscreenElement && present && !startPresenting) toggle(false)
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('fullscreenchange', onFull)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('fullscreenchange', onFull)
    }
  }, [current, go, present, startPresenting, toggle])

  return (
    <>
      <header className={cx('pv-bar', past && 'is-past', menu && 'is-open')}>
        <div className="pv-bar-in">
          <a className="pv-brand" href="#hero" aria-label="Back to the top">
            <Mark />
            <span>{BRAND.name}</span>
            {logo && (
              <span className="pv-brand-with">
                <LogoMark logo={logo} name={client} height={22} fit="area" />
              </span>
            )}
          </a>
          <nav aria-label="Sections" className="pv-nav">
            {links.map((l) => (
              <a key={l.id} href={`#${l.id}`} className={l.call ? 'is-call' : undefined} aria-current={active === (l.call ? 'appendix' : l.id) ? 'true' : undefined} onClick={() => pick(l.id)}>
                {l.nav}
              </a>
            ))}
          </nav>
          <div className="pv-bar-end">
            <span className="pv-for">For {forName}</span>
            <a className="pv-btn is-small" href="#close">
              Get started
            </a>
            <button type="button" className="pv-menu" aria-expanded={menu} aria-label="Sections" onClick={() => setMenu(!menu)}>
              <i />
              <i />
            </button>
          </div>
        </div>
      </header>
      <div className="pv-deck no-print" aria-hidden={!present}>
        <button type="button" onClick={() => go(current() - 1)} aria-label="Previous screen" tabIndex={present ? 0 : -1}>
          <svg viewBox="0 0 16 16">
            <path d="M10 3 5 8l5 5" />
          </svg>
        </button>
        <span className="pv-deck-dots">
          {Array.from({ length: spot.of }, (_, i) => (
            <button type="button" key={i} className={cx(i === spot.at && 'on')} onClick={() => go(i)} aria-label={`Screen ${i + 1}`} tabIndex={-1} />
          ))}
        </span>
        <button type="button" onClick={() => go(current() + 1)} aria-label="Next screen" tabIndex={present ? 0 : -1}>
          <svg viewBox="0 0 16 16">
            <path d="m6 3 5 5-5 5" />
          </svg>
        </button>
      </div>
    </>
  )
}
