import { Fragment, type ReactNode } from 'react'
import type { OptionStory, Part, Story, Then } from '../types'
import { apart, type Built, canStop, type Choices, choices, goesOn, inside, priced, stays, summary, thenToo } from '../lib/summary'
import { Arrow, cx, Lights, Tick, vars } from '../ui/base'
import { Road } from '../ui/Road'

/** The whole plan on one screen, for the person who opens the link without having been on the call. Each tile leads to
 *  the screen that proves it. */
export function Glance({ story }: { story: Story }) {
  const { unit, built, calls, whom, words, promise, price, after, risk, worth, done, reach, needs, start } = summary(story)
  const first = price && priced(price.pick.price)
  const both = Boolean(built && calls)
  return (
    <div className="pv-glance">
      <div className="pv-tiles">
        {built ? (
          <Tile className={cx('is-promise is-built', Boolean(built.rows) && 'is-keyed')} at={0} to={built.id}>
            <Builds built={built} />
            <Path built={built} />
          </Tile>
        ) : (
          <Tile className="is-promise" at={0} to={start?.id}>
            {words ? (
              <p className="pv-promise">
                <b>{calls}</b>
                {words}
              </p>
            ) : (
              <p className="pv-promise is-words">{promise}</p>
            )}
            {calls ? <Lights total={calls} lit={calls} columns={calls > 30 ? 8 : calls > 15 ? 6 : 4} /> : null}
          </Tile>
        )}
        {price && first && (
          <Tile className={cx('is-cost', price.others.length > 0 && 'is-named')} title="What it costs" at={1} to={price.id}>
            <p className="pv-tile-big">
              {price.others.length > 0 && <strong>{price.pick.name}</strong>}
              <b className={cx(!first.figure && 'is-words')}>{first.big}</b> {first.words}
            </p>
            {price.pick.ads && <p>{price.pick.adsNote ?? `Plus ${price.pick.ads} in ad spend`}.</p>}
            {price.pick.then && !after && <Onward then={price.pick.then} className="pv-onward" />}
            {worth && after && (
              <p className="pv-tile-worth">
                <b>{worth.big}</b> {worth.line}
              </p>
            )}
            {price.others.map((o) => (
              <p key={o.name} className="pv-tile-or">
                <Other o={o} unit={unit} lead={price.pick} several={price.others.length > 1} parts={price.parts} />
              </p>
            ))}
          </Tile>
        )}
        {risk && (
          <Tile className={cx('is-good', both && 'has-calls')} title={both ? 'What we guarantee' : 'If we fall short'} at={2} to={risk.id}>
            {both ? (
              <p className="pv-tile-big">
                <strong>
                  {calls} {unit}
                </strong>{' '}
                {(whom || built?.days) && <span>{[whom, built?.days && `in ${built.days} days`].filter(Boolean).join(' ')}</span>}
              </p>
            ) : null}
            <p className="pv-tile-big">
              <b>{both ? orElse(risk) : risk.big}</b>
            </p>
            <p>{risk.line}</p>
            {risk.rule && !needs.lines.length && <p className="pv-tile-rule">{risk.rule}</p>}
          </Tile>
        )}
      </div>
      <div className="pv-tiles">
        {after && (
          <Tile className="is-after" title={after.title} at={3} to={after.id}>
            <WayRows rows={after.rows} />
          </Tile>
        )}
        {reach && (
          <Tile className={cx('is-reach', !reach.rows.some((r) => r.figure || r.note) && 'is-said')} title={reach.title} at={3} to={reach.id}>
            <ul>
              {reach.rows.map((r) => (
                <li key={r.name}>
                  <span>
                    {r.name}
                    {r.note && <small>{r.note}</small>}
                  </span>
                  {r.figure && <b>{r.figure}</b>}
                </li>
              ))}
            </ul>
          </Tile>
        )}
        {done && done.stories.length > 0 && (
          <Tile className="is-done" title="Where we’ve done it" at={4} to={done.id}>
            <ul>
              {done.stories.slice(0, 2).map((p) => (
                <li key={p.client}>
                  <b>{p.big}</b>
                  <span>
                    {p.unit}
                    {p.span ? ` ${p.span}` : ''}
                    <small>{[p.client, p.tie].filter(Boolean).join(', ')}</small>
                  </span>
                </li>
              ))}
            </ul>
          </Tile>
        )}
        {needs.lines.length > 0 && (
          <Tile className="is-needs" title="What we need from you" at={5} to={needs.id}>
            <ul>
              {needs.lines.map((l) => (
                <li key={l}>
                  <Tick />
                  {l}
                </li>
              ))}
            </ul>
            {/* What the guarantee depends on is what we need from them, so it is said here. */}
            {risk?.rule && <p className="pv-tile-rule">{risk.rule}</p>}
          </Tile>
        )}
      </div>
      <div className="pv-tiles">
        {start && start.phases.length > 0 && (
          <Tile className="is-when" at={6} to={start.id}>
            <Road phases={start.phases} brief />
          </Tile>
        )}
        {worth && !after && (
          <Tile className="is-worth" at={7} to={worth.id}>
            <p>
              <b>{worth.big}</b> {worth.line}
            </p>
          </Tile>
        )}
      </div>
    </div>
  )
}

