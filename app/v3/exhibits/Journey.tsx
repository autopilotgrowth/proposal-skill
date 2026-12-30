'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Journey as J, Screen } from '../types'
import { Cross, cx, Frame, Lights, Tick, vars, Whole } from '../ui/base'
import { AdInFeed } from '../ui/Ad'
import { madeUp, signedOf } from '../lib/summary'
import { Building, windowIn } from '../ui/Building'
import { useSeen, useWide } from '../ui/motion'

type Props = Extract<Screen, { kind: 'journey' }> & { client: string }

/** The stage on a laptop, in the page's own units. The drawing, the lines and the cards all share it. */
const STAGE = { w: 820, h: 540 }
/** Where the building stands in the first step, and how far it steps back while the messages are in front of it. */
const SITE = { x: 0, y: 6, w: 420, h: 440 }
const BACK = { x: -20, y: 109, k: 0.7 }
const CARDS = { x: 500, tops: [172, 270] }
const PANEL = 290
/** Where the line from the signed place meets the report: the left edge of the card, level with its first row. */
const REPORT = { x: 452, y: 138 }

/** The room a second or third line of the first card's fact needs, shared between moving that card up and the next one down. */
const more = (fact: string) => (Math.min(3, Math.ceil(fact.length / 31)) - 1) * 23.6

/** One name followed to the calendar, or to a signed deal and a better list. The screen holds still and the reader's own scrolling moves the story.
 *  While presenting, or with less motion asked for, it is one screen with steps to press. */
