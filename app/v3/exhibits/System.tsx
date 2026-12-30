import type { Screen } from '../types'
import { cx, vars } from '../ui/base'
import { Mini } from './Included'

type Props = Extract<Screen, { kind: 'system' }>

/** The box a seller of calls works in, and the one we build. The small grey one holds the single step they do. Ours holds the
 *  whole path, and what comes back at the end of it changes the beginning. */
export function System({ steps, built, sold, soldBy, loop, client, targets, example, site, callWord }: Props) {
  return (
    <div className={cx('pv-build', sold === 0 && 'is-first', loop && 'has-loop')} style={vars({ '--n': steps.length, '--at': sold })}>
      <p className="pv-build-ours">{built}</p>
      <span className="pv-build-run" aria-hidden />
      <ol>
        {steps.map((s, i) => (
          <li key={s.name} className={cx(i === sold && 'is-sold')} style={vars({ '--i': i })}>
            {i === sold && <p className="pv-build-theirs">{soldBy}</p>}
            <div className="pv-build-art" aria-hidden>
              <Mini kind={s.kind} client={client} targets={targets} sample={s.sample} example={example} site={site} callWord={callWord} />
            </div>
            <h3>{s.name}</h3>
            <p>{s.line}</p>
          </li>
        ))}
      </ol>
      {loop && (
        <p className="pv-build-loop">
          <i aria-hidden />
          <span>{loop}</span>
          <i aria-hidden />
        </p>
      )}
    </div>
  )
}