/** What the plan builds, with any non-kept part named explicitly right on the card. */
export function Builds({ built, className = 'pv-promise' }: { built: Built; className?: string }) {
  if (built.count < 2) return <p className={cx(className, 'is-words')}>Your whole system{built.days ? `, built in ${built.days} days` : ''}.</p>
  return (
    <p className={className}>
      <b>{built.count}</b>
      <span className="pv-sayings">
        <span>parts{built.days ? ` in ${built.days} days` : ' built for you'}.</span>{' '}
        <span className="pv-stays-note">{stays(built.kept, built.count, built.notKept)}</span>
      </span>
    </p>
  )
}

/** The steps of that system, naming the actual deliverables under each step. The line above them says which ones stay with us, set in italics here. */
export function Path({ built }: { built: Built }) {
  if (built.rows)
    return (
      <ol className="pv-keyed">
        {built.rows.map((r) => (
          <li key={r.name}>
            <b>{r.name}</b>
            <span className="pv-keyed-parts">
              {r.parts.map((p, i) => {
                const name = i > 0 ? inside(p.name) : p.name
                return (
                  <Fragment key={p.name}>
                    {i > 0 && ', '}
                    {p.keep ? name : <em>{name}</em>}
                  </Fragment>
                )
              })}
            </span>
          </li>
        ))}
      </ol>
    )
  return (
    <ol className={cx('pv-path', built.loop && 'is-loop')}>
      {built.steps.map((s) => (
        <li key={s}>{s}</li>
      ))}
    </ol>
  )
}

/** What happens otherwise, said right after the number of calls: "60 calls, or a share of your fee back". */
export const orElse = ({ big, or }: { big: string; or?: string }) => or ?? (/^in writing/i.test(big) ? big : `or ${big.charAt(0).toLowerCase()}${big.slice(1)}`)

/** Each way on from the last day, beside its price. */
export function WayRows({ rows }: { rows: Choices['rows'] }) {
  return (
    <dl>
      {rows.map((r) => (
        <div key={r.name}>
          <dt>
            {r.name}
            {r.what && <small>{r.what}</small>}
          </dt>
          <dd>{r.cost}</dd>
        </div>
      ))}
    </dl>
  )
}

/** What comes after the launch. When that is up to them, each way is a row with its price. */
export function Onward({ then, className }: { then: Then; className: string }) {
  const ways = choices(then)
  if (!ways)
    return (
      <p>
        {goesOn(then)} {canStop(then)}
      </p>
    )
  return (
    <div className={className}>
      <p>{ways.title}:</p>
      <WayRows rows={ways.rows} />
    </div>
  )
}

/** The other way to start, by the name on its button, and what it leaves out: "Or Email only: $5,000 for 24 guaranteed
 *  calls. No phone calls or LinkedIn messages." */
export function Other({ o, unit, lead, several, parts }: { o: OptionStory; unit: string; lead: OptionStory; several?: boolean; parts: Part[] }) {
  const { big, figure } = priced(o.price)
  if (!figure) return <>Or <b>{o.name}</b></>
  const less = !several && apart(o, parts)
  return (
    <>
      Or <b>{o.name}</b>: {big}
      {o.calls && ` for ${o.calls} ${o.guaranteed ? 'guaranteed ' : ''}${unit}`}
      {/* A monthly they would have to choose is the first thing a crowded page can leave to the price screen. */}
      <span className={cx(o.then?.decide && 'is-then')}>{thenToo(o, lead, several)}</span>
      {less && <>.<span className="is-less"> {less}.</span></>}
    </>
  )
}

function Tile({ title, className, at, to, children }: { title?: string; className?: string; at: number; to?: string; children: ReactNode }) {
  return (
    <a className={cx('pv-tile', className)} href={to && `#${to}`} data-rise style={vars({ '--d': at })}>
      {title && (
        <h3>
          {title}
          {to && <Arrow />}
        </h3>
      )}
      {children}
    </a>
  )
}