export function Journey({ journey: j, client, gear }: Props) {
  const { steps } = j
  const [at, setAt] = useState(0)
  const [held, setHeld] = useState(false)
  const { ref: seenRef, seen, still } = useSeen<HTMLDivElement>()
  const wide = useWide()
  const root = useRef<HTMLDivElement | null>(null)

  /** What is holding still, and how much scrolling its parent leaves for it. The stylesheet decides both. */
  const pinned = useCallback(() => {
    for (const pin of [root.current, root.current?.closest<HTMLElement>('.pv-wrap')]) {
      if (!pin?.parentElement || getComputedStyle(pin).position !== 'sticky') continue
      const room = pin.parentElement.offsetHeight - pin.offsetHeight
      if (room > 200) return { pin, box: pin.parentElement, room }
    }
    return null
  }, [])

  useEffect(() => {
    let raf = 0
    const read = () => {
      raf = 0
      const p = pinned()
      if (!p) return
      const gone = (p.pin.getBoundingClientRect().top - p.box.getBoundingClientRect().top) / p.room
      const exact = Math.max(0, Math.min(steps.length - 0.001, gone * steps.length))
      setAt(Math.floor(exact))
      root.current?.style.setProperty('--f', (exact % 1).toFixed(3))
    }
    const later = () => {
      if (!raf) raf = requestAnimationFrame(read)
    }
    read()
    window.addEventListener('scroll', later, { passive: true })
    window.addEventListener('resize', later)
    return () => {
      window.removeEventListener('scroll', later)
      window.removeEventListener('resize', later)
      cancelAnimationFrame(raf)
    }
  }, [pinned, steps.length])

  const show = (i: number) => {
    const p = pinned()
    if (!p) {
      setHeld(true)
      setAt(i)
      return
    }
    const top = p.box.getBoundingClientRect().top + window.scrollY - (parseFloat(getComputedStyle(p.pin).top) || 0)
    window.scrollTo({ top: top + (p.room * (i + 0.5)) / steps.length })
  }

  /* Presenter keys arrive on the screen first: step here until the last step, then let the page move on. */
  useEffect(() => {
    const host = root.current?.closest('[data-screen]')
    if (!host) return
    const onStep = (e: Event) => {
      const next = at + (e as CustomEvent<{ by: number }>).detail.by
      if (next < 0 || next >= steps.length || pinned()) return
      e.preventDefault()
      setHeld(true)
      setAt(next)
    }
    host.addEventListener('pv:step', onStep)
    return () => host.removeEventListener('pv:step', onStep)
  }, [at, pinned, steps.length])

  /* A laptop window too short to hold the scene still turns it by itself until someone picks a step. */
  const turning = wide && seen && !still && !held
  useEffect(() => {
    if (!turning) return
    const t = setTimeout(() => {
      if (!pinned() && !document.documentElement.classList.contains('pv-present')) setAt((n) => (n + 1) % steps.length)
    }, 5200)
    return () => clearTimeout(t)
  }, [turning, at, pinned, steps.length])

  /* In an ad-led plan the ads need the whole stage, so the building bows out after the first step. */
  const stays = !j.ad
  const step = steps[at].id
  const signed = step === 'learn'
  const plan = dayPlan(j.event.when)
  const seat = windowIn(j.target.kind, SITE.w, SITE.h)
  const eye = { x: SITE.x + seat.x, y: SITE.y + seat.y }
  const back = { x: SITE.x + BACK.x + seat.x * BACK.k, y: SITE.y + BACK.y + seat.y * BACK.k }
  const extra = more(j.target.found.value)
  const tops = [CARDS.tops[0], CARDS.tops[1] + extra / 2]
  return (
    <div className="pv-way-track" ref={seenRef} style={vars({ '--steps': steps.length })}>
      <div className={cx('pv-way', stays && 'has-site', steps.length > 5 && 'is-six')} ref={root} data-step={step} style={vars({ '--tile': plan.top + plan.span / 2, '--more': extra })}>
        <ol className="pv-way-steps" data-rise>
          {steps.map((s, i) => (
            <li key={s.id} className={cx(i === at && 'on', i < at && 'done')}>
              <button type="button" aria-current={i === at ? 'step' : undefined} onClick={() => show(i)}>
                <b>{s.title}</b>
                <small>
                  <em>You:</em> {s.you.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}
                </small>
              </button>
              <div className="pv-way-more">
                <div>
                  <p>{s.body}</p>
                </div>
              </div>
            </li>
          ))}
        </ol>
        <span className="pv-way-bars" aria-hidden>
          {steps.map((s, i) => (
            <i key={s.id} className={cx(i === at && 'on', i < at && 'done')} />
          ))}
        </span>
        <div className="pv-stage" data-rise style={vars({ '--d': 2 })}>
          {/* What they sell goes up when the place signs. A walkthrough that ends at the call has it there from the start. */}
          <div className="pv-way-site">
            <Building kind={j.target.kind} seed={2} gear={j.report && !signed ? undefined : gear} signed={signed} theirs />
          </div>
          <svg className="pv-wire" viewBox={`0 0 ${STAGE.w} ${STAGE.h}`} aria-hidden>
            <g className={cx(step === 'find' && 'on')}>
              {tops.map((top) => (
                <path key={top} d={branch(eye, { x: CARDS.x, y: top })} pathLength={1} />
              ))}
              {tops.map((top) => (
                <circle key={top} cx={CARDS.x} cy={top} r={4} />
              ))}
            </g>
            {stays && back.x < PANEL - 12 && (
              <>
                <path className={cx('is-short', step === 'write' && 'on')} d={`M${PANEL} ${back.y}H${back.x + 14}`} pathLength={1} />
                <path className={cx('is-short', step === 'reply' && 'on')} d={`M${back.x + 14} ${back.y}H${PANEL}`} pathLength={1} />
              </>
            )}
            {j.report && (
              <g className={cx(signed && 'on')}>
                <path d={branch(eye, REPORT)} pathLength={1} />
                <circle cx={REPORT.x} cy={REPORT.y} r={4} />
              </g>
            )}
          </svg>
          {steps.map((s, i) => (
            <div key={s.id} className={cx('pv-scene', `is-${s.id}`, i === at && 'on')}>
              <Scene id={s.id} j={j} client={client} plan={plan} />
            </div>
          ))}
          <p className="pv-stage-note">{madeUp(j)}</p>
        </div>
      </div>
    </div>
  )
}

