import type { Layered } from '../types'
import { strung } from '../lib/summary'
import { at, groundOf, type P, Place } from './Building'
import { Shape } from './Glyph'
import { cx, vars } from './base'

/**
 * The system as one object. Each step of the path is a slab, each part of it a key on that slab, and the place it wins
 * them stands on top. A solid key is theirs to keep and an outlined one runs while we do. Its colours come from
 * `<Paints />`. `LayerNames` prints its words, to be laid beside it at the heights `rows()` gives.
 */

/** Sizes in the drawing's own units. */
const [SIDE, THICK, STEP, KEY, RISE, EDGE] = [6.6, 0.32, 2.6, 1.5, 0.25, 0.3]

/** Where the keys of one slab stand: along the two edges that face the reader, because the slab above covers the rest. */
function seats(n: number): Array<[number, number]> {
  const corner = SIDE - EDGE - KEY
  const run = corner - KEY - 0.2 - EDGE
  const side = Math.floor(n / 2)
  const along = (i: number) => EDGE + (side === 1 ? run / 2 : (run * i) / (side - 1))
  return [
    ...Array.from({ length: side }, (_, i): [number, number] => [along(i), corner]),
    ...(n % 2 ? [[corner, corner] as [number, number]] : []),
    ...Array.from({ length: side }, (_, i): [number, number] => [corner, along(side - 1 - i)]),
  ]
}

const xy = (p: P) => at(p).split(',').map(Number) as [number, number]
const mid = (a: [number, number], c: [number, number], b: [number, number]) => [0, 1].map((k) => (a[k] + 2 * c[k] + b[k]) / 4) as [number, number]
const s = (p: [number, number]) => p.map((v) => v.toFixed(3)).join(',')

/** A flat block with round corners: its top, and the side below it in one shape. */
function block([x, y, z]: P, w: number, d: number, h: number, r: number) {
  const ring = (t: number) => {
    const c: Array<[P, P, P]> = [
      [[x, y + r, t], [x, y, t], [x + r, y, t]],
      [[x + w - r, y, t], [x + w, y, t], [x + w, y + r, t]],
      [[x + w, y + d - r, t], [x + w, y + d, t], [x + w - r, y + d, t]],
      [[x + r, y + d, t], [x, y + d, t], [x, y + d - r, t]],
    ]
    return c.map((k) => k.map(xy) as [[number, number], [number, number], [number, number]])
  }
  const draw = (c: ReturnType<typeof ring>) => `${c.map(([a, q, b], i) => `${i ? 'L' : 'M'}${s(a)}Q${s(q)} ${s(b)}`).join('')}Z`
  const [top, foot] = [ring(z + h), ring(z)]
  const [right, left, rightLow, leftLow] = [mid(...top[1]), mid(...top[3]), mid(...foot[1]), mid(...foot[3])]
  return { top: draw(top), side: `${draw(foot)}M${s(left)}L${s(right)}L${s(rightLow)}L${s(leftLow)}Z` }
}

/** How much room the drawing takes, in its own units. `room` keeps space above a low building, so that every cover on
 *  paper is drawn at one size and its words never meet the ones on top. */
export function frame({ steps, place }: Layered, room = 0) {
  const g = groundOf(place)
  const scale = (SIDE - 0.3) / Math.max(g.w, g.d)
  const foot = SIDE + 0.25
  const top = Math.min(foot - room, -(steps.length * STEP + THICK) - g.tall * scale - 0.25)
  return { x: -SIDE - 0.25, y: top, w: SIDE * 2 + 0.5, h: foot - top, scale }
}

/** How far down the drawing each slab meets the words beside it, from the first step at the bottom to the place on top. */
export function rows(data: Layered, room?: number) {
  const f = frame(data, room)
  return Array.from({ length: data.steps.length + 1 }, (_, i) => (SIDE / 2 - i * STEP - THICK / 2 - f.y) / f.h)
}

/** The name of each layer and of the parts on it, then what the two kinds of key mean. */
export function LayerNames({ data, room, on, pick }: { data: Layered; room?: number; on?: number; pick?: (step?: number) => void }) {
  const at = rows(data, room)
  const n = data.steps.length
  return (
    <>
      <ol>
        {data.steps.map((s, i) => (
          <li key={s.name} className={cx(on === i && 'is-on')} style={vars({ '--y': at[i].toFixed(4), '--k': i })} onPointerEnter={pick && (() => pick(i))}>
            <b>{s.name}</b>
            <span>{strung(s.parts.map((p) => p.name))}</span>
          </li>
        ))}
        <li className="is-place" style={vars({ '--y': at[n].toFixed(4), '--k': n })}>
          <b>{data.wins}</b>
        </li>
      </ol>
      {data.steps.some((s) => s.parts.some((p) => !p.keep)) && (
        <p className="pv-found-key">
          <i /> Yours to keep
          <i className="is-lent" /> While we run it
        </p>
      )}
    </>
  )
}

