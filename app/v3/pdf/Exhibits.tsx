import type { ReactNode } from 'react'
import { BRAND } from '@/brand'
import type { Journey, OutboundNumbers, PaidNumbers, Person, Screen, Story } from '../types'
import { boardSvg } from '../lib/board'
import { exact, outbound, paid, part, refund, round1, shortOf, shortUsd, usd } from '../lib/calc'
import { dayOf } from '../lib/dates'
import { numeral } from '../lib/measure'
import { countOf, rate } from '../lib/rate'
import { breakEven, canCall, choiceDay, counted, LAST_WORD, listed, madeUp, otherRates, percent, priced, sameDay, signedOf, singular, strike, summary } from '../lib/summary'
import { askLink, yesLink, yesSubject, yesToFill } from '../lib/yes'
import { AdPicture } from '../ui/Ad'
import { Cross, cx, Face, Lights, LogoMark, Mark, Strong, Tick, vars, Whole } from '../ui/base'
import { Building } from '../ui/Building'
import { Glyph } from '../ui/Glyph'
import { Keys } from '../ui/Keys'
import { LayerNames, Layers } from '../ui/Layers'
import { Someone, TeamSums } from '../exhibits/Bench'
import { marks, SAY } from '../exhibits/Gap'
import { CoverTitle } from '../exhibits/Cover'
import { Builds, Onward, orElse, Other, Path, WayRows } from '../exhibits/Glance'
import { Kept } from '../exhibits/More'
import { Mini } from '../exhibits/Included'
import { StateMap } from '../exhibits/Market'
import { Deals, Ways } from '../exhibits/Price'
import { Bars, Field, Replies, Split, stackable, Stacks, Evidence } from '../exhibits/Proof'
import { Prints, Tiles } from '../exhibits/Work'
import { starts } from '../exhibits/Stack'
import { Hear, Told } from '../exhibits/Voices'
import { address, Head } from './Table'

/**
 * The proposal on paper. Every exhibit is drawn again for a Letter page: nothing here slides, plays or opens, so each
 * one shows its answer at once and links to the live page for the part that moves.
 */

type Of<K extends Screen['kind']> = Extract<Screen, { kind: K }>
type Start = Of<'start'>

const SENDER = { name: BRAND.senderName, photo: BRAND.senderPhoto || undefined }

/** The email that takes one option, with a blank for everything still to choose. */
const reply = (s: Start, option?: Start['options'][number]) =>
  yesToFill({ option, dated: s.phases.length > 0 && s.phases.every((p) => dayOf(p.when) !== null), choices: s.choices, greeting: s.greeting, only: s.options.length === 1 })
const replyLink = (s: Start, option?: Start['options'][number]) => yesLink(s.email, s.client, reply(s, option), option)

/** `most` is how much larger the exhibit may be drawn when it has a page to itself. One that `fills` then takes whatever is
 *  left, because its panel looks right at any height. */
const Ex = ({ className, most, fills, children }: { className?: string; most?: number; fills?: boolean; children: ReactNode }) => (
  <div className={cx('pp-ex', className)} data-most={most} data-fills={fills || undefined}>
    {children}
  </div>
)

/* ---------- page one ---------- */

export function Names({ story }: { story: Story }) {
  return (
    <div className="pp-top">
      <span className="pp-us">
        <Mark /> {BRAND.name}
      </span>
      {story.clientLogo && (
        <span className="pp-them">
          <LogoMark logo={story.clientLogo} name={story.client} height={24} fit="area" />
        </span>
      )}
      <span className="pp-for">For {story.clientLogo ? story.preparedFor || story.client : story.forName}</span>
    </div>
  )
}

export function Cover({ story, live }: { story: Story; live: string }) {
  const { cover } = story
  const cal = cover.calendar
  const lede = <p className="pp-cover-lede"><Whole text={cover.lede} /></p>
  return (
    <div className={cx('pp-cover', cover.layers && 'is-layers')}>
      <Names story={story} />
      <CoverTitle cover={cover} />
      {!cover.layers && lede}
      {cover.layers ? (
        <div className="pv-found pp-found">
          <Layers data={cover.layers} room={22.4} />
          <div>
            {lede}
            <LayerNames data={cover.layers} room={22.4} />
          </div>
        </div>
      ) : cal ? (
        <div
          className="pp-cover-board"
          role="img"
          aria-label={`A calendar with ${cal.calls} ${cal.unit} booked over ${cal.days} days`}
          dangerouslySetInnerHTML={{ __html: boardSvg({ calls: cal.calls, days: cal.days, labels: cal.labels, names: cal.names, seed: story.client.length, title: `${cal.calls} ${cal.unit}`, tilt: [30, -21, 9], shows: 0.955 }) }}
        />
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img className="pp-cover-art" src={`/${cover.artwork}.svg`} alt="" />
      )}
      <dl className="pp-kpis">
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
      <p className="pp-cover-links">
        {cover.walkthrough && <a href={cover.walkthrough.url}>Watch the {cover.walkthrough.minutes}-minute walkthrough</a>}
        <a href={live}>See it live at {address(live)}</a>
      </p>
    </div>
  )
}

/* ---------- the whole plan on one page ---------- */

