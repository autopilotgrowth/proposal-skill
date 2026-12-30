import type { IncludedKind, Screen, SiteKind } from '../types'
import { Arrow, cx, Cross, Strong, Tick, vars } from '../ui/base'
import { AdPicture } from '../ui/Ad'
import { listed } from '../lib/summary'

type Props = Extract<Screen, { kind: 'included' }>

const WAVE = [3, 6, 10, 5, 12, 18, 9, 14, 22, 12, 7, 16, 20, 11, 6, 13, 19, 8, 12, 5, 9, 15, 7, 4, 10, 6]

/** Each promise is drawn as the thing the buyer will actually see, small enough to read at a glance. */
export function Mini({ kind, client, targets, sample, example, site, stops, callWord }: { kind: IncludedKind; client: string; targets: string[]; sample?: string; example?: string; site?: SiteKind; stops?: string; callWord: string }) {
  /* The shortest names, so neither is cut off in a row this narrow. */
  const names = [...(targets.length >= 2 ? [...targets].sort((a, b) => a.length - b.length).slice(0, 2) : ['Owner, 40 staff', 'VP, 120 staff']), 'Your customer']
  /* "240-room hotel, Las Vegas" is "240-room hotel" on something this small. */
  const who = example?.split(/,\s/)[0]
  const booked = `${callWord.charAt(0).toUpperCase()}${callWord.slice(1)} booked`
  switch (kind) {
    case 'list':
      return (
        <div className="pv-mini pv-mini-list">
          {names.map((n, i) => (
            <span key={n} className={cx(i === 2 && 'is-out')}>
              {i === 2 ? <Cross /> : <Tick />}
              <em>{n}</em>
              <small>{i === 2 ? 'Left out' : 'Checked'}</small>
            </span>
          ))}
        </div>
      )
    case 'email':
      return (
        <div className="pv-mini pv-mini-mail">
          <span>
            <small>To</small>
            {who ?? names[0]}
          </span>
          <span>
            <small>From</small>
            {client}
          </span>
          <i style={vars({ '--w': '92%' })} />
          <i style={vars({ '--w': '78%' })} />
          <i style={vars({ '--w': '84%' })} />
          <i className="on" style={vars({ '--w': '38%' })} />
        </div>
      )
    case 'linkedin':
      return (
        <div className="pv-mini pv-mini-chat">
          <span className="them">Good timing. Thursday?</span>
          <span className="us">10:30 works. Invite sent.</span>
        </div>
      )
    case 'calls':
      return (
        <div className="pv-mini pv-mini-call">
          <span>
            <b>{who ?? 'Call with the owner'}</b>
            <small>2:14</small>
          </span>
          <span className="wave">
            {WAVE.map((h, i) => (
              <i key={i} className={i < 17 ? 'on' : undefined} style={vars({ '--h': h })} />
            ))}
          </span>
        </div>
      )
    case 'ads':
      return (
        <div className="pv-mini pv-mini-ad">
          <AdPicture site={site} text={sample ?? 'Is this on your list?'}>
            <em>See if you qualify</em>
          </AdPicture>
        </div>
      )
    case 'screening':
      return (
        <div className="pv-mini pv-mini-list">
          {['Can say yes', 'Fits your rules'].map((n) => (
            <span key={n}>
              <Tick />
              {n}
            </span>
          ))}
          <span className="is-out">
            <Cross />
            Just looking
          </span>
        </div>
      )
    case 'crm':
      return (
        <div className="pv-mini pv-mini-crm">
          {[
            ['Account', who ?? 'First on your list'],
            ['Stage', 'Call booked'],
            ['Next step', 'Thu 10:30'],
          ].map(([k, v]) => (
            <span key={k}>
              <small>{k}</small>
              <em>{v}</em>
            </span>
          ))}
        </div>
      )
    case 'report':
      return (
        <div className="pv-mini pv-mini-bars">
          <small>{booked}, by week</small>
          {[2, 4, 5, 7, 6, 8].map((h, i) => (
            <span key={i}>
              {Array.from({ length: h }, (_, j) => (
                <i key={j} />
              ))}
            </span>
          ))}
        </div>
      )
    case 'domains':
      return (
        <div className="pv-mini pv-mini-list">
          {['Your main domain', 'Sending domain 1', 'Sending domain 2'].map((n, i) => (
            <span key={n}>
              <Tick />
              {n}
              <small>{i === 0 ? 'Never used' : 'Healthy'}</small>
            </span>
          ))}
        </div>
      )
    case 'calendar':
      return (
        <div className="pv-mini pv-mini-cal">
          <small>{booked}, by day</small>
          {Array.from({ length: 28 }, (_, i) => (
            <i key={i} className={[3, 8, 9, 12, 15, 16, 18, 19, 22, 23, 24, 26].includes(i) ? 'on' : undefined} />
          ))}
        </div>
      )
    case 'partners':
      return (
        <svg className="pv-mini pv-mini-hub" viewBox="0 0 240 120" aria-hidden>
          {[
            [36, 26],
            [28, 88],
            [92, 104],
            [204, 24],
            [212, 92],
            [150, 14],
          ].map(([x, y], i) => (
            <g key={i}>
              <path d={`M120 60 ${x} ${y}`} />
              <rect x={x - 11} y={y - 11} width="22" height="22" rx="6" className={i % 3 === 0 ? 'on' : undefined} />
            </g>
          ))}
          <rect x="99" y="39" width="42" height="42" rx="11" className="hub" />
        </svg>
      )
    case 'owner':
      return (
        <div className="pv-mini pv-mini-owner">
          <span>
            <small>Most emails stop at</small>
            <em>{stops ?? 'The front desk'}</em>
          </span>
          <i />
          <span>
            <small>Ours reach</small>
            <em>The owner</em>
          </span>
        </div>
      )
    case 'page':
      return (
        <div className="pv-mini pv-mini-page">
          <span>
            <i />
            <i />
            <i />
            <small>{client}</small>
          </span>
          <div>
            <i style={vars({ '--w': '84%' })} />
            <i style={vars({ '--w': '56%' })} />
            <b>Apply now</b>
          </div>
        </div>
      )
    case 'week':
      return (
        <div className="pv-mini pv-mini-week">
          <span>
            <b>Your week</b>
            <small>Every week</small>
          </span>
          {['Calls booked', 'What people told us', 'What we change next'].map((n) => (
            <span key={n}>
              <Tick />
              {n}
            </span>
          ))}
        </div>
      )
  }
}

