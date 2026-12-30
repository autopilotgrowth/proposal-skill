import type { Cover, Story } from '../types'
import { headline, linesIn } from '../lib/measure'
import { Arrow, cx, Whole } from '../ui/base'
import { Calendar } from './Calendar'
import { Foundation } from './Foundation'
import { Walkthrough } from './Walkthrough'

/** "Own the sales system / that wins you…": the bright words get a line of their own when the rest hangs off them, in type
 *  small enough to end before the picture beside them starts. One size smaller when that keeps the rest to two lines. */
export function CoverTitle({ cover }: { cover: Cover }) {
  const own = cover.highlightFirst && /^(that|which|to|for)\b/i.test(cover.rest)
  const mark = <em className={cx(own && 'is-own')}>{cover.highlight}</em>
  const length = own ? cover.rest.length + 12 : `${cover.highlight} ${cover.rest}`.length
  const snug = own && linesIn(cover.rest, 9.35) > 2 && linesIn(cover.rest, 10.2) < 3
  return (
    <h1 className={cx((length > 54 || (own && headline(cover.highlight) > 8.4)) && 'is-long', length > 66 && 'is-longer', snug && 'is-snug')}>
      {cover.highlightFirst ? (
        <>
          {mark} <span>{cover.rest}</span>
        </>
      ) : (
        <>
          {cover.rest} {mark}
        </>
      )}
    </h1>
  )
}

export function CoverScreen({ story }: { story: Story }) {
  const { cover } = story
  return (
    <section id="hero" className="pv-cover" data-screen data-in="">
      <div className="pv-wrap pv-cover-grid">
        <div className="pv-cover-copy">
          <CoverTitle cover={cover} />
          <p className="pv-cover-lede"><Whole text={cover.lede} /></p>
          <div className="pv-actions no-print">
            <a className="pv-btn" href={`#${story.chapters[0]?.id ?? 'close'}`}>
              See the plan <Arrow down />
            </a>
            {story.hasPrice && (
              <a className="pv-btn is-quiet" href="#offer">
                Jump to pricing
              </a>
            )}
            {cover.walkthrough && <Walkthrough url={cover.walkthrough.url} minutes={cover.walkthrough.minutes} />}
          </div>
          {/* The top bar has no room for their name on a phone. */}
          <p className="pv-cover-for">For {story.clientLogo ? story.preparedFor || story.client : story.forName}</p>
          {cover.fit && <p className="pv-cover-fit">{cover.fit}</p>}
        </div>
        {cover.layers ? (
          <Foundation data={cover.layers} />
        ) : cover.calendar ? (
          <Calendar data={cover.calendar} company={story.client} logo={story.clientLogo} />
        ) : (
          <div className="pv-cover-art" aria-hidden>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/${cover.artwork}.svg`} alt="" />
          </div>
        )}
      </div>
      <div className="pv-wrap">
        <dl className="pv-kpis">
          {cover.kpis.map((k) => (
            <div key={k.label} className={cx(k.good && 'is-good')}>
              <dt>{k.label}</dt>
              <dd>
                <b>{k.value}</b>
                {k.context && <span>{k.context}</span>}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
