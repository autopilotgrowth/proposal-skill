import type { ReactNode } from 'react'
import { BRAND } from '@/brand'
import type { OptionStory, Part, Screen } from '../types'
import { stateDots, stateName, statePath } from '../lib/geo'
import { canStop, comesWith, goesOn, inside, leavesOut, partsIn, priced, stays, thenToo, waysOn, withUs } from '../lib/summary'
import { sentences } from '../lib/terms'
import { cx, Face, Lights, vars } from '../ui/base'
import { Keys } from '../ui/Keys'
import { StartWith } from '../ui/StartWith'

const SENDER = { name: BRAND.senderName, photo: BRAND.senderPhoto || undefined }

export function Price({ options, parts }: Extract<Screen, { kind: 'price' }>) {
  return (
    <>
      <Deals options={options} parts={parts} act={(o, quiet) => <StartWith name={o.name} quiet={quiet} />} />
      <Ways options={options} />
    </>
  )
}

/** One plan gets the screen, laid out like the first page of the agreement they would sign. Every other option is a line under
 *  it. Two cards side by side with ticks and crosses read as a software subscription, and make a build look like a package. */
export function Deals({ options, parts, act }: { options: OptionStory[]; parts: Part[]; act: (o: OptionStory, quiet: boolean) => ReactNode }) {
  const lead = options.find((o) => o.lead) ?? options[0]
  const others = options.filter((o) => o !== lead)
  /* Terms that already went out carry on by themselves, so what comes next stands with the price. */
  const next = lead.then && !lead.then.decide ? lead.then : undefined
  return (
    <>
      <article className={cx('pv-deal', !others.length && 'is-only')} data-rise>
        <div className="pv-deal-cost">
          <h3>{lead.name}</h3>
          <Fee o={lead} />
          {lead.adsNote && <p>{lead.adsNote}</p>}
          {next && (
            <p>
              {goesOn(next)} {canStop(next)}
            </p>
          )}
        </div>
        <Terms o={lead} parts={parts} />
        <div className="pv-deal-act">
          {lead.why && (
            <div>
              <Face person={SENDER} size={46} />
              <p>
                {others.length > 0 && lead.recommended && <b>What I’d pick</b>}
                {lead.why}
              </p>
            </div>
          )}
          {act(lead, false)}
        </div>
      </article>
      {others.length > 0 && (
        <div className={cx('pv-others', others.length > 1 && 'is-pair')}>
          {others.map((o, i) => (
            <Other key={o.name} o={o} lead={lead} alone={others.length === 1} parts={parts} at={i + 1} act={act(o, true)} />
          ))}
        </div>
      )}
    </>
  )
}

function Fee({ o }: { o: OptionStory }) {
  const { big, words, figure } = priced(o.price)
  return (
    <p className={cx('pv-deal-fee', !figure && 'is-words')}>
      <b>{big}</b>
      {words && <span>{words}</span>}
    </p>
  )
}

/** What the fee buys, one line for each thing the agreement says. */
function Terms({ o, parts }: { o: OptionStory; parts: Part[] }) {
  const mine = parts.filter(comesWith(o))
  const kept = mine.filter((p) => p.keep)
  const lent = mine.filter((p) => !p.keep)
  const [yours, ...more] = sentences(o.exclusive?.text ?? '')
  return (
    <div className="pv-deal-terms">
      <dl>
        <Term name="You get">
          {mine.length > 0 ? (
            <div className="pv-deal-keys">
              <Keys parts={parts} has={comesWith(o)} />
              <b>{partsIn(o, parts)}</b>
            </div>
          ) : (
            o.plus && <b>{o.plus}</b>
          )}
          {o.lines.map((l) => (
            <p key={l}>{l}</p>
          ))}
        </Term>
        {kept.length > 0 && (
          <Term name="You own">
            <b className="is-kept">{stays(kept.length, mine.length)}</b>
            {lent.length > 0 && <p className="is-lent">{withUs(lent.map((p) => p.name))}</p>}
          </Term>
        )}
        <Term name="We promise">
          <b>{o.outcome}</b>
          {!mine.length && o.calls && o.calls <= 80 && <Lights total={o.calls} lit={o.calls} columns={o.calls > 40 ? Math.ceil(o.calls / 2) : o.calls} />}
        </Term>
        {o.exclusive && (
          <Term name="Only you">
            {o.exclusive.states.length > 0 && (
              <ul className="pv-deal-states">
                {o.exclusive.states.map((code) => (
                  <li key={code}>
                    <Shape code={code} />
                    {stateName(code)}
                  </li>
                ))}
              </ul>
            )}
            <b>{yours}</b>
            {more.length > 0 && <p>{more.join(' ')}</p>}
          </Term>
        )}
      </dl>
      {o.terms.length > 0 && <p>{o.terms.join(' ')}</p>}
    </div>
  )
}

