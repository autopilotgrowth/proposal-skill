import type { Screen } from '../types'
import { usd } from '../lib/calc'
import { vars } from '../ui/base'
import { Glyph } from '../ui/Glyph'
import { Keys } from '../ui/Keys'
import { Count } from '../ui/motion'

/** The same launch with people of their own and with us, as two bars on one scale. Under them, what else is different. */
export function Hire({ hires, total, basis, ours, rows }: Extract<Screen, { kind: 'hire' }>) {
  return (
    <div className="pv-hire">
      <ul>
        <li data-rise style={vars({ '--of': 1 })}>
          <div>
            <h3>Your own people</h3>
            <p>{basis}</p>
          </div>
          <span className="pv-hire-bar">
            {hires.map((h) => (
              <span key={h.who} style={vars({ '--part': (h.cost / total).toFixed(4) })}>
                <Glyph art="person" />
                <span>
                  {h.who} <b>{usd(h.cost)}</b>
                </span>
              </span>
            ))}
          </span>
          <Count value={usd(total)} className="pv-hire-sum" />
        </li>
        <li className="is-ours" data-rise style={vars({ '--of': (ours.fee / total).toFixed(4), '--d': 1, '--cols': Math.ceil(ours.parts.length / 2) })}>
          <div>
            <h3>With us</h3>
            <p>{ours.basis}</p>
          </div>
          <span className="pv-hire-bar">
            <Keys parts={ours.parts} />
          </span>
          <Count value={usd(ours.fee)} className="pv-hire-sum" />
        </li>
      </ul>
      {rows.length > 0 && (
        <dl data-rise style={vars({ '--d': 3, '--rows': rows.length })}>
          {rows.map((r) => (
            <div key={r.ask}>
              <dt>{r.ask}</dt>
              <dd>
                <span className="pv-sr">With your own people: </span>
                {r.theirs}
              </dd>
              <dd className="is-ours">
                <span className="pv-sr">With us: </span>
                {r.ours}
              </dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}