/** For the person who was not on the call: what it is, what it costs, what happens if it fails, and how to say yes. */
export function Summary({ story, live }: { story: Story; live: string }) {
  const { unit, built, calls, whom, words, promise, price, after, risk, worth, done, reach, needs, start } = summary(story)
  const first = price && priced(price.pick.price)
  const stop = choiceDay(price?.pick.then)
  /* The day they choose and the refund are already in the cells above, so those dates keep only their titles. */
  const told = (p: Start['phases'][number]) => Boolean((stop && sameDay(p.when, stop)) || (risk && /\b(?:refund|settle|miss)/i.test(p.items.join(' '))))
  const stories = done?.stories.slice(0, 2) ?? []
  const { highlight, rest, highlightFirst } = story.cover
  const facts = [
    risk && (
      <>
        <h3>{built && calls ? 'What we guarantee' : 'If we fall short'}</h3>
        <p className="is-good">
          {built && calls ? (
            <strong>{[`${calls} ${unit}`, whom, built.days && `in ${built.days} days`].filter(Boolean).join(' ')}</strong>
          ) : null}
          <b>{built && calls ? orElse(risk) : risk.big}</b>
          {risk.line}
        </p>
        {risk.rule && <p className="is-rule">{risk.rule}</p>}
      </>
    ),
    worth && (
      <>
        <h3>What pays for it</h3>
        <p>
          <b>{worth.big}</b>
          {worth.plain ?? worth.line} {worth.later && <span className="is-later">{worth.later}</span>}
        </p>
        <Against bars={worth.bars} />
      </>
    ),
    stories.length > 0 && (
      <>
        <h3>Where we’ve done it</h3>
        <ul className="pp-done">
          {stories.map((p) => (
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
      </>
    ),
  ].filter(Boolean)
  return (
    <div className="pp-sum">
      <Names story={story} />
      <h2>{(highlightFirst ? [highlight, rest] : [rest, highlight]).filter(Boolean).join(' ')}</h2>
      <div className="pp-bento">
        <section className={cx('pp-lit', price ? 'pp-w4' : 'pp-w6')}>
          {built ? (
            <>
              <Builds built={built} className="pp-lit-big" />
              <Path built={built} />
            </>
          ) : (
            <>
              {words ? (
                <p className="pp-lit-big">
                  <b>{calls}</b>
                  {words}
                </p>
              ) : (
                <p className="pp-lit-words">{promise}</p>
              )}
              {calls ? <Lights total={calls} lit={calls} columns={calls > 30 ? 8 : calls > 15 ? 6 : 4} /> : null}
            </>
          )}
        </section>
        {price && first && (
          <section className={cx('pp-w2 pp-cost', Boolean(after) && 'is-short')}>
            <h3>What it costs</h3>
            <p className="is-pick">
              {price.others.length > 0 && <strong>{price.pick.name}</strong>}
              <b className={cx(!first.figure && 'is-words')}>{first.big}</b> {first.words}
            </p>
            {price.pick.ads && <p>{price.pick.adsNote ?? `Plus ${price.pick.ads} in ad spend`}.</p>}
            {price.pick.then && !after && <Onward then={price.pick.then} className="pp-onward" />}
            {price.others.map((o) => (
              <p key={o.name} className="is-other">
                <Other o={o} unit={unit} lead={price.pick} several={price.others.length > 1} parts={price.parts} />
              </p>
            ))}
          </section>
        )}
        {facts.map((f, i) => (
          <section key={i} className={cx('pp-fact', `pp-w${6 / facts.length}`)}>
            {f}
          </section>
        ))}
        {after && (
          <section className={cx('pp-after', needs.lines.length ? 'pp-w3' : 'pp-w6')}>
            <h3>{after.title}</h3>
            <WayRows rows={after.rows} />
          </section>
        )}
        {reach && (
          <section className={cx('pp-reach', needs.lines.length ? 'pp-w3' : 'pp-w6')}>
            <h3>{reach.title}</h3>
            <ul>
              {reach.rows.map((r) => (
                <li key={r.name}>
                  <span>
                    {r.name} {r.note && <small>{r.note}</small>}
                  </span>
                  {r.figure && <b>{r.figure}</b>}
                </li>
              ))}
            </ul>
          </section>
        )}
        {needs.lines.length > 0 && (
          <section className={cx('pp-part', reach || after ? 'pp-w3' : 'pp-w6')}>
            <h3>What we need from you</h3>
            <ul>
              {needs.lines.map((l) => (
                <li key={l}>
                  <Tick />
                  {l}
                </li>
              ))}
            </ul>
          </section>
        )}
        {start && start.phases.length > 0 && (
          <section className="pp-w6">
            <Phases phases={start.phases.map((p) => (told(p) ? { ...p, items: [] } : p))} />
          </section>
        )}
      </div>
      {start && <SayYes start={start} price={price} live={live} />}
    </div>
  )
}

/** What it costs and what comes back, drawn to one scale. */
function Against({ bars }: { bars: Array<{ name: string; value: number }> }) {
  const most = Math.max(...bars.map((b) => b.value))
  return (
    <ul className="pp-against">
      {bars.map((b) => (
        <li key={b.name}>
          {b.name}
          <b>{usd(b.value)}</b>
          <i style={{ width: `${(b.value / most) * 100}%` }} />
        </li>
      ))}
    </ul>
  )
}

/** Two options get a button each, so the email that opens already says which one. */
function SayYes({ start, price, live }: { start: Start; price: ReturnType<typeof summary>['price']; live: string }) {
  const next = start.questions.length ? 'we settle the open questions at kickoff' : 'the agreement comes the same day'
  const [other, more] = price?.others ?? []
  return (
    <div className="pp-yes">
      <p>
        <b>{!price ? 'Want to talk it through?' : other ? 'Click an option on the right to start.' : 'Click the button on the right to start.'}</b>{' '}
        {!price ? (
          `Write to ${start.email} and tell me when works for you.`
        ) : other ? (
          <>
            <span className="is-spare">Opens a pre-filled email, and {next}. </span>Or write to {start.email}.
          </>
        ) : (
          `Opens a pre-filled email, or write to ${start.email} and ${next}.`
        )}
      </p>
      <span className="pp-yes-go">
        <a className="pp-btn" href={replyLink(start, price?.pick)}>
          {price && other ? `Start with ${price.pick.name}` : `Email ${BRAND.senderFirstName}`}
        </a>
        {other && !more ? (
          <a className="pp-btn is-quiet" href={replyLink(start, other)}>
            Start with {other.name}
          </a>
        ) : (
          <a className="pp-btn is-quiet" href={more ? `${live}#close` : live}>
            {more ? 'Pick another' : 'Open the live page'}
          </a>
        )}
      </span>
    </div>
  )
}

/* ---------- the plan ---------- */

export function PAsks({ title, lede, rows }: Of<'asks'>) {
  return (
    <>
      <Head title={title} lede={lede} />
      <Ex>
        <ol className="pp-asks">
          {rows.map((r) => (
            <li key={r.ask}>
              <q>{r.ask}</q>
              <p>
                <Strong text={r.answer} />
              </p>
            </li>
          ))}
        </ol>
      </Ex>
    </>
  )
}

export function PIncluded({ title, lede, note, items, client, targets, example, site, callWord }: Of<'included'>) {
  return (
    <>
      <Head title={title} lede={lede} />
      <Ex>
        <ul className={cx('pp-inc', `is-${Math.min(6, items.length)}`)}>
          {items.slice(0, 6).map((it) => (
            <li key={it.title}>
              <div className="pp-inc-art" aria-hidden>
                <Mini kind={it.kind} client={client} targets={targets} sample={it.sample} example={example} site={site} callWord={callWord} />
              </div>
              <h3>
                <Whole text={it.title} />
              </h3>
              <p>{it.line}</p>
              {it.meta && <small>{it.meta}</small>}
            </li>
          ))}
        </ul>
        {items.length > 6 && <p className="pp-note">Also in the plan: {listed(items.slice(6).map((it) => it.title))}.</p>}
        {note && <p className="pp-note">{note}</p>}
      </Ex>
    </>
  )
}

export function PSystem({ title, lede, note, steps, built, sold, soldBy, loop, client, targets, example, site, callWord }: Of<'system'>) {
  return (
    <>
      <Head title={title} lede={lede} />
      <Ex most={1.16}>
        <div className={cx('pp-build', loop && 'has-loop')}>
          <p className="pp-build-ours">{built}</p>
          <ol style={vars({ '--n': steps.length })}>
            {steps.map((s, i) => (
              <li key={s.name} className={cx(i === sold && 'is-sold')}>
                <div className="pp-build-art" aria-hidden>
                  <Mini kind={s.kind} client={client} targets={targets} sample={s.sample} example={example} site={site} callWord={callWord} />
                </div>
                <div>
                  <h3>
                    <Whole text={s.name} />
                  </h3>
                  <p>{s.line}</p>
                </div>
                {i === sold && <small>{soldBy}</small>}
              </li>
            ))}
          </ol>
          {loop && <p className="pp-build-loop">{loop}</p>}
        </div>
        {note && <p className="pp-note">{note}</p>}
      </Ex>
    </>
  )
}

export function PStack({ title, lede, note, days, groups }: Of<'stack'>) {
  return (
    <>
      <Head title={title} lede={lede} />
      <Ex most={1.12}>
        <div className="pp-parts">
          <div className="pp-parts-top">
            <span>Day 1</span>
            <span>Day {days}</span>
            <b>Yours to keep</b>
          </div>
          {groups.map((g, i) => (
            <section key={g.name || i}>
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
                    <span className={cx('pp-parts-bar', p.keep && 'is-kept')}>
                      <em>
                        {p.from}
                        {p.keep && <Tick />}
                      </em>
                      {!p.keep && <small>While we run it</small>}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
        {note && <p className="pp-note">{note}</p>}
      </Ex>
    </>
  )
}

/** The same launch with people of their own and with us, on one scale. */
export function PHire({ title, lede, note, hires, total, basis, ours, rows }: Of<'hire'>) {
  return (
    <>
      <Head title={title} lede={lede} />
      <Ex most={1.16}>
        <div className="pp-hire">
          <ul>
            <li style={vars({ '--of': 1 })}>
              <div>
                <h3>Your own people</h3>
                <p>{basis}</p>
              </div>
              <span className="pp-hire-bar">
                {hires.map((h) => (
                  <span key={h.who} style={vars({ '--part': (h.cost / total).toFixed(4) })}>
                    <Glyph art="person" />
                    <span>
                      {h.who} <b>{usd(h.cost)}</b>
                    </span>
                  </span>
                ))}
              </span>
              <strong>{usd(total)}</strong>
            </li>
            <li className="is-ours" style={vars({ '--of': (ours.fee / total).toFixed(4), '--cols': Math.ceil(ours.parts.length / 2) })}>
              <div>
                <h3>With us</h3>
                <p>{ours.basis}</p>
              </div>
              <span className="pp-hire-bar">
                <Keys parts={ours.parts} />
              </span>
              <strong>{usd(ours.fee)}</strong>
            </li>
          </ul>
          {rows.length > 0 && (
            <dl style={vars({ '--rows': rows.length })}>
              {rows.map((r) => (
                <div key={r.ask}>
                  <dt>{r.ask}</dt>
                  <dd>{r.theirs}</dd>
                  <dd className="is-ours">{r.ours}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
        {note && <p className="pp-note">{note}</p>}
      </Ex>
    </>
  )
}

/* ---------- the market ---------- */

export function PMarket({ title, lede, note, states, lanes, pins }: Of<'market'>) {
  const top = Math.max(...lanes.map((l) => l.value))
  return (
    <>
      <Head title={title} lede={lede} />
      <Ex className={cx('pp-market', !states.length && 'is-list')}>
        {states.length > 0 && <StateMap states={states} pins={pins} />}
        <ul className="pp-lanes">
          {lanes.map((l) => {
            const { lead, rest } = counted(l.size)
            return (
              <li key={l.name} style={vars({ '--share': (l.value / top).toFixed(4) })}>
                <span className="pp-lane-size">
                  {lead}
                  {rest && <small>{rest}</small>}
                </span>
                <span className="pp-lane-name">
                  {l.name}
                  {l.note && <small>{l.note}</small>}
                </span>
              </li>
            )
          })}
        </ul>
      </Ex>
      {note && <p className="pp-note">{note}</p>}
    </>
  )
}

/** The fact a buyer looks for first: who can say yes, or who owns it. */
const answer = (facts: Array<{ label: string; value: string }>) => facts.find((f) => /say yes|decide|signs|ask for/i.test(f.label)) ?? facts.find((f) => /owner/i.test(f.label)) ?? facts[0]

export function PTargets({ title, lede, note, items, gear }: Of<'targets'>) {
  return (
    <>
      <Head title={title} lede={lede} />
      <Ex>
        <ul className={cx('pp-targets', `is-${items.length}`)}>
          {items.map((t, i) => (
            <li key={t.name}>
              <Building kind={t.kind} seed={i + 2} gear={gear} />
              <div className="pp-target-name">
                {t.tag && <small>{t.tag}</small>}
                <h3>{t.name}</h3>
                {t.sub && <p>{t.sub}</p>}
              </div>
              <dl>
                {t.facts.slice(0, 3).map((f) => (
                  <div key={f.label} className={cx(f === answer(t.facts) && 'is-answer')}>
                    <dt>{f.label}</dt>
                    <dd>{f.value}</dd>
                  </div>
                ))}
              </dl>
              {t.why && <p className="pp-why">{t.why}</p>}
            </li>
          ))}
        </ul>
        {note && <p className="pp-note">{note}</p>}
      </Ex>
    </>
  )
}

export function PBench({ title, lede, note, ...s }: Of<'bench'>) {
  const most = s.upTo ?? s.people
  /* Paper has no room for 25 job titles, so five people are named and the rest stand behind them in full rows. */
  const named = most > 10 ? 5 : most
  const across = [10, 15, 19].find((n) => (most - named) % n === 0) ?? 10
  const lit = (i: number) => cx(i >= s.people && 'is-maybe')
  return (
    <>
      <Head title={title} lede={lede} />
      <Ex most={1.08}>
        <ul className="pp-bench">
          {Array.from({ length: named }, (_, i) => (
            <li key={i} className={lit(i)}>
              <Someone />
              <span>
                <b>{s.roles[i % s.roles.length]}</b>
                <small>{s.tie}</small>
              </span>
            </li>
          ))}
        </ul>
        {most > named && (
          <ul className="pp-bench-rest" style={{ gridTemplateColumns: `repeat(${across}, minmax(0, 1fr))` }}>
            {Array.from({ length: most - named }, (_, i) => (
              <li key={i} className={lit(named + i)}>
                <Someone />
              </li>
            ))}
          </ul>
        )}
        <p className="pp-bench-say">Your own account never sends a thing.</p>
        <TeamSums s={s} className="pp-bench-sum" />
        {note && <p className="pp-note">{note}</p>}
      </Ex>
    </>
  )
}

export function PGap({ title, lede, note, columns, rows, plan }: Of<'gap'>) {
  return (
    <>
      <Head title={title} lede={lede} />
      <Ex>
        <table className="pp-gap">
          <thead>
            <tr>
              <th scope="col" aria-label="Company" />
              {columns.map((c) => (
                <th scope="col" key={c}>
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {[...rows, ...(plan ? [plan] : [])].map((r) => (
              <tr key={r.name} className={cx(r === plan && 'is-plan')}>
                <th scope="row">
                  {r.name}
                  {r.note && <small>{r.note}</small>}
                </th>
                {columns.map((c, i) => {
                  const v = r.cells[i] ?? 'unseen'
                  return (
                    <td key={c}>
                      <span className={cx('pv-sig', `is-${v}`)} role="img" aria-label={SAY[v]} />
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="pp-key">
          {marks([...rows, ...(plan ? [plan] : [])]).map((k) => (
            <span key={k}>
              <i className={cx('pv-sig', `is-${k}`)} /> {SAY[k]}
            </span>
          ))}
        </p>
        {note && <p className="pp-note">{note}</p>}
      </Ex>
    </>
  )
}

/* ---------- results ---------- */

/** A whole number of things can be drawn one light each; money and multiples cannot. */
const whole = (big: string) => (/^\d[\d,]*$/.test(big) ? Number(big.replace(/,/g, '')) : 0)

export function PProof({ title, lede, note, lead: l, others }: Of<'proof'>) {
  const n = !l.series && !l.split ? whole(l.big) : 0
  const field = n >= 12 && n <= 900
  const drawn = l.series || l.split || field
  return (
    <>
      <Head title={title} lede={lede} />
      <Ex most={1.1} fills={others.length > 0}>
        <div className="pp-proof">
          <article className={cx('pp-lit pp-proof-lead', !drawn && 'is-words')} style={vars({ '--em': numeral(l.big).toFixed(3) })}>
            <div>
              <LogoMark logo={l.logo} name={l.client} dark height={28} />
              <p className="pp-proof-big">
                <b>{l.big}</b>
                <span>
                  {l.unit}
                  {l.span && ` ${l.span}`}
                </span>
              </p>
              <p>{l.story}</p>
              {l.replies && <Replies lines={l.replies} />}
            </div>
            {l.series && stackable(l.series) ? <Stacks series={l.series} split={l.split} /> : l.series ? <Bars series={l.series} /> : l.split ? <Split split={l.split} /> : field ? <Field count={n} /> : null}
          </article>
          {others.length === 1 &&
            others.map((o) => (
              <article key={o.client} className="pp-proof-side is-one">
                <div>
                  <LogoMark logo={o.logo} name={o.client} height={20} />
                  <p className="pp-proof-count">
                    <b>{o.big}</b>
                    <span>{[o.unit, o.span].filter(Boolean).join(' ')}</span>
                  </p>
                  <p>{o.story}</p>
                  {o.replies && <Replies lines={o.replies} />}
                </div>
                <div>
                  {o.from && (
                    <p className="pv-second-from">
                      {o.from.total.toLocaleString('en-US')} {o.from.unit}
                      {o.from.rate && <b>{o.from.rate}</b>}
                    </p>
                  )}
                  <Evidence p={o} />
                </div>
              </article>
            ))}
          {others.length > 1 && others.map((o) => (
            <article key={o.client} className="pp-proof-side">
              <LogoMark logo={o.logo} name={o.client} height={20} />
              <p className="pp-proof-count">
                <b>{o.big}</b>
                <span>
                  {o.unit}
                  {o.span && ` ${o.span}`}
                </span>
              </p>
              <Evidence p={o} />
              <p>{o.story}</p>
              {o.replies && <Replies lines={o.replies} />}
            </article>
          ))}
        </div>
        {note && <p className="pp-note">{note}</p>}
      </Ex>
    </>
  )
}

export function PWork({ title, lede, note, pieces, brought }: Of<'work'>) {
  return (
    <>
      <Head title={title} lede={lede} />
      <Ex most={1.12}>
        <div className={cx('pp-work', !brought && 'is-wall')}>
          <Prints pieces={pieces} />
          {brought && <Tiles {...brought} />}
        </div>
        {note && <p className="pp-note">{note}</p>}
      </Ex>
    </>
  )
}

/** The same cards. On paper, hearing it is a link to the page that plays it. */
export function PVoices({ id, title, lede, people, call, more, intro, live }: Of<'voices'> & { live: string }) {
  return (
    <>
      <Head title={title} lede={lede} />
      <Ex most={1.14}>
        <div className={cx('pv-told', `is-${people.length}`)}>
          {people.map((p) => (
            <Told key={p.id} p={p}>
              {p.video && (
                <a className="pv-hear" href={`${live}#${id}`}>
                  <Hear />
                </a>
              )}
            </Told>
          ))}
        </div>
        {call.length > 0 && (
          <p className="pp-told-call">
            <b>{canCall(people, call)}</b> {more} <a href={intro}>Email me and I’ll connect you</a>
          </p>
        )}
      </Ex>
    </>
  )
}

function References({ people, intro, title = 'People you can call' }: { people: Person[]; intro: string; title?: string }) {
  if (!people.length) return null
  return (
    <div className="pp-refs">
      <header>
        <h3>{title}</h3>
        <p>
          <a href={intro}>Email me and I’ll connect you</a>
        </p>
      </header>
      <ul className={cx(people.length === 4 && 'is-4')}>
        {people.map((p) => (
          <li key={p.id}>
            <Face person={p} size={42} />
            <span>
              <b>{p.name}</b>
              {p.role}
              {p.result && <em>{p.result}</em>}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ---------- how it works ---------- */

export function PJourney({ title, lede, note, journey: j, gear }: Of<'journey'>) {
  return (
    <>
      <Head title={title} lede={lede ?? note ?? madeUp(j)} />
      <Ex>
        <ol className="pp-steps">
          {j.steps.map((s) => (
            <li key={s.id}>
              <div className="pp-step-copy">
                <h3>{s.title}</h3>
                <p>
                  <b>You:</b> {s.you.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}
                </p>
              </div>
              <Scene id={s.id} j={j} gear={gear} />
            </li>
          ))}
        </ol>
      </Ex>
    </>
  )
}

function Scene({ id, j, gear }: { id: Journey['steps'][number]['id']; j: Journey; gear: Of<'journey'>['gear'] }) {
  if (id === 'find')
    return (
      <div className="pp-scene pp-find">
        <Building kind={j.target.kind} seed={2} gear={j.report ? undefined : gear} />
        <dl>
          <div>
            <dt>{j.target.place}</dt>
            <dd>{j.target.name}</dd>
          </div>
          <div>
            <dt>{j.target.found.label}</dt>
            <dd>{j.target.found.value}</dd>
          </div>
          <div>
            <dt>{j.target.ask}</dt>
            <dd className="pp-ok">
              <Tick />
              {j.target.person ?? 'Decision maker found'}
            </dd>
          </div>
        </dl>
      </div>
    )
  if (id === 'write' && j.ad)
    return (
      <div className="pp-scene pp-ad">
        <AdPicture site={j.target.kind} text={j.ad.picture} />
        <div>
          {j.ad.lines.map((l) => (
            <p key={l}>{l}</p>
          ))}
          <p className="pp-ad-go">
            <b>{j.ad.headline}</b>
            <span>{j.ad.button}</span>
          </p>
        </div>
      </div>
    )
  if (id === 'reply' && j.form)
    return (
      <dl className="pp-scene pp-form">
        {j.form.map(([q, a]) => (
          <div key={q}>
            <dt>{q}</dt>
            <dd>{a}</dd>
          </div>
        ))}
      </dl>
    )
  if (id === 'write')
    return (
      <div className="pp-scene pp-mail">
        <p className="pp-mail-top">
          <span>To {j.email.to}</span>
          <b>{j.email.subject}</b>
        </p>
        {j.email.body.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
    )
  /* The step above already shows our first message, so this one opens with their answer. */
  if (id === 'reply')
    return (
      <ol className="pp-scene pp-chat">
        {j.thread.slice(j.thread[0]?.from === 'us' && j.thread.length > 2 ? 1 : 0).map((m, i) => (
          <li key={i} className={m.from}>
            {m.text}
          </li>
        ))}
      </ol>
    )
  if (id === 'check')
    return (
      <ul className="pp-scene pp-rules">
        {j.rules.map((r) => (
          <li key={r}>
            <Tick />
            {r}
          </li>
        ))}
        <li className="is-out">
          <Cross />
          {j.miss}
        </li>
      </ul>
    )
  if (id === 'learn' && j.report) {
    const most = Math.max(...j.report.rows.map((r) => r.calls))
    return (
      <div className="pp-scene pp-learn">
        <Building kind={j.target.kind} seed={2} gear={gear} signed />
        <div>
          <ul>
            {j.report.rows.map((r, i) => (
              <li key={r.name}>
                <b>{r.name}</b>
                <span>{signedOf(r)}{!i && ' calls signed'}</span>
                <Lights total={r.calls} lit={r.signed} columns={most} />
              </li>
            ))}
          </ul>
          <p>{j.report.next}</p>
        </div>
      </div>
    )
  }
  return (
    <div className="pp-scene pp-booked">
      <div className="pp-event">
        <b>
          <Whole text={j.event.title} />
        </b>
        <span>{j.event.when}</span>
        <span>{j.event.who}</span>
      </div>
      <ul>
        {(j.event.notes.length ? j.event.notes : ['The full conversation', 'What they asked for', 'Why they fit your rules']).map((n) => (
          <li key={n}>
            <Tick />
            {n}
          </li>
        ))}
      </ul>
    </div>
  )
}

export function PFunnel({ title, lede, note, steps, calls, unit, guaranteed, client }: Of<'funnel'>) {
  const counts = steps.map((s) => countOf(s.value))
  const drawn = steps.some((s) => s.value)
  return (
    <>
      <Head title={title} lede={lede} />
      <Ex>
        {drawn ? (
          <ol className="pp-counted" style={vars({ '--n': steps.length })}>
            {steps.map((s, i) => {
              const r = i ? rate(counts[i - 1], counts[i]) : undefined
              return (
                <li key={s.title} className={cx(s.highlight && 'is-hot')}>
                  <div className="pp-counted-field">{(i === 0 || r) && <Kept rate={r} hot={s.highlight} shape={1.5} />}</div>
                  <p>{r ? r.words : i ? '' : 'Everyone'}</p>
                  <b>{s.value}</b>
                  <h3>{s.title}</h3>
                  <p>{s.detail}</p>
                  {s.fix && <p className="is-fix">{s.fix}</p>}
                </li>
              )
            })}
          </ol>
        ) : (
          <ol className="pp-funnel">
            {steps.map((s) => (
              <li key={s.title} className={cx(s.highlight && 'is-hot')}>
                <h3>{s.title}</h3>
                <p>{[s.detail, s.fix].filter(Boolean).join(' ')}</p>
              </li>
            ))}
          </ol>
        )}
        {!drawn && calls ? (
          <div className="pp-road-end">
            <p>
              <b>{client}’s calendar</b> {calls} {unit} {guaranteed ? 'guaranteed' : 'is the target'}
            </p>
            <Lights total={calls} lit={calls} columns={calls > 20 ? Math.ceil(calls / 2) : calls} />
          </div>
        ) : null}
        {note && <p className="pp-note">{note}</p>}
      </Ex>
    </>
  )
}

/* ---------- the money ---------- */

export function PNumbers({ title, lede, note, numbers, live }: Of<'numbers'> & { live: string }) {
  const even = breakEven(numbers)
  const lead = numbers.preset === 'outbound' ? (numbers.options.find((o) => o.recommended) ?? numbers.options[0]) : undefined
  const ads = lead?.ads
  return (
    <>
      <Head title={title} lede={lede} />
      <Ex>
        {numbers.preset === 'paid' ? <PaidSums n={numbers} /> : <OutboundSums n={numbers} />}
        {even?.later && (
          <p className="pp-even">
            <span>
              <b>{even.big}</b> {/^One/.test(even.big) ? 'pays' : 'pay'} for all of it{ads ? ', ads included' : ''}.{even.odds && ` That’s ${even.odds}.`}
            </span>
            <span>
              <Strong text={even.later.replace(/^(.+?) (covers?) /, '*$1* $2 ')} />
            </span>
          </p>
        )}
        <p className="pp-note">
          {ads ? `${usd(ads + lead!.fee)} is the ${usd(lead!.fee)} fee and ${usd(ads)} in ads. ` : ''}
          {numbers.preset === 'outbound' && `Each ${numbers.dealWord} at ${usd(numbers.acv)} with ${percent(numbers.margin)} margin${numbers.upfrontGp ? ` and ${usd(numbers.upfrontGp)} upfront` : ''}. `}
          {numbers.preset === 'paid' && `${usd(numbers.adSpend)} a month in ads at ${usd(numbers.costPerApp)} an application, ${numbers.show}% showing up, ${usd(numbers.offer)} a ${numbers.dealWord}. `}
          {note ? `${note} ` : ''}
          <a href={`${live}#calculator`}>Try your own numbers on the live page</a>
        </p>
      </Ex>
    </>
  )
}

interface Case {
  rate: number
  won: number
  made: number
}

/** The same sum at three close rates, beside a field where one light is one call or one application. */
function Sums({ word, field, line, cases, base, made, out }: { word: string; field: ReactNode; line: ReactNode; cases: Case[]; base: number; made: string; out: number }) {
  const at = cases.find((c) => c.rate === base) ?? cases[0]
  const high = Math.max(at.made, out)
  const row = (label: string, value: (c: Case) => ReactNode, last?: boolean) => (
    <tr className={cx(last && 'is-last')}>
      <th scope="row">{label}</th>
      {cases.map((c) => (
        <td key={c.rate} className={cx(c.rate === base && 'is-base')}>
          {value(c)}
        </td>
      ))}
    </tr>
  )
  return (
    <div className="pp-sums">
      <div className="pp-sums-field">
        {field}
        <p>{line}</p>
      </div>
      <table>
        <thead>
          <tr>
            <th scope="col">If you close</th>
            {cases.map((c) => (
              <th scope="col" key={c.rate} className={cx(c.rate === base && 'is-base')}>
                {c.rate}%
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {row(`${word.charAt(0).toUpperCase() + word.slice(1)}s you win`, (c) => round1(c.won))}
          {row(made, (c) => shortUsd(c.made))}
          {row(`Left after the ${usd(out)}`, (c) => (c.made >= out ? shortUsd(c.made - out) : 'Not covered'), true)}
        </tbody>
      </table>
      <div className="pp-extra pp-scale">
        <p style={vars({ '--share': (out / high).toFixed(4) })}>
          What you pay
          <span>
            <i />
            <b>{usd(out)}</b>
          </span>
        </p>
        <p className="is-made" style={vars({ '--share': (at.made / high).toFixed(4) })}>
          {made} at {base}%
          <span>
            <i />
            <b>{usd(Math.round(at.made))}</b>
          </span>
        </p>
      </div>
    </div>
  )
}

/** A third under and a third over the close rate they told us. */
const around = (close: number) => [Math.max(1, Math.round((close * 2) / 3)), close, Math.min(100, Math.round((close * 4) / 3))].filter((v, i, all) => all.indexOf(v) === i)
const count = (v: number, word: string) => `${round1(v)} ${word}${round1(v) === '1' ? '' : 's'}`

function OutboundSums({ n }: { n: OutboundNumbers }) {
  const o = n.options.find((x) => x.recommended) ?? n.options[0]
  const at = (rate: number) => outbound(n, o, o.floor, rate, n.acv, n.margin)
  const won = at(n.close).customers
  const whole = Math.floor(won + 1e-9)
  return (
    <Sums
      word={n.dealWord}
      base={n.close}
      made="Gross profit"
      out={at(n.close).outlay}
      cases={around(n.close).map((r) => ({ rate: r, won: at(r).customers, made: at(r).profit }))}
      field={
        <span className="pv-lights" style={vars({ '--cols': o.floor > 30 ? 10 : o.floor > 14 ? 8 : 6 })} aria-hidden>
          {Array.from({ length: o.floor }, (_, i) => (
            <i key={i} className={i < whole ? 'on' : i === whole && won - whole > 0.04 ? 'mid' : undefined} />
          ))}
        </span>
      }
      line={
        <>
          <b>{count(won, n.dealWord)}</b> from {o.floor} {n.callWord}, if you close {n.close}%.
        </>
      }
    />
  )
}

function PaidSums({ n }: { n: PaidNumbers }) {
  const at = (rate: number) => paid(n.fee, n.adSpend, n.costPerApp, n.show, rate, n.offer, n.margin)
  const r = at(n.close)
  const per = Math.max(1, Math.ceil(r.applications / 80))
  const total = Math.max(1, Math.round(r.applications / per))
  const won = r.customers / per
  const whole = Math.floor(won + 1e-9)
  return (
    <Sums
      word={n.dealWord}
      base={n.close}
      made={`${n.margin ? 'Gross profit' : 'New business'} a month`}
      out={r.outlay}
      cases={around(n.close).map((c) => ({ rate: c, won: at(c).customers, made: at(c).earned }))}
      field={
        <span className="pv-lights" style={vars({ '--cols': total > 30 ? 10 : total > 14 ? 8 : 6 })} aria-hidden>
          {Array.from({ length: total }, (_, i) => (
            <i key={i} className={i < whole ? 'on' : i === whole && won - whole > 0.04 ? 'mid' : i < Math.round(r.showed / per) ? 'came' : undefined} />
          ))}
        </span>
      }
      line={
        <>
          <b>{count(r.customers, n.dealWord)} a month</b> from {round1(r.showed)} {n.callWord} and {round1(r.applications)} applications.{per > 1 ? ` One light is ${per} applications.` : ''}
        </>
      }
    />
  )
}

export function PPrice({ title, lede, note, options, parts, start }: Of<'price'> & { start?: Start }) {
  return (
    <>
      <Head title={title} lede={lede} />
      <Ex>
        <Deals
          options={options}
          parts={parts}
          act={(o, quiet) =>
            start && (
              <a className={cx('pp-btn', quiet && 'is-quiet')} href={replyLink(start, o)}>
                Start with {o.name}
              </a>
            )
          }
        />
        <Ways options={options} row={36} />
        {note && <p className="pp-note">{note}</p>}
      </Ex>
    </>
  )
}

export function PGuarantee(s: Of<'guarantee'>) {
  const { title, lede, note, options, callWord, written, terms, counts, strikes } = s
  const o = options.find((x) => x.recommended) ?? options[0]
  return (
    <>
      <Head title={title} lede={lede} />
      <Ex>
        <div className={cx('pp-guard', !o && 'is-written')}>
          {o ? <Refund {...s} o={o} /> : <p className="pp-guard-written">{written ?? terms}</p>}
          {(counts.length > 0 || (o && terms)) && (
            <div className="pp-guard-rules">
              {counts.length > 0 && (
                <>
                  <h3>
                    What counts as a {singular(callWord)}
                    {strikes && <small>{LAST_WORD}</small>}
                  </h3>
                  <ul>
                    {counts.map((r) => (
                      <li key={r}>
                        <Tick />
                        {r}
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {terms && (o || written) && (
                <p className="pp-terms">
                  {terms} {strikes && strike(singular(callWord))}
                </p>
              )}
            </div>
          )}
          {!o && written && terms && !counts.length && <p className="pp-terms">{terms}</p>}
        </div>
        {note && <p className="pp-note">{note}</p>}
      </Ex>
    </>
  )
}

function Refund({ options, callWord, written, alternative, freeFor, only, o }: Of<'guarantee'> & { o: Of<'guarantee'>['options'][number] }) {
  const got = shortOf(o.calls)
  const missed = o.calls - got
  const others = otherRates(options, o)
  const columns = o.calls > 30 ? 10 : o.calls > 16 ? 8 : 6
  // The promise in the words of the agreement, so nothing in it depends on how we drew it. Six rows of tiles leave room for
  // it beside them. Fewer don't, so it runs the full width underneath.
  const beside = o.calls > columns * 5
  const promise = (
    <>
      {(written || alternative) && <p className="pp-guard-or">{written ?? 'Or keep the money in, and we keep working free. You choose.'}</p>}
      {only && <p className="pp-terms">The refund comes with {only}.</p>}
    </>
  )
  return (
    <>
      <div>
        <Lights total={o.calls} lit={got} columns={columns} />
        <p>
          Say we book {got} of {o.calls} {callWord}.
        </p>
      </div>
      <div className="pp-guard-out">
        <p className="pp-guard-big">
          <b>{exact(refund(o, got))}</b> back to you
        </p>
        <p>
          {missed} {missed === 1 ? singular(callWord) : callWord} short{o.share ? ` of ${o.calls}, so ${part(missed, o.calls)} of your fee comes back` : `, at ${exact(o.perMiss)} each`}
          {o.cap === undefined ? '' : `, up to ${exact(o.cap)}`}
          {others.length > 0 && <Whole text={` (${listed(others)})`} />}.
        </p>
        {beside && promise}
      </div>
      {!beside && promise}
    </>
  )
}

/* ---------- the start ---------- */

/** When the people to call are printed under the client quotes, this heading stops promising them. */
const withoutCalls = (title: string) => title.replace(/(?:\.\s+\*?And|,?\s+\*?and)\s+(?:who|[\w-]+\s+clients?)\s+you\s+can\s+(?:ask|call)\b.*$/i, '.')

export function PPeople({ title, lede, team, references, rhythm, client, targets, intro, callWord }: Of<'people'>) {
  const [first, ...rest] = team
  return (
    <>
      <Head title={references.length ? title : withoutCalls(title)} lede={lede} />
      <Ex>
        <div className="pp-people">
          <article className="pp-lead">
            {first.portrait && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={first.portrait} alt={first.name} />
            )}
            <div>
              <h3>{first.name}</h3>
              <p className="pp-role">{first.role}</p>
              {first.proof && <p>{first.proof}</p>}
            </div>
          </article>
          {rest.map((p) => (
            <article key={p.id}>
              {p.art && (
                <div className="pp-mini" aria-hidden>
                  <Mini kind={p.art} client={client} targets={targets} stops={p.stops} callWord={callWord} />
                </div>
              )}
              <h3>{p.name}</h3>
              <p className="pp-role">{p.role}</p>
              {p.proof && <p>{p.proof}</p>}
            </article>
          ))}
        </div>
        {rhythm.length > 0 && (
          <ol className="pp-rhythm" style={vars({ '--n': rhythm.length })}>
            {rhythm.map((r) => (
              <li key={r.when}>
                <h3>{r.when}</h3>
                <p>{r.what}</p>
              </li>
            ))}
          </ol>
        )}
      </Ex>
      <References people={references} intro={intro} />
    </>
  )
}

export function PFaq({ title, lede, items, ask }: Of<'faq'>) {
  return (
    <>
      <Head title={title} lede={lede} />
      <Ex>
        <dl className="pp-faq">
          {items.map((f) => (
            <div key={f.q}>
              <dt>{f.q}</dt>
              <dd><Whole text={f.a} /></dd>
            </div>
          ))}
          {ask && items.length % 2 === 1 && (
            <div>
              <dt>Something else?</dt>
              <dd>
                Email me at <a href={askLink(ask.email, ask.client)}>{ask.email}</a> and I’ll answer it myself.
              </dd>
            </div>
          )}
        </dl>
      </Ex>
    </>
  )
}

function Phases({ phases }: { phases: Start['phases'] }) {
  return (
    <ol className="pp-phases" style={vars({ '--n': phases.length })}>
      {phases.map((p) => {
        const [name, dates] = p.when.split(/\s*·\s*/)
        return (
          <li key={p.title}>
            <b>{dates ?? name}</b>
            <h3>{p.title}</h3>
            {p.items.length > 0 && <p>{p.items.join(' ')}</p>}
          </li>
        )
      })}
    </ol>
  )
}

/** On the page the buyer taps and the email writes itself. On paper the email is printed with its blanks, and the button
 *  opens that same email. The launch dates are on the summary page, so they are not printed twice. */
export function PStart(s: Start) {
  const asking = s.questions.filter((q) => q.trim().endsWith('?')).length * 2 >= s.questions.length
  const [pick, ...others] = [...s.options].sort((a, b) => Number(b.recommended) - Number(a.recommended))
  const [name, ...role] = s.signature.split(/,\s*/)
  const leadAction = s.sign
    ? 'Click Review and sign on the right to open the agreement.'
    : `Click ${s.options.length === 2 ? 'either' : s.options.length > 2 ? 'a' : 'the'} Start button on the right to open this email, add your start week, and send it.`
  return (
    <>
      <Head title={s.title} lede={s.lede && `${leadAction} ${s.lede.replace(/^(?:Tap|Press)\b[^.]*\.\s*/i, '')}`} />
      <Ex>
        <div className="pp-start">
          <div className="pp-letter">
            <p className="pp-letter-top">
              <span>To {s.email}</span>
              <b>{yesSubject(s.client, pick)}</b>
            </p>
            {reply(s, pick).map((p, i) => (
              <p key={i}>{p.map((b, j) => (b.blank ? <i key={j} /> : b.mine ? <b key={j}>{b.text}</b> : b.text))}</p>
            ))}
          </div>
          <div className="pp-go">
            <div className="pp-sign">
              <Face person={{ ...SENDER, name }} size={62} />
              <span>
                <b>{name}</b>
                {role.join(', ')}
              </span>
            </div>
            {s.sign ? (
              <a className="pp-btn" href={s.sign}>
                Review and sign
              </a>
            ) : (
              <>
                <a className="pp-btn" href={replyLink(s, pick)}>
                  <span>
                    <Whole text={pick ? `Start with ${pick.name}` : 'Send this email'} />
                  </span>
                </a>
                {others.map((o) => (
                  <a key={o.name} className="pp-btn is-quiet" href={replyLink(s, o)}>
                    <span>
                      <Whole text={`Start with ${o.name}`} />
                    </span>
                  </a>
                ))}
              </>
            )}
            <a className="pp-btn is-quiet" href={s.booking}>
              Book a call
            </a>
          </div>
          {s.questions.length > 0 && (
            <div className="pp-need">
              <h3>{asking ? 'Questions to settle first' : 'Before we start'}</h3>
              <ul>
                {s.questions.map((q) => (
                  <li key={q}>
                    {asking ? (
                      <span className="pp-q" aria-hidden>
                        ?
                      </span>
                    ) : (
                      <Tick />
                    )}
                    {q}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Ex>
    </>
  )
}
