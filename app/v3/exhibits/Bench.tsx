import type { Screen } from '../types'
import { cx, vars } from '../ui/base'
import { Count } from '../ui/motion'

type Props = Extract<Screen, { kind: 'bench' }>

/** A person, drawn small enough to be one light in a wall of them. */
export function Someone() {
  return (
    <svg viewBox="0 0 40 40" className="pv-one" aria-hidden>
      <circle cx="20" cy="16" r="6.6" />
      <path d="M7.400 34.600c1.400-6.900 6.500-10.300 12.600-10.300s11.200 3.400 12.600 10.300z" />
    </svg>
  )
}

/** What the whole team sends in a week, then the calls we plan for and the calls that go in the contract. */
export function TeamSums({ s, counting, className }: { s: Omit<Props, 'title' | 'lede' | 'note'>; counting?: boolean; className: string }) {
  const reach = [s.people, s.upTo].flatMap((n) => (n ? [(n * s.each).toLocaleString('en-US')] : [])).join(' to ')
  const shown = [reach, s.plan, s.floor].flatMap((v) => v || [])
  return (
    <dl className={cx(className, shown.length === 1 && 'is-one', shown.some((v) => v.length > 10) && 'is-long')}>
      <div>
        <dt>{counting && !s.upTo ? <Count value={reach} /> : reach}</dt>
        <dd>
          invitations a week from our {s.people}
          {s.upTo ? ` to ${s.upTo}` : ''} people
          {s.when && <small>{s.when}</small>}
        </dd>
      </div>
      {s.plan && (
        <div className="is-plan">
          <dt>{s.plan}</dt>
          <dd>{s.callWord} a month is what we plan for</dd>
        </div>
      )}
      {s.floor && (
        <div className="is-floor">
          <dt>{s.floor}</dt>
          <dd>{s.callWord} a month is what we guarantee</dd>
        </div>
      )}
    </dl>
  )
}

/** One account beside the team we bring. Every lit card is one real person, and every headline carries the client's name. */
export function Bench(s: Props) {
  const most = s.upTo ?? s.people
  return (
    <div className="pv-bench" data-rise>
      <div className="pv-bench-wall">
        <div className="pv-bench-you">
          <span className="pv-bench-who">
            <Someone />
            <b>Your account</b>
          </span>
          <p>
            <strong>{s.each}</strong>
            invitations a week is about all LinkedIn allows one person
          </p>
          <small>Yours never sends a thing.</small>
        </div>
        <ul className={cx('pv-bench-team', most > 25 && 'is-many', most <= 10 && 'is-few')}>
          {Array.from({ length: most }, (_, i) => (
            <li key={i} className={cx(i >= s.people && 'is-maybe')} style={vars({ '--d': i })}>
              <Someone />
              <span>
                <b>{s.roles[i % s.roles.length]}</b>
                <small>{s.tie}</small>
              </span>
            </li>
          ))}
        </ul>
        <p className="pv-bench-say">
          {s.roles[0]} {s.tie}, and {most - 1} more
        </p>
      </div>
      <TeamSums s={s} counting className="pv-bench-sum" />
    </div>
  )
}
