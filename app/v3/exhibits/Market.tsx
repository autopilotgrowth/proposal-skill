'use client'

import { useMemo, useState } from 'react'
import type { Lane, Screen } from '../types'
import { litStates, MAP, project, stateAt, stateCodes, stateName, statePath } from '../lib/geo'
import { cx, vars } from '../ui/base'
import { Count } from '../ui/motion'

type Props = Extract<Screen, { kind: 'market' }>

/** The buyer's territory in lights beside the pools of buyers in it. */
export function Market({ states, lanes, unit, pins }: Props) {
  return (
    <div className={cx('pv-market', !states.length && 'is-field')}>
      {states.length > 0 ? (
        <>
          <StateMap states={states} pins={pins} />
          <Lanes lanes={lanes} />
        </>
      ) : (
        <Field lanes={lanes} unit={unit} />
      )}
    </div>
  )
}

export function StateMap({ states, pins }: { states: string[]; pins?: Props['pins'] }) {
  const paths = useMemo(() => stateCodes.map((c) => ({ c, d: statePath(c) })), [])
  const lit = useMemo(() => litStates(states), [states])
  const labels = useMemo(() => place(states), [states])
  return (
    <div className="pv-map" data-rise>
      <svg viewBox={`-6 -6 ${MAP.w + 12} ${MAP.h + 12}`} role="img" aria-label={`Map of the United States with ${states.map(stateName).join(', ')} lit`}>
        {paths.map((p) => (
          <path key={p.c} d={p.d} className="pv-dot" />
        ))}
        {lit.map((s, i) => (
          <g key={s.code} className="pv-state" style={vars({ '--d': i })}>
            <path d={s.all} className="pv-dot-glow" />
            <path d={s.lit} className="pv-dot-on" />
          </g>
        ))}
        {pins?.map((p) => {
          const [x, y] = project(p.lat, p.lng)
          return (
            <g key={p.label} className="pv-pin" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
              <circle r="17" />
              <circle r="6.5" />
            </g>
          )
        })}
        {labels.map((l) => (
          <g key={l.code} className="pv-state" style={vars({ '--d': states.indexOf(l.code) })}>
            <text x={l.x} y={l.y} className="pv-state-name">
              {l.text}
            </text>
          </g>
        ))}
      </svg>
    </div>
  )
}

/** Neighbours share a border and would print over each other: nudge the name, then shorten it, then leave it off. */
function place(states: string[]) {
  const done: Array<{ code: string; text: string; x: number; y: number; w: number }> = []
  const clear = (x: number, y: number, w: number, air: number) => done.every((d) => Math.abs(d.x - x) > (d.w + w) / 2 + 8 || Math.abs(d.y - y) > air)
  for (const code of states) {
    const at = stateAt(code)
    if (!at) continue
    for (const [text, air] of [stateName(code), code].flatMap((t) => [[t, 60], [t, 27]] as const)) {
      const w = text.length * 12
      const y = [0, 30, -30, 44, -44].map((dy) => at[1] + dy).find((v) => clear(at[0], v, w, air))
      if (y === undefined) continue
      done.push({ code, text, x: at[0], y, w })
      break
    }
  }
  return done
}

function Lanes({ lanes }: { lanes: Lane[] }) {
  const [on, setOn] = useState<number | null>(null)
  const top = Math.max(...lanes.map((l) => l.value))
  return (
    <ul className="pv-lanes" onMouseLeave={() => setOn(null)}>
      {lanes.map((l, i) => (
        <li key={l.name} data-rise style={vars({ '--d': i + 2, '--share': (l.value / top).toFixed(4) })} className={cx(on === i && 'on')} onMouseEnter={() => setOn(i)}>
          <span className="pv-lane-size">
            <Count value={lead(l.size)} />
            {tail(l.size) && <small>{tail(l.size)}</small>}
          </span>
          <span className="pv-lane-name">
            {l.name}
            {l.note && <small>{l.note}</small>}
          </span>
        </li>
      ))}
    </ul>
  )
}

/** "457 certified + 2,494 shops" leads with its first count; the words that qualify it follow in small type. */
const lead = (s: string) => s.match(/^[~$]?[\d,.]+[KM+]?/)?.[0] ?? s
const tail = (s: string) => s.slice(lead(s).length).trim()

/** No territory to draw: every lane becomes a cloud of lights, one light for the same number of companies in each. */
export function Field({ lanes, unit }: { lanes: Lane[]; unit?: string }) {
  const top = Math.max(...lanes.map((l) => l.value))
  const per = [1, 2, 5, 10, 20, 25, 50, 100, 250, 500, 1000].find((n) => top / n <= 260) ?? Math.ceil(top / 260)
  return (
    <div className="pv-field" data-rise>
      <div className="pv-field-clouds">
        {lanes.map((l, i) => (
          <Cloud key={l.name} lane={l} count={Math.max(1, Math.round(l.value / per))} max={Math.round(top / per)} index={i} />
        ))}
      </div>
      <p>
        One light is {per.toLocaleString('en-US')} {unit ?? (per === 1 ? 'company' : 'companies')}.
      </p>
    </div>
  )
}

function Cloud({ lane, count, max, index }: { lane: Lane; count: number; max: number; index: number }) {
  const r = (n: number) => 5.2 * Math.sqrt(n + 0.5)
  const R = r(max) + 6
  return (
    <figure style={vars({ '--d': index })}>
      <svg viewBox={`${-R} ${-R} ${R * 2} ${R * 2}`} aria-hidden>
        {Array.from({ length: count }, (_, i) => {
          const a = i * 2.399963
          return <circle key={i} cx={(r(i) * Math.cos(a)).toFixed(2)} cy={(r(i) * Math.sin(a)).toFixed(2)} r="3.1" style={vars({ '--i': i })} />
        })}
      </svg>
      <figcaption>
        <span className="pv-lane-size">
          <Count value={lead(lane.size)} />
          {tail(lane.size) && <small>{tail(lane.size)}</small>}
        </span>
        <span className="pv-lane-name">
          {lane.name}
          {lane.note && <small>{lane.note}</small>}
        </span>
      </figcaption>
    </figure>
  )
}