/** From their window across to a card, turning two soft corners on the way. */
function branch(from: { x: number; y: number }, to: { x: number; y: number }) {
  const mid = Math.max(from.x + 30, to.x - 52)
  const drop = to.y - from.y
  const r = 12
  const s = Math.sign(drop)
  if (Math.abs(drop) < 2 * r) return `M${from.x} ${from.y}H${mid - 24}C${mid} ${from.y} ${mid} ${to.y} ${mid + 24} ${to.y}H${to.x}`
  return `M${from.x} ${from.y}H${mid - r}Q${mid} ${from.y} ${mid} ${from.y + s * r}V${to.y - s * r}Q${mid} ${to.y} ${mid + r} ${to.y}H${to.x}`
}

interface DayPlan {
  day: string
  rows: string[]
  /** Half hours from the top of the picture to the call, and how many it lasts. */
  top: number
  span: number
}

/** "Thursday, 10:30 to 11:00" as four half-hour rows, with the call in the second. */
function dayPlan(when: string): DayPlan {
  const day = when.match(/\b(?:mon|tues|wednes|thurs|fri|satur|sun)day\b/i)?.[0] ?? 'Thursday'
  const t = when.match(/(\d{1,2}):(\d\d)(?:\D+(\d{1,2}):(\d\d))?/)
  const start = t ? Number(t[1]) * 60 + Number(t[2]) : 630
  let end = t?.[3] ? Number(t[3]) * 60 + Number(t[4]) : start + 30
  if (end <= start) end += 720
  const from = Math.floor(start / 30) * 30 - 30
  const clock = (m: number) => `${((Math.floor(m / 60) + 11) % 12) + 1}:${String(m % 60).padStart(2, '0')}`
  return { day, rows: [0, 1, 2, 3].map((i) => clock(from + i * 30)), top: (start - from) / 30, span: Math.min(2, Math.max(1, (end - start) / 30)) }
}

