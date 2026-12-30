import type { Journey, SiteKind } from '../types'
import { cx } from './base'
import { Building } from './Building'

type Copy = NonNullable<Journey['ad']>

/** The words of an ad with the turn in them on a highlighter: "$4M in sales, | broke in March?" */
function Words({ text }: { text: string }) {
  const [, lead, turn] = text.match(/^(.+?[,.?!:])\s+(.+)$/) ?? []
  return turn ? (
    <b>
      {lead} <mark>{turn}</mark>
    </b>
  ) : (
    <b>{text}</b>
  )
}

/** What the ad shows: the kind of place it is about, or only words, set like a poster, when it is about a company. */
export function AdPicture({ site = 'company', text, children }: { site?: SiteKind; text: string; children?: React.ReactNode }) {
  if (site === 'company')
    return (
      <div className="pv-adpic is-words">
        <Words text={text} />
        {children}
      </div>
    )
  return (
    <div className="pv-adpic">
      <Building kind={site} seed={4} />
      <b>{text}</b>
      {children}
    </div>
  )
}

/** "Quill & Anvil" is QA on an avatar. */
const letters = (name: string) => (name.match(/\b[A-Z0-9]/g) ?? [name[0]]).slice(0, 2).join('')

/** The winning ad as it looks in a feed, with the versions it beat behind it. */
export function AdInFeed({ ad, client, site }: { ad: Copy; client: string; site?: SiteKind }) {
  return (
    <div className={cx('pv-ads', !ad.others.length && 'is-one')}>
      {ad.others.map((t, i) => (
        <div key={t} className={cx('pv-ad-off', i ? 'is-right' : 'is-left')} aria-hidden>
          <AdPicture site={site} text={t} />
          <span>Stopped</span>
        </div>
      ))}
      <article className="pv-ad">
        <header>
          <span className="pv-ad-face" aria-hidden>
            {letters(client)}
          </span>
          <span>
            <b>{client}</b>
            <small>Sponsored</small>
          </span>
        </header>
        <div className="pv-ad-lines">
          {ad.lines.map((l) => (
            <p key={l}>{l}</p>
          ))}
        </div>
        <AdPicture site={site} text={ad.picture} />
        <footer>
          <b>{ad.headline}</b>
          <em>{ad.button}</em>
        </footer>
      </article>
    </div>
  )
}
