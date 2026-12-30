import type { Brought, Ran, Screen } from '../types'
import { across } from '../lib/measure'
import { cx, Lights, vars, Whole } from '../ui/base'
import { Count } from '../ui/motion'

type Props = Extract<Screen, { kind: 'work' }>

/** Ads that really ran, hung up like prints, beside one tile for everyone who answered them. The lit ones signed. */
export function Work({ pieces, brought }: Props) {
  return (
    <div className={cx('pv-work', !brought && 'is-wall')}>
      <Prints pieces={pieces} />
      {brought && <Tiles {...brought} />}
    </div>
  )
}

export function Prints({ pieces }: { pieces: Ran[] }) {
  return (
    <div className="pv-prints">
      {pieces.map((p, i) => (
        <figure key={p.src} className="pv-print" style={vars({ '--i': i })}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.src} width={p.w} height={p.h} alt={p.alt} decoding="async" />
          <figcaption>
            <Whole text={p.caption} />
          </figcaption>
        </figure>
      ))}
    </div>
  )
}

export function Tiles({ total, unit, won, wonUnit, also }: Brought) {
  return (
    <div className="pv-brought" data-rise style={vars({ '--d': 3, '--band': across(total, 9.5) })}>
      <p className="pv-brought-won">
        <Count value={won.toLocaleString('en-US')} />
        <span>{wonUnit}</span>
      </p>
      {total <= 400 && <Lights total={total} lit={won} columns={across(total, 2.4)} />}
      <p className="pv-brought-all">
        of the <b>{total.toLocaleString('en-US')}</b> {unit}
      </p>
      {also && <p className="pv-brought-also">{also}</p>}
    </div>
  )
}
