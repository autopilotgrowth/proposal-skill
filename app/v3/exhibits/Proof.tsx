import type { ProofStory, Screen } from '../types'
import { across, numeral } from '../lib/measure'
import { cx, LogoMark, vars } from '../ui/base'
import { Count } from '../ui/motion'

type Props = Extract<Screen, { kind: 'proof' }>

/** A whole number of things can be drawn one light each; money and multiples cannot. */
const counted = (big: string) => (/^\d[\d,]*$/.test(big) ? Number(big.replace(/,/g, '')) : 0)

/** Few enough whole things that every one gets its own tile. */
export const stackable = (series: NonNullable<ProofStory['series']>) => series.every((s) => !s.text && Number.isInteger(s.value) && s.value > 0 && s.value <= 120)

export function Proof({ lead, others }: Props) {
  const count = !lead.series && !lead.split ? counted(lead.big) : 0
  const field = count >= 12 && count <= 900
  return (
    <div className={cx('pv-proof', !others.length && 'is-solo')}>
      <article className={cx('pv-proof-lead', !lead.series && !lead.split && !field && 'is-words')} data-rise style={vars({ '--em': numeral(lead.big).toFixed(3) })}>
        <header>
          <LogoMark logo={lead.logo} name={lead.client} dark height={34} />
        </header>
        <div className="pv-proof-big">
          <Count value={lead.big} className="pv-proof-num" />
          <p>
            {lead.unit}
            {lead.span && <b>{lead.span}</b>}
          </p>
        </div>
        {lead.series && stackable(lead.series) ? <Stacks series={lead.series} split={lead.split} /> : lead.series ? <Bars series={lead.series} /> : lead.split ? <Split split={lead.split} /> : field ? <Field count={count} /> : null}
        <div className="pv-proof-story">
          <p>{lead.story}</p>
          {lead.replies && <Replies lines={lead.replies} />}
        </div>
      </article>
      {others.length === 1 && <Second p={others[0]} />}
      {others.length > 1 && (
        <div className="pv-proof-side">
          {others.map((o, i) => (
            <article key={o.client} data-rise style={vars({ '--d': i + 2 })}>
              <header className="pv-proof-side-big">
                <Count value={o.big} />
                <div>
                  <LogoMark logo={o.logo} name={o.client} height={18} />
                  <p>{[o.unit, o.span].filter(Boolean).join(' ')}</p>
                </div>
              </header>
              <Evidence p={o} />
              <p className="pv-proof-side-story">{o.story}</p>
              {o.replies && <Replies lines={o.replies} />}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

/** One result beside the lead has the lead's height, so everyone it started from gets a light. */
export function Second({ p }: { p: ProofStory }) {
  return (
    <article className="pv-second" data-rise style={vars({ '--d': 2, '--em': numeral(p.big).toFixed(2) })}>
      <LogoMark logo={p.logo} name={p.client} height={20} />
      <p className="pv-second-big">
        <Count value={p.big} />
        <span>{[p.unit, p.span].filter(Boolean).join(' ')}</span>
      </p>
      <div>
        {p.from && (
          <p className="pv-second-from">
            {p.from.total.toLocaleString('en-US')} {p.from.unit}
            {p.from.rate && <b>{p.from.rate}</b>}
          </p>
        )}
        <Evidence p={p} />
      </div>
      <p className="pv-second-story">{p.story}</p>
      {p.replies && <Replies lines={p.replies} />}
    </article>
  )
}

const ACROSS = 5

/** One tile per signed site, stacked from the ground up. The last column shows where its tiles came from, and the names
 *  of those sources stand in the space its shorter neighbour leaves empty. */
export function Stacks({ series, split }: { series: NonNullable<ProofStory['series']>; split?: ProofStory['split'] }) {
  const last = series[series.length - 1]
  const parts = split && split.reduce((a, b) => a + b.value, 0) === last.value ? split : undefined
  let sum = 0
  const bands = (parts ?? []).map((p) => ({ ...p, row: Math.ceil((sum += p.value) / ACROSS) }))
  const beside = series.length > 1 ? Math.ceil(series[series.length - 2].value / ACROSS) : 0
  const room = bands.length > 0 && bands[0].row > beside + 2 && bands.every((b, i) => !i || b.row - bands[i - 1].row >= 2)
  return (
    <div className="pv-stacks">
      {series.map((s, i) => (
        <div key={s.label} className={cx(i === 0 && s.label === 'Promised' && 'is-promise', s === last && 'is-last')} style={vars({ '--d': i })}>
          <b>{s.value}</b>
          <span className="pv-stack" aria-hidden>
            {Array.from({ length: s.value }, (_, n) => (
              <i key={n} className={s === last && bands[0] && n >= bands[0].value ? 'is-b' : undefined} style={vars({ '--i': n })} />
            ))}
          </span>
          <span className="pv-stack-when">
            {s.label}
            {s.note && <small>{s.note}</small>}
          </span>
        </div>
      ))}
      {room &&
        bands.map((b) => (
          <p key={b.label} style={vars({ '--row': b.row })}>
            <b>{b.value}</b> from {b.label}
          </p>
        ))}
    </div>
  )
}

/** The same count in one line, one colour per source. With everyone it started from, the line becomes a field. */
export function Strip({ split, from }: { split: NonNullable<ProofStory['split']>; from?: ProofStory['from'] }) {
  const lit = split.flatMap((s, k) => Array.from({ length: s.value }, () => k))
  const all = from && from.total > lit.length && from.total <= 400 ? from.total : lit.length
  return (
    <div className={cx('pv-strip', all > lit.length && 'is-field')} style={vars({ '--n': all > lit.length ? across(all, 2.4) : all })}>
      <span aria-hidden>
        {Array.from({ length: all }, (_, i) => (
          <i key={i} className={i < lit.length ? `is-${lit[i]}` : undefined} style={vars({ '--i': i })} />
        ))}
      </span>
      {split.length > 1 && (
        <p>
          {split.map((s, k) => (
            <span key={s.label}>
              <i className={`is-${k}`} aria-hidden />
              {s.value} {s.label}
            </span>
          ))}
        </p>
      )}
    </div>
  )
}

export function Replies({ lines }: { lines: string[] }) {
  return (
    <ul className="pv-replies">
      {lines.map((r) => (
        <li key={r}>{r}</li>
      ))}
    </ul>
  )
}

/** What a small card can still draw: where the number came from, what it was before, or the thing itself, one light each. */
export function Evidence({ p }: { p: ProofStory }) {
  if (p.split) return <Strip split={p.split} from={p.from} />
  if (p.series) return <Rise series={p.series} />
  const n = p.replies ? 0 : counted(p.big)
  return n >= 12 && n <= 60 ? <Strip split={[{ label: '', value: n }]} /> : null
}

const reach = (series: NonNullable<ProofStory['series']>) => Math.max(...series.map((s) => s.to ?? s.value))
const size = (s: NonNullable<ProofStory['series']>[number], top: number) => ({ '--h': ((s.to ?? s.value) / top).toFixed(4), '--sure': s.to ? (s.value / s.to).toFixed(4) : 1 })

/** Before and after, lying down. A range is solid up to its near end and paler beyond it. */
export function Rise({ series }: { series: NonNullable<ProofStory['series']> }) {
  const top = reach(series)
  return (
    <ul className="pv-rise">
      {series.map((s, i) => (
        <li key={s.label} className={i === series.length - 1 ? 'is-last' : undefined} style={vars({ ...size(s, top), '--d': i })}>
          <span>{s.label}</span>
          <p>
            <i aria-hidden />
            <b>{s.text ?? s.value}</b>
          </p>
        </li>
      ))}
    </ul>
  )
}

export function Bars({ series }: { series: NonNullable<ProofStory['series']> }) {
  const top = reach(series)
  return (
    <div className="pv-bars">
      {series.map((s, i) => (
        <div key={s.label} style={vars({ ...size(s, top), '--d': i })} className={cx(i === 0 && 'is-first')}>
          <b>{s.text ?? s.value}</b>
          <i />
          <span>
            {s.label}
            {s.note && <small>{s.note}</small>}
          </span>
        </div>
      ))}
    </div>
  )
}

/** One light for every lead, meeting or site in the number beside it. */
export function Field({ count }: { count: number }) {
  const cols = Math.max(4, Math.round(Math.sqrt(count * 0.78)))
  return (
    <div className="pv-proof-field" style={vars({ '--cols': cols })} aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <i key={i} />
      ))}
    </div>
  )
}

export function Split({ split }: { split: NonNullable<ProofStory['split']> }) {
  const total = split.reduce((a, b) => a + b.value, 0)
  let from = 0
  return (
    <div className="pv-split">
      {split.map((s) => {
        const start = from
        from += s.value
        return (
          <div key={s.label}>
            <span className="pv-split-lights" aria-hidden>
              {Array.from({ length: total }, (_, i) => (
                <i key={i} className={i >= start && i < start + s.value ? 'on' : undefined} />
              ))}
            </span>
            <b>{s.value}</b> {s.label}
          </div>
        )
      })}
    </div>
  )
}
