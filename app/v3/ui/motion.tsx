'use client'

import { forwardRef, type RefObject, useEffect, useRef, useState } from 'react'
import { cx } from './base'

/** Runs before first paint. Hidden start states exist only while `pv-motion` is on the page, so a reader with no
 *  script, with reduced motion, or in the PDF always gets the finished picture. If the app never wakes up, the
 *  timer puts everything back. */
export const MOTION_BOOT = `(function(){try{var h=document.documentElement,q=location.search;if(/[?&]pdf=1/.test(q))return;if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;h.classList.add('pv-motion');setTimeout(function(){if(!window.__pv)h.classList.remove('pv-motion')},5000)}catch(e){}})()`

export const hasMotion = () => typeof document !== 'undefined' && document.documentElement.classList.contains('pv-motion')

/** Marks each screen once it is really in view; the stylesheet does the rest. */
export function MotionRoot() {
  useEffect(() => {
    ;(window as unknown as { __pv?: number }).__pv = 1
    const screens = Array.from(document.querySelectorAll<HTMLElement>('[data-screen]'))
    if (!hasMotion() || !('IntersectionObserver' in window)) {
      document.documentElement.classList.remove('pv-motion')
      screens.forEach((s) => s.setAttribute('data-in', ''))
      return
    }
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (!e.isIntersecting) return
          e.target.setAttribute('data-in', '')
          io.unobserve(e.target)
        }),
      { rootMargin: '0px 0px -22% 0px', threshold: 0.02 },
    )
    screens.forEach((s) => io.observe(s))
    return () => io.disconnect()
  }, [])
  return null
}

/** True once the element has been on screen. Starts true when nothing should move. The margin stays small: on a
 *  presented screen nothing scrolls, so a figure near the bottom edge would otherwise wait at zero for good. */
export function useSeen<T extends Element>(margin = '-3%') {
  const ref = useRef<T>(null)
  const [seen, setSeen] = useState(false)
  const [still, setStill] = useState(true)
  useEffect(() => {
    const node = ref.current
    if (!node || !hasMotion()) {
      setSeen(true)
      return
    }
    setStill(false)
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return
        setSeen(true)
        io.disconnect()
      },
      { rootMargin: `0px 0px ${margin} 0px`, threshold: 0.05 },
    )
    io.observe(node)
    return () => io.disconnect()
  }, [margin])
  return { ref, seen, still }
}

/** Tells a scene where the pointer is, from -1 to 1 each way, so it can lean a little toward it. */
export function useLean(scene: RefObject<HTMLElement>) {
  useEffect(() => {
    const node = scene.current
    if (!node || !hasMotion() || !window.matchMedia('(hover: hover) and (min-width: 1024px)').matches) return
    let raf = 0
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        node.style.setProperty('--px', ((e.clientX / window.innerWidth - 0.5) * 2).toFixed(3))
        node.style.setProperty('--py', ((e.clientY / window.innerHeight - 0.5) * 2).toFixed(3))
      })
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => {
      window.removeEventListener('pointermove', move)
      cancelAnimationFrame(raf)
    }
  }, [scene])
}

/** Exhibits that turn by themselves do so only on a wide screen. On a phone they would push the page around. */
export function useWide() {
  const [wide, setWide] = useState(false)
  useEffect(() => {
    const q = window.matchMedia('(min-width: 1024px)')
    const read = () => setWide(q.matches)
    read()
    q.addEventListener('change', read)
    return () => q.removeEventListener('change', read)
  }, [])
  return wide
}

/** The number on its way, drawn over the number it ends on. That one holds the room, so nothing beside it moves. */
const Climb = forwardRef<HTMLSpanElement, { now: string; end: string; className?: string }>(function Climb({ now, end, className }, ref) {
  return (
    <span ref={ref} className={cx(className, now !== end && 'is-climbing') || undefined}>
      <span aria-hidden>{now}</span>
      <span className="pv-sr">{end}</span>
    </span>
  )
})

/** A figure a reader can change: it glides to each new value, and climbs from zero the first time it is seen. */
export function Glide({ value, format, className }: { value: number; format: (n: number) => string; className?: string }) {
  const { ref, seen, still } = useSeen<HTMLSpanElement>()
  const [shown, setShown] = useState(value)
  const at = useRef(value)
  const met = useRef(false)
  useEffect(() => {
    if (still || !seen) {
      at.current = still ? value : 0
      setShown(at.current)
      return
    }
    const from = at.current
    const ms = met.current ? 300 : 1200
    let raf = 0
    const t0 = performance.now()
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / ms)
      at.current = p === 1 ? value : from + (value - from) * (1 - Math.pow(1 - p, 3))
      setShown(at.current)
      if (p < 1) raf = requestAnimationFrame(step)
      else met.current = true
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [value, seen, still])
  return <Climb ref={ref} now={format(shown)} end={format(value)} className={className} />
}

/** Counts up to the number already printed by the server. Text around the digits ("$", "K", "+") stays put, and so does a range
 *  like "3 to 4x", which would claim "2 to 4x" on its way up. */
export function Count({ value, className }: { value: string; className?: string }) {
  const { ref, seen, still } = useSeen<HTMLSpanElement>()
  const [shown, setShown] = useState(value)
  const m = value.match(/^([^\d]*)([\d,]+(?:\.\d+)?)([^\d]*)$/)
  const target = m ? Number(m[2].replace(/,/g, '')) : NaN
  const places = m?.[2].split('.')[1]?.length ?? 0
  useEffect(() => {
    if (!m || still || Number.isNaN(target)) {
      setShown(value)
      return
    }
    const print = (n: number) => `${m[1]}${n.toLocaleString('en-US', { minimumFractionDigits: places, maximumFractionDigits: places })}${m[3]}`
    if (!seen) {
      setShown(print(0))
      return
    }
    let raf = 0
    const t0 = performance.now()
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / 1100)
      setShown(p === 1 ? value : print(target * (1 - Math.pow(1 - p, 4))))
      if (p < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seen, still, value])
  return <Climb ref={ref} now={shown} end={value} className={className} />
}
