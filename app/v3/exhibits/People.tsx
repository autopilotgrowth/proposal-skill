import type { Person, Screen } from '../types'
import { workingDays } from '../lib/calendar'
import { cx, Face, vars } from '../ui/base'
import { Mini } from './Included'

type Props = Extract<Screen, { kind: 'people' }>

export function People({ team, references, rhythm, client, targets, days, intro, callWord }: Props) {
  const [lead, ...rest] = team
  const beside = [references, rhythm].filter((list) => list.length > 0).length
  return (
    <div className={cx('pv-people', beside === 2 && 'has-both', beside === 0 && 'is-team')}>
      <div className="pv-team">
        <article className="pv-team-lead" data-rise>
          {lead.portrait && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={lead.portrait} alt={lead.name} width={880} height={980} />
          )}
          <div>
            <h3>{lead.name}</h3>
            <p className="pv-role">{lead.role}</p>
            {lead.proof && <p>{lead.proof}</p>}
          </div>
        </article>
        <div className="pv-team-rest">
          {rest.map((p, i) => (
            <article key={p.id} data-rise style={vars({ '--d': i + 1 })}>
              {p.art && (
                <div className="pv-team-art" aria-hidden>
                  <Mini kind={p.art} client={client} targets={targets} stops={p.stops} callWord={callWord} />
                </div>
              )}
              <div>
                <h3>{p.name}</h3>
                <p className="pv-role">{p.role}</p>
                {p.proof && <p>{p.proof}</p>}
              </div>
            </article>
          ))}
        </div>
      </div>
      {rhythm.length > 0 && (
        <div className="pv-rhythm" data-rise style={vars({ '--d': 3 })}>
          <h3>What you’ll see from us</h3>
          <ol>
            {rhythm.map((r) => (
              <li key={r.when}>
                <b>{r.when}</b>
                <p>{r.what}</p>
                <Beat on={beat(r.when, days)} days={days} />
              </li>
            ))}
          </ol>
        </div>
      )}
      {references.length > 0 && (
        <div className="pv-refs" data-rise style={vars({ '--d': 3 })}>
          <h3>People you can call</h3>
          <ul>
            {references.map((p) => (
              <Reference key={p.id} p={p} />
            ))}
          </ul>
          <p>
            <a className="pv-textlink" href={intro}>
              Email me and I’ll connect you
            </a>
          </p>
        </div>
      )}
    </div>
  )
}

/** Which working days of the launch "Every day", "Every week" or "Day 45" lands on. A weekly report goes out on the Friday. */
export function beat(when: string, days: number): number[] | undefined {
  const all = Array.from({ length: workingDays(days) }, (_, i) => i)
  if (/\b(every|each) (work ?)?day\b|\bdaily\b/i.test(when)) return all
  if (/\b(every|each) (two|other) weeks?\b/i.test(when)) return all.filter((i) => i % 10 === 9)
  const named = ['mon', 'tue', 'wed', 'thu', 'fri'].findIndex((d) => new RegExp(`\\b(every|each) ${d}`, 'i').test(when))
  if (named >= 0 || /\b(every|each) week\b|\bweekly\b/i.test(when)) return all.filter((i) => i % 5 === (named < 0 ? 4 : named))
  const day = when.match(/\bday (\d+)\b/i)
  if (!day) return undefined
  const at = Number(day[1]) - 1
  const on = Math.floor(at / 7) * 5 + Math.min(4, at % 7)
  return on < all.length ? [on] : undefined
}

/** One square is one working day of the launch, lit on the days they hear from us. */
export function Beat({ on, days }: { on?: number[]; days: number }) {
  if (!on) return null
  const all = workingDays(days)
  const weeks = Array.from({ length: Math.ceil(all / 5) }, (_, w) => Array.from({ length: Math.min(5, all - w * 5) }, (_, d) => w * 5 + d))
  return (
    <span className="pv-beat" aria-hidden>
      {weeks.map((w) => (
        <span key={w[0]} style={vars({ '--n': w.length })}>
          {w.map((d) => (
            <i key={d} className={on.includes(d) ? 'on' : undefined} style={vars({ '--i': d })} />
          ))}
        </span>
      ))}
    </span>
  )
}

function Reference({ p }: { p: Person }) {
  return (
    <li className={cx(p.photo && 'has-photo')}>
      <Face person={p} size={44} />
      <span>
        <b>{p.name}</b>
        <small>{p.role}</small>
      </span>
      {(p.proof ?? p.result) && <p>{p.proof ?? p.result}</p>}
    </li>
  )
}
