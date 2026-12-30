import type { Reach, Screen } from '../types'
import { cx, vars } from '../ui/base'

type Props = Extract<Screen, { kind: 'gap' }>

export const SAY: Record<Reach, string> = { primary: 'Main channel', present: 'Some activity', optional: 'Only if you want it', unseen: 'Nothing seen' }

/** The marks a table really uses, for the line that explains them. */
export const marks = (rows: Array<{ cells: Reach[] }>) => (Object.keys(SAY) as Reach[]).filter((v) => rows.some((r) => r.cells.includes(v)))

/** Rivals down the side, channels across, then the same row as it looks with this plan running. */
export function Gap({ columns, rows, plan }: Props) {
  return (
    <div className="pv-gap" style={vars({ '--n': columns.length })} data-rise>
      <div role="table" aria-label="Where each company shows up">
        <div role="row" className="pv-gap-top">
          <span role="columnheader" className="pv-sr">
            Company
          </span>
          {columns.map((c) => (
            <span role="columnheader" key={c}>
              {c}
            </span>
          ))}
        </div>
        {[...rows, ...(plan ? [plan] : [])].map((r, y) => (
          <div role="row" key={r.name} className={cx('pv-gap-row', r === plan && 'is-plan')}>
            <span role="rowheader">
              <b>{r.name}</b>
              {r.note && <small>{r.note}</small>}
            </span>
            {columns.map((c, i) => {
              const v = r.cells[i] ?? 'unseen'
              return (
                <span role="cell" key={c}>
                  <i className={cx('pv-sig', `is-${v}`)} style={vars({ '--d': r === plan ? rows.length + columns.length + i * 3 : y + i })} />
                  <span className="pv-sr">{SAY[v]}</span>
                </span>
              )
            })}
          </div>
        ))}
      </div>
      <p className="pv-gap-key" aria-hidden>
        {marks([...rows, ...(plan ? [plan] : [])]).map((v) => (
          <span key={v}>
            <i className={`pv-sig is-${v}`} /> {SAY[v]}
          </span>
        ))}
      </p>
    </div>
  )
}
