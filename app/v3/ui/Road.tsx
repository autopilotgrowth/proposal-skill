import type { Screen } from '../types'
import { dateFor, dayOf } from '../lib/dates'
import { vars } from './base'

type Phases = Extract<Screen, { kind: 'start' }>['phases']

/** The launch along one line. Given a start date, each step leads with its real day. */
export function Road({ phases, start, brief }: { phases: Phases; start?: Date; brief?: boolean }) {
  const dated = phases.every((p) => dayOf(p.when) !== null)
  return (
    <ol className="pv-when" style={vars({ '--n': phases.length })}>
      {phases.map((p, i) => {
        const on = dated && start ? dateFor(p.when, start) : null
        /* "Week 1 · Dec 28 to Jan 3" already carries its dates: they lead, and the week follows. */
        const [name, dates] = p.when.split(/\s*·\s*/)
        const lead = on ?? dates ?? name
        return (
          <li key={p.title} style={vars({ '--i': i })}>
            <p className="pv-when-at">
              {lead}
              {lead !== name && <small>{name}</small>}
            </p>
            <h3>{p.title}</h3>
            {!brief && p.items.length > 0 && <p>{p.items.join(' ')}</p>}
          </li>
        )
      })}
    </ol>
  )
}