function Term({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div>
      <dt>{name}</dt>
      <dd>{children}</dd>
    </div>
  )
}

/** Another way to start, said in a line or two. */
function Other({ o, lead, alone, parts, at, act }: { o: OptionStory; lead: OptionStory; alone: boolean; parts: Part[]; at: number; act: ReactNode }) {
  const later = o.then && !o.then.decide && thenToo(o, lead).slice(2)
  const bigger = o.fee !== undefined && lead.fee !== undefined && o.fee > lead.fee
  const { big, words } = priced(o.price)
  return (
    <article className="pv-other" data-rise style={vars({ '--d': at })}>
      <div className="pv-other-cost">
        <h3>{alone ? `Or start ${bigger ? 'bigger' : 'smaller'}` : `Or ${inside(o.name)}`}</h3>
        <p>
          {alone && `${o.name}, `}
          <b>{big}</b> {words}
        </p>
        {[later, o.adsNote].map((l) => l && <small key={l}>{l}</small>)}
      </div>
      <div className="pv-other-gets" style={vars({ '--cols': Math.ceil(parts.length / 2) })}>
        {parts.length > 0 ? <Keys parts={parts} has={comesWith(o)} /> : o.calls && o.calls <= 80 && <Lights total={o.calls} lit={o.calls} columns={across(o.calls)} />}
      </div>
      <div className="pv-other-say">
        <p>
          {parts.length > 0 && !o.without.length && `${partsIn(o, parts)}. `}
          {o.outcome}
        </p>
        <p>{[...[o.plus?.replace(/:$/, ''), ...o.lines].filter(Boolean).map((l) => `${l!.replace(/[.\s]+$/, '')}.`), leavesOut(lead.name, o.without), ...o.terms].filter(Boolean).join(' ')}</p>
      </div>
      {act}
    </article>
  )
}

/** The road past the last day: it splits into the ways they can go, and beside each stands what it costs on each option. */
export function Ways({ options, row = 30 }: { options: OptionStory[]; row?: number }) {
  const w = waysOn(options)
  if (!w) return null
  return (
    <div className={cx('pv-ways', `is-${w.names.length}`)} data-rise style={vars({ '--d': options.length + 1 })}>
      <div>
        <h3>{w.title}</h3>
        <p>{w.line}</p>
      </div>
      <Fork rows={w.rows.length} row={row} head={w.names.length > 0} days={w.days} />
      <table>
        {w.names.length > 0 && (
          <thead>
            <tr>
              <td />
              {w.names.map((n) => (
                <th key={n} scope="col">
                  {n}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {w.rows.map((r, i) => (
            <tr key={r.name} style={vars({ '--i': i })}>
              <th scope="row">
                {r.name}
                {r.what && <small>{r.what}</small>}
              </th>
              {r.costs.map((c, i) => (
                <td key={i}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/** `row` is how tall a row of the table is, so every branch ends at the row it leads to. */
function Fork({ rows, row, head, days }: { rows: number; row: number; head: boolean; days: [string, string?] }) {
  const top = head ? 26 : 0
  const mid = top + (row * rows) / 2
  return (
    <svg viewBox={`0 0 170 ${top + row * rows}`} aria-hidden>
      <path d={`M0 ${mid}H88`} pathLength={1} />
      {Array.from({ length: rows }, (_, i) => top + row * (i + 0.5)).map((y, i) => (
        <g key={y}>
          <path className="is-way" d={`M88 ${mid}C122 ${mid} 120 ${y} 158 ${y}`} pathLength={1} />
          <circle cx={160} cy={y} r={3.5} style={vars({ '--i': i })} />
        </g>
      ))}
      <rect className="is-call" x={22} y={mid - 6} width={12} height={12} rx={3} />
      <text x={28} y={mid + 24}>
        {days[0]}
      </text>
      <rect x={82} y={mid - 6} width={12} height={12} rx={3} />
      {days[1] && (
        <text x={88} y={mid + 24}>
          {days[1]}
        </text>
      )}
    </svg>
  )
}

/** One light is one call. The row length is one that leaves full rows. */
const across = (calls: number) => [8, 10, 6, 5, 9, 12].find((c) => calls / c <= 4 && calls % c === 0) ?? Math.max(6, Math.ceil(calls / 4))

/** A state cut out of the map on the market screen. */
export function Shape({ code }: { code: string }) {
  const dots = stateDots(code)
  if (!dots.length) return null
  const edge = 5
  const [x, y] = [0, 1].map((k) => Math.min(...dots.map((d) => d[k])) - edge)
  const [w, h] = [0, 1].map((k) => Math.max(...dots.map((d) => d[k])) + edge - [x, y][k])
  return (
    <svg viewBox={[x, y, w, h].map((n) => n.toFixed(1)).join(' ')} aria-hidden>
      <path d={statePath(code)} />
    </svg>
  )
}
