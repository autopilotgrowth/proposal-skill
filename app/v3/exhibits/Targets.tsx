'use client'

import { Fragment, useEffect, useState } from 'react'
import { flushSync } from 'react-dom'
import type { Gear, Screen, Target } from '../types'
import { Arrow, cx, vars } from '../ui/base'
import { Building } from '../ui/Building'
import { useSeen, useWide } from '../ui/motion'

type Props = Extract<Screen, { kind: 'targets' }>

/** Real names from the buyer's own market. The list turns by itself until someone touches it.
 *  On a phone the card opens under the row that was tapped. */
export function Targets({ items, more, gear }: Props) {
  const [at, setAt] = useState(0)
  const [held, setHeld] = useState(false)
  const { ref, seen, still } = useSeen<HTMLDivElement>()
  const wide = useWide()
  const turning = wide && seen && !still && !held
  useEffect(() => {
    if (!turning) return
    const t = setInterval(() => setAt((n) => (n + 1) % items.length), 3600)
    return () => clearInterval(t)
  }, [turning, items.length])
  /* The right column names the kind of buyer. Without kinds it shows a figure, if every row has one short enough to line up. */
  const tagged = items.every((x) => x.tag)
  const figures = items.every((x) => x.facts[0] && x.facts[0].value.length <= 22)
  /* Closing the card above would pull the tapped row off the screen, so the page moves with it. */
  const pick = (i: number, row: HTMLElement) => {
    const before = row.getBoundingClientRect().top
    flushSync(() => {
      setHeld(true)
      setAt(i)
    })
    window.scrollBy({ top: row.getBoundingClientRect().top - before, behavior: 'instant' })
  }
  return (
    <div className="pv-targets" ref={ref}>
      <div className="pv-target-list" data-rise>
        {items.map((x, i) => (
          <Fragment key={x.name}>
            <button
              type="button"
              aria-pressed={i === at}
              onClick={(e) => pick(i, e.currentTarget)}
              onMouseEnter={wide ? (e) => pick(i, e.currentTarget) : undefined}
              className={cx(i === at && 'on', i === at && turning && 'is-timed')}
            >
              <span className="pv-target-dot" />
              <span>
                <b>{x.name}</b>
                {x.sub && <small>{x.sub}</small>}
              </span>
              {(tagged || figures) && <span className="pv-target-fact">{tagged ? x.tag : x.facts[0].value}</span>}
            </button>
            {i === at && (
              <div className="pv-target-card is-under">
                <Card t={x} seed={i + 2} gear={gear} />
              </div>
            )}
          </Fragment>
        ))}
        {more && (
          <a className="pv-more no-print" href={`#${more.id}`}>
            {more.text} <Arrow down />
          </a>
        )}
      </div>
      <div className="pv-target-card is-side" data-rise style={vars({ '--d': 2 })}>
        <Card key={at} t={items[at]} seed={at + 2} gear={gear} />
      </div>
    </div>
  )
}

function Card({ t, seed, gear }: { t: Target; seed: number; gear?: Gear }) {
  return (
    <>
      <div className="pv-target-art">
        <Building kind={t.kind} seed={seed} gear={gear} />
      </div>
      <div className="pv-target-copy">
        <h3>{t.name}</h3>
        {t.sub && <p className="pv-target-where">{t.sub}</p>}
        {t.why && <p className="pv-target-why">{t.why}</p>}
        <dl>
          {t.facts.slice(0, 3).map((f) => (
            <div key={f.label}>
              <dt>{f.label}</dt>
              <dd>{f.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </>
  )
}
