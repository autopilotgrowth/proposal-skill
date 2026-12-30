'use client'

import { useState } from 'react'
import { BRAND } from '@/brand'
import type { Screen } from '../types'
import { columnsFor, countOf, EVERYONE, MOST, rate, type Rate } from '../lib/rate'
import { askLink } from '../lib/yes'
import { Arrow, cx, Face, Lights, Value, vars, Whole } from '../ui/base'

/** Every answer is already open: a reader looking for a reason to say no should not have to hunt for it.
 *  The question that is not here can still be asked, so it never becomes a quiet no. */
/** The answers at the back stand folded, so the page ends on a few short lines and the reader opens the one they want. */
function Folded({ items }: { items: Array<{ q: string; a: string }> }) {
  return (
    <div className="pv-folds">
      {items.map((f, i) => (
        <details key={f.q} name="pv-answers" open={!i} data-rise style={vars({ '--d': i })}>
          <summary>
            {f.q}
            <svg viewBox="0 0 20 20" aria-hidden>
              <path d="M10 3v14" />
              <path d="M3 10h14" />
            </svg>
          </summary>
          <p><Whole text={f.a} /></p>
        </details>
      ))}
    </div>
  )
}

export function Faq({ items, ask }: Extract<Screen, { kind: 'faq' }>) {
  if (!ask) return <Folded items={items} />
  const fits = items.length % 2 === 1
  const other = (
    <div className={cx('pv-ask-me no-print', !fits && 'is-row')} data-rise style={vars({ '--d': items.length })}>
      <Face person={{ name: BRAND.senderName, photo: BRAND.senderPhoto || undefined }} size={56} />
      <p>
        <b>Something else?</b>
        Ask me and I’ll answer it myself.
      </p>
      <div>
        <a className="pv-btn is-quiet" href={askLink(ask.email, ask.client)}>
          Email {BRAND.senderFirstName}
        </a>
        <a className="pv-btn is-quiet" href={ask.booking} target="_blank" rel="noreferrer">
          Book a call
        </a>
      </div>
    </div>
  )
  return (
    <div>
      <div className="pv-faq">
        {items.map((f, i) => (
          <div key={f.q} data-rise style={vars({ '--d': i })}>
            <h3>{f.q}</h3>
            <p><Whole text={f.a} /></p>
          </div>
        ))}
        {fits && other}
      </div>
      {!fits && other}
    </div>
  )
}

type Path = Extract<Screen, { kind: 'funnel' }>

/** With counts it is a funnel. Without them the steps are separate ways in, drawn as roads to one calendar. */
export function Funnel(p: Path) {
  return p.steps.some((s) => s.value) ? <Counted {...p} /> : <Routes {...p} />
}

function Routes({ steps, calls, unit, guaranteed, client }: Path) {
  const n = steps.length
  const mid = (n * 100) / 2
  return (
    <div className="pv-routes" style={vars({ '--n': n })}>
      <ol>
        {steps.map((s, i) => (
          <li key={s.title} data-rise style={vars({ '--d': i })} className={cx(s.highlight && 'is-hot')}>
            <h3>{s.title}</h3>
            <p>{s.detail}</p>
          </li>
        ))}
      </ol>
      <svg className="pv-roads" viewBox={`0 0 200 ${n * 100}`} preserveAspectRatio="none" aria-hidden>
        {steps.map((s, i) => {
          const y = i * 100 + 50
          return (
            <g key={s.title} style={vars({ '--i': i })}>
              <path d={`M0 ${y}C96 ${y} 96 ${mid} 200 ${mid}`} className="pv-road" />
              <path d={`M0 ${y}C96 ${y} 96 ${mid} 200 ${mid}`} className="pv-road-go" pathLength={100} />
            </g>
          )
        })}
      </svg>
      <div className="pv-road-end" data-rise style={vars({ '--d': n })}>
        {calls ? <Lights total={calls} lit={calls} columns={calls <= 12 ? 4 : calls <= 25 ? 5 : 8} /> : null}
        <p>
          <b>{client}’s calendar</b>
          {calls ? `${calls} ${unit}${guaranteed ? ' guaranteed' : ' is the target'}` : 'One place to look'}
        </p>
      </div>
    </div>
  )
}

/** Everyone at the step before, with the ones who came through still lit. */
export function Kept({ rate: r, hot, shape }: { rate?: Rate; hot?: boolean; shape: number }) {
  const total = r?.total ?? EVERYONE
  if (total > MOST) return null
  return (
    <span className={cx('pv-kept', !r && 'is-all', hot && 'is-hot')} style={vars({ '--cols': columnsFor(total, shape) })} aria-hidden>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={!r || i < r.lit ? 'on' : undefined} />
      ))}
    </span>
  )
}

function Counted({ steps }: Path) {
  const counts = steps.map((s) => countOf(s.value))
  return (
    <ol className="pv-funnel">
      {steps.map((s, i) => {
        const r = i ? rate(counts[i - 1], counts[i]) : undefined
        return (
          <li key={s.title} data-rise style={vars({ '--d': i, '--k': i })} className={cx(s.highlight && 'is-hot')}>
            {(i === 0 || r) && <Kept rate={r} hot={s.highlight} shape={1.5} />}
            <div>
              <p className="pv-funnel-rate">{r ? r.words : i ? '\u00a0' : 'Everyone'}</p>
              {s.value && <b className="pv-funnel-num">{s.value}</b>}
              <h3>{s.title}</h3>
              <p>{s.detail}</p>
              {s.fix && <p className="pv-funnel-fix">{s.fix}</p>}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

export function DataTable({ table }: Extract<Screen, { kind: 'table' }>) {
  const [all, setAll] = useState(false)
  const cut = 10
  const rows = all ? table.rows : table.rows.slice(0, cut)
  return (
    <div className="pv-table" data-rise>
      <table>
        <thead>
          <tr>
            {table.columns.map((c) => (
              <th scope="col" key={c}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} data-l={table.columns[j]}>
                  <Value {...c} mark={table.marks[j]} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {table.rows.length > cut && !all && (
        <button type="button" className="pv-btn is-quiet no-print" onClick={() => setAll(true)}>
          Show all {table.rows.length} <Arrow down />
        </button>
      )}
      {table.footnote && <p className="pv-foot">{table.footnote}</p>}
    </div>
  )
}