export function Included({ items, client, targets, example, site, callWord }: Props) {
  return (
    <>
      <ul className={cx('pv-inc', items.length <= 2 ? 'is-3 is-2' : items.length === 3 ? 'is-3' : items.length === 4 ? 'is-4' : 'is-6')}>
        {items.slice(0, 6).map((it, i) => (
          <li key={it.title} data-rise style={vars({ '--d': i })}>
            <div className="pv-inc-art" aria-hidden>
              <Mini kind={it.kind} client={client} targets={targets} sample={it.sample} example={example} site={site} callWord={callWord} />
            </div>
            <div className="pv-inc-copy">
              <h3>{it.title}</h3>
              <p>{it.line}</p>
              {it.meta && <span className="pv-inc-meta">{it.meta}</span>}
            </div>
          </li>
        ))}
      </ul>
      {/* Six are drawn. Whatever is sold beyond them is still named. */}
      {items.length > 6 && (
        <p className="pv-note" data-rise>
          Also in the plan: {listed(items.slice(6).map((it) => it.title))}.
        </p>
      )}
    </>
  )
}

/** Their words on the left, what the plan does about each on the right. The row itself is the link to the proof. */
export function Asks({ rows }: Extract<Screen, { kind: 'asks' }>) {
  return (
    <ol className="pv-asks">
      {rows.map((r, i) => (
        <li key={r.ask} data-rise style={vars({ '--d': i })}>
          <a href={r.to && `#${r.to}`}>
            <q>{r.ask}</q>
            <p>
              <Strong text={r.answer} />
            </p>
            {r.to && <Arrow />}
          </a>
        </li>
      ))}
    </ol>
  )
}