function Scene({ id, j, client, plan }: { id: J['steps'][number]['id']; j: J; client: string; plan: DayPlan }) {
  if (id === 'find')
    return (
      <>
        <p className="pv-find-name">
          <b>
            <Whole text={j.target.name} />
          </b>
          {j.target.sub && <span>{j.target.sub}</span>}
        </p>
        <div className="pv-find-cards">
          <div className="pv-find-card">
            <small>{j.target.found.label}</small>
            <b>
              <Whole text={j.target.found.value} />
            </b>
          </div>
          <div className="pv-find-card is-person">
            <small>{j.target.ask}</small>
            <b>
              <Whole text={j.target.person ?? 'Decision maker found'} />
            </b>
            <span className="pv-find-ok">
              <Tick /> {j.ad ? 'In the audience you set' : 'Direct email checked'}
            </span>
            <span className="pv-find-ok">
              <Tick /> Not already your customer
            </span>
          </div>
        </div>
      </>
    )
  if (id === 'write' && j.ad) return <AdInFeed ad={j.ad} client={client} site={j.target.kind} />
  if (id === 'reply' && j.form)
    return (
      <Frame title={client} right="About two minutes" className="pv-form">
        <dl>
          {j.form.map(([q, a], i) => (
            <div key={q} style={vars({ '--i': i })}>
              <dt>{q}</dt>
              <dd>{a}</dd>
            </div>
          ))}
        </dl>
        <p className="pv-form-go">
          <span>{j.ad?.button ?? 'Apply'}</span>
        </p>
      </Frame>
    )
  if (id === 'write')
    return (
      <Frame
        title="New message"
        right={
          <>
            <Tick /> Approved by you
          </>
        }
        className={cx('pv-mail', j.email.body.join(' ').length > 340 && 'is-long')}
      >
        <dl>
          <div>
            <dt>From</dt>
            <dd>{j.email.from}</dd>
          </div>
          <div>
            <dt>To</dt>
            <dd>{j.email.to}</dd>
          </div>
          <div className="is-subject">
            <dt>Subject</dt>
            <dd>{j.email.subject}</dd>
          </div>
        </dl>
        <div className="pv-mail-body">
          {j.email.body.map((p, i) => (
            <p key={i} style={vars({ '--i': i })}>
              {p}
            </p>
          ))}
        </div>
      </Frame>
    )
  if (id === 'reply')
    return (
      <Frame title={<Whole text={j.target.name} />} right="Every inbox, daily" className={cx('pv-chat', j.thread.reduce((n, m) => n + m.text.length, 0) > 360 && 'is-long')}>
        <ol>
          {j.thread.map((m, i) => (
            <li key={i} className={m.from} style={vars({ '--i': i })}>
              {m.who && <small>{m.who}</small>}
              <span>{m.text}</span>
            </li>
          ))}
        </ol>
      </Frame>
    )
  if (id === 'check')
    return (
      <div className="pv-check">
        <Frame title="Your rules" right="Set at kickoff" className="pv-check-in">
          <ul>
            {j.rules.map((r, i) => (
              <li key={r} style={vars({ '--i': i })}>
                <Tick />
                {r}
              </li>
            ))}
          </ul>
          <p className="pv-check-yes">
            <span>
              <b>
                <Whole text={j.target.name} />
              </b>{' '}
              fits. Booking it.
            </span>
          </p>
        </Frame>
        <div className="pv-check-out">
          <Cross />
          <span>
            <b>{j.miss}</b>
            <em>Not a fit, so it never reaches you or your count.</em>
          </span>
        </div>
      </div>
    )
  if (id === 'learn' && j.report)
    return (
      <>
        <p className="pv-find-name">
          <b>
            <Whole text={j.target.name} />
          </b>
          <span className="is-signed">
            <Tick /> Signed
          </span>
        </p>
        <Report report={j.report} kind={j.target.kind} />
      </>
    )
  const notes = j.event.notes.length ? j.event.notes : ['The full conversation', 'What they asked for', 'Why they fit your rules']
  return (
    <>
      <Frame title={plan.day} right={client} className="pv-day">
        {plan.rows.map((t) => (
          <span key={t} className="pv-hour">
            {t}
          </span>
        ))}
        <div className="pv-event" style={vars({ '--top': plan.top, '--span': plan.span })}>
          <b>
            <Whole text={j.event.title} />
          </b>
          <span>{j.event.when}</span>
        </div>
      </Frame>
      <Frame title={j.crm.name} right="Synced" className="pv-crm">
        {j.crm.fields.length > 0 && (
          <dl>
            {j.crm.fields.slice(0, 4).map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>
                  <Whole text={v} />
                </dd>
              </div>
            ))}
          </dl>
        )}
        <ul>
          {[j.event.who, ...notes].map((n, i) => (
            <li key={n} style={vars({ '--i': i })}>
              <Tick />
              {n}
            </li>
          ))}
        </ul>
      </Frame>
    </>
  )
}

/** One tile is one call and a lit one signed, so the kind of buyer to find more of is the one with the most light in it. */
function Report({ report: r, kind }: { report: NonNullable<J['report']>; kind: J['target']['kind'] }) {
  const most = Math.max(...r.rows.map((x) => x.calls))
  return (
    <Frame title={r.name} right={r.when} className="pv-report">
      <ol>
        {r.rows.map((x, i) => (
          <li key={x.name} style={vars({ '--i': i })}>
            <b>{x.name}</b>
            <span>{signedOf(x)}{!i && <em> calls signed</em>}</span>
            <Lights total={x.calls} lit={x.signed} columns={most} />
          </li>
        ))}
      </ol>
      <div className="pv-report-next">
        <p>{r.next}</p>
        <span aria-hidden>
          {[3, 6, 4].map((seed) => (
            <Building key={seed} kind={kind} seed={seed} />
          ))}
        </span>
      </div>
    </Frame>
  )
}
