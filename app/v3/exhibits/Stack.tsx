import type { Part, Screen } from '../types'
import { cx, Tick, vars } from '../ui/base'
import { Keys } from '../ui/Keys'

/** How far into the launch a part starts, from 0 on the first day to 1 on the last. */
export const starts = (p: Part, days: number) => Math.min(1, Math.max(0, p.day - 1) / Math.max(1, days - 1))

/** Everything we build, with the key it has on the cover and a bar from the day it starts. A filled bar runs past the last day,
 *  because that part is theirs to keep. An outlined one stops with us. */
export function Stack({ days, groups }: Extract<Screen, { kind: 'stack' }>) {
  return (
    <div className="pv-parts" style={vars({ '--days': days })}>
      <div className="pv-parts-top" aria-hidden>
        <span>Day 1</span>
        <span>
          Day <i>{days}</i>
        </span>
        <b>Yours to keep</b>
      </div>
      {groups.map((g, i) => (
        <div key={g.name || i} className="pv-parts-group" data-rise style={vars({ '--d': i })}>
          <h3>{g.name}</h3>
          <ul>
            {g.parts.map((p) => (
              <li key={p.name} style={vars({ '--from': starts(p, days).toFixed(4) })}>
                <Keys parts={[p]} />
                <div>
                  <b>
                    {p.name}
                    {p.only && <small>{p.only} only</small>}
                  </b>
                  <p>{p.line}</p>
                </div>
                <span className={cx('pv-parts-bar', p.keep && 'is-kept')}>
                  <em>
                    {p.from}
                    {p.keep && <Tick />}
                  </em>
                  {p.keep ? <span className="pv-sr">Yours to keep</span> : <small>While we run it</small>}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