export function Layers({ data, room, on, pick, className }: { data: Layered; room?: number; on?: number; pick?: (step?: number) => void; className?: string }) {
  const { steps, place, gear } = data
  const f = frame(data, room)
  const g = groundOf(place)
  const up = steps.length * STEP + THICK
  const [gx, gy] = xy([(SIDE - f.scale * g.w) / 2 - f.scale * g.x, (SIDE - f.scale * g.d) / 2 - f.scale * g.y, up])
  let key = -1
  return (
    <svg className={className} viewBox={`${f.x} ${f.y.toFixed(3)} ${f.w} ${f.h.toFixed(3)}`} overflow="visible" aria-hidden>
      <ellipse cx={0} cy={SIDE * 0.62} rx={SIDE * 1.25} ry={SIDE * 0.62} fill="url(#pvb-g)" opacity={0.8} />
      {steps.map((step, i) => {
        const z = i * STEP
        const t = z + THICK
        const slab = block([0, 0, z], SIDE, SIDE, THICK, 0.62)
        return (
          <g key={step.name} className={cx('pvl-slab', on === i && 'is-on')} style={vars({ '--k': i })} onPointerEnter={pick && (() => pick(i))}>
            <path d={slab.side} fill="url(#pvl-s)" />
            <path d={slab.top} fill="url(#pvl-t)" stroke="url(#pvl-e)" strokeWidth={0.05} />
            <path className="pvl-run" d={slab.top} fill="none" stroke="url(#pvl-r)" strokeWidth={0.09} opacity={0} />
            {step.parts.length > 0 &&
              seats(step.parts.length)
                .map((seat, j) => ({ seat, part: step.parts[j], at: ++key }))
                .sort((a, b) => a.seat[0] + a.seat[1] - b.seat[0] - b.seat[1])
                .map(({ seat: [x, y], part, at: order }) => {
                  const k = block([x, y, t], KEY, KEY, RISE, 0.3)
                  const [mx, my] = xy([x + KEY / 2, y + KEY / 2, t + RISE])
                  const [cx, cy] = xy([x + KEY / 2, y + KEY / 2, t])
                  const u = KEY / 24
                  return (
                    <g key={part.name} className={part.keep ? 'pvl-key' : 'pvl-key is-lent'} style={vars({ '--o': order })}>
                      <ellipse className="pvl-glow" cx={cx} cy={cy} rx={KEY * 1.5} ry={KEY * 0.78} fill="url(#pvl-g)" />
                      <path className="pvl-side" d={k.side} fill={part.keep ? 'url(#pvl-ks)' : '#0a0d17'} />
                      <path className="pvl-top" d={k.top} fill={part.keep ? 'url(#pvl-k)' : '#161c2c'} stroke={part.keep ? '#fff0c8' : '#f5a524'} strokeOpacity={part.keep ? 0.75 : 0.9} strokeWidth={0.04} />
                      {/* Turned to face the reader. Laid along the edges of its key, a phone reads as a letter C. */}
                      <g className="pvl-mark" transform={`matrix(${u.toFixed(4)} 0 0 ${(u * 0.576).toFixed(4)} ${(mx - 12 * u).toFixed(4)} ${(my - 12 * u * 0.576).toFixed(4)})`} color={part.keep ? '#2b1700' : '#ffca63'}>
                        <Shape art={part.art} under={part.keep ? '#f9b13a' : '#161c2c'} />
                      </g>
                    </g>
                  )
                })}
          </g>
        )
      })}
      <g className="pvl-slab is-place" style={vars({ '--k': steps.length })} onPointerEnter={pick && (() => pick(undefined))}>
        {(() => {
          const slab = block([0, 0, steps.length * STEP], SIDE, SIDE, THICK, 0.62)
          return (
            <>
              <path d={slab.side} fill="url(#pvl-s)" />
              <path d={slab.top} fill="#0d121f" stroke="url(#pvl-e)" strokeWidth={0.06} />
              <path className="pvl-run" d={slab.top} fill="none" stroke="url(#pvl-r)" strokeWidth={0.09} opacity={0} />
              <ellipse cx={0} cy={SIDE * 0.62 - up} rx={SIDE * 0.86} ry={SIDE * 0.4} fill="url(#pvl-g)" opacity={0.55} />
            </>
          )
        })()}
        <g transform={`translate(${gx.toFixed(3)} ${gy.toFixed(3)}) scale(${f.scale.toFixed(4)})`}>
          <Place kind={place} gear={gear} seed={2} />
        </g>
      </g>
    </svg>
  )
}
