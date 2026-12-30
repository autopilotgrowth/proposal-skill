'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import type { Cover, Logo } from '../types'
import { schedule, tileNames, weeksFor } from '../lib/calendar'
import { cx, LogoMark, Tick, vars, Whole } from '../ui/base'
import { hasMotion, useLean } from '../ui/motion'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
const TIMES = ['9:30', '10:00', '10:30', '11:00', '1:30', '2:00', '2:30', '3:30']

/** The promise as an object: a calendar that fills with exactly the number of calls being guaranteed. */
export function Calendar({ data, company, logo }: { data: NonNullable<Cover['calendar']>; company: string; logo?: Logo }) {
  const weeks = weeksFor(data.days)
  const slots = useMemo(() => schedule(data.calls, data.days, data.labels, company.length), [data, company])
  const total = slots.length
  const [lit, setLit] = useState(total)
  const [live, setLive] = useState(false)
  const scene = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!hasMotion()) return
    setLive(true)
    setLit(0)
    let n = 0
    let timer: ReturnType<typeof setTimeout>
    const next = () => {
      n += 1
      setLit(n)
      if (n < total) timer = setTimeout(next, n < 4 ? 360 : Math.max(80, 5000 / total))
    }
    timer = setTimeout(next, 1100)
    return () => clearTimeout(timer)
  }, [total])

  useLean(scene)

  /* One company books one call: names are spread out and used once, and the other tiles carry a kind or a time. */
  const every = Math.max(1, Math.floor(total / Math.max(1, data.names.length)))
  const kinds = tileNames(data.labels)
  const say = (s: (typeof slots)[number]) =>
    (s.order % every === 0 && data.names[s.order / every]) || kinds[s.label] || TIMES[(s.order * 3 + 2) % TIMES.length]

  const at = Math.max(0, lit - 1)
  /* The card opens one of the calls: it waits for a tile of the same kind to light, then stays long enough to read. */
  const cards = useMemo(() => {
    const events = data.events.length ? data.events.slice(0, 3) : [{ name: 'A buyer who fits', sub: 'Decision maker, confirmed' }]
    return events.map((event, i) => {
      const from = Math.round((i * total) / events.length)
      const about = `${event.name} ${event.sub}`.toLowerCase()
      const hit = slots.findIndex((s) => s.order >= from && data.labels[s.label] && about.includes(data.labels[s.label].name.toLowerCase()))
      return { ...event, slot: slots[hit < 0 ? from : hit] }
    })
  }, [data.events, data.labels, slots, total])
  const card = lit > 0 ? [...cards].reverse().find((c) => c.slot.order <= at) : undefined

  return (
    <div className={cx('pv-cal', live && 'is-live', live && lit === total && 'is-full')} ref={scene} aria-hidden>
      <div className="pv-cal-glow" />
      <div className="pv-cal-board">
        <div className="pv-cal-top">
          <span className="pv-cal-count">
            <b>{lit}</b> of {total} {data.unit}
          </span>
          {logo ? <LogoMark logo={logo} name={company} height={25} fit="area" /> : <span className="pv-cal-name">{company}</span>}
        </div>
        <div className="pv-cal-days">
          <span />
          {DAYS.map((d) => (
            <span key={d}>{d}</span>
          ))}
        </div>
        <div className="pv-cal-weeks" style={vars({ '--weeks': weeks })}>
          {Array.from({ length: weeks }, (_, w) => (
            <div className="pv-cal-week" key={w}>
              <span className="pv-cal-wk">{w + 1}</span>
              {DAYS.map((d, i) => (
                <div className="pv-cal-cell" key={d}>
                  {slots
                    .filter((s) => s.week === w && s.day === i)
                    .map((s) => (
                      <span key={s.order} className={cx('pv-call', s.order < lit && 'on', s.order === at && live && lit < total && 'now', s === card?.slot && 'is-open')} style={vars({ '--o': s.week + s.day })}>
                        <i>{say(s)}</i>
                      </span>
                    ))}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
      {card && (
        <div className="pv-cal-card" key={card.slot.order}>
          <div className="pv-cal-card-top">
            <span className="pv-cal-when">
              {DAYS[card.slot.day]} {TIMES[(card.slot.order * 3 + 2) % TIMES.length]}
            </span>
            <span>Example</span>
          </div>
          <strong>
            <Whole text={card.name} />
          </strong>
          {card.sub && <span className="pv-cal-sub">{card.sub}</span>}
          <span className="pv-cal-ok">
            <Tick /> Fits your rules
          </span>
        </div>
      )}
    </div>
  )
}
