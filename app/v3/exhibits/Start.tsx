'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { BRAND } from '@/brand'
import type { Screen } from '../types'
import { dayOf, longDate, mondays, shortDate } from '../lib/dates'
import { apart, comesWith, partsIn, priced, type PassedOn } from '../lib/summary'
import { and, introLink, yes, yesLink, yesSubject, yesText } from '../lib/yes'
import { Arrow, cx, Face, Lights, Tick, vars } from '../ui/base'
import { useOption } from '../ui/choice'
import { Keys } from '../ui/Keys'
import { Road } from '../ui/Road'
import { Share } from '../ui/Share'

type Props = Extract<Screen, { kind: 'start' }>

/** Pick an option and a week, and the email that says yes is written. The launch dates below follow the week that was picked. */
export function Start({ lede, options, parts, callWord, phases, choices, questions, email, booking, sign, client, greeting, signature, callers, share }: Props & { share: PassedOn }) {
  const [pick, choosePick] = useOption(
    options.map((o) => o.name),
    Math.max(
      0,
      options.findIndex((o) => o.recommended),
    ),
  )
  const [weeks, setWeeks] = useState<Date[]>([])
  const [week, setWeek] = useState(0)
  const [chosen, setChosen] = useState<Record<string, string[]>>(() => Object.fromEntries(choices.map((c) => [c.label, c.picked])))
  const [copied, setCopied] = useState(false)
  /* Dates come from the reader's clock, so a page opened next month never offers last week. */
  useEffect(() => setWeeks(mondays(new Date())), [])
  /* A kickoff week is part of saying yes to a price. With no price here the email asks for a call instead. */
  const option = options[pick]
  const dated = Boolean(option) && phases.length > 0 && phases.every((p) => dayOf(p.when) !== null)
  const start = dated ? weeks[week] : undefined
  const letter = yes({
    option,
    week: start && longDate(start),
    choices: choices.flatMap((c) => (chosen[c.label]?.length ? [{ label: c.label, value: and(chosen[c.label]) }] : [])),
    greeting,
    only: options.length === 1,
  })
  const href = yesLink(email, client, letter, option)
  const [name, ...role] = signature.split(/,\s*/)

  /** Kept in the order the page lists them, whatever order they were tapped in. */
  const choose = (c: Props['choices'][number], option: string) =>
    setChosen((was) => {
      const now = was[c.label] ?? []
      const next = now.includes(option) ? now.filter((x) => x !== option) : c.many ? [...now, option] : [option]
      return { ...was, [c.label]: c.options.filter((x) => next.includes(x)) }
    })

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(yesText(letter))
      setCopied(true)
      setTimeout(() => setCopied(false), 2200)
    } catch {
      window.location.href = href
    }
  }

  return (
    <>
      <div className="pv-start">
        <div className="pv-start-pick" data-rise>
          {options.length > 1 && (
            <fieldset>
              <legend>Pick your option</legend>
              <div className={cx('pv-pick-row is-options', options.length > 2 && 'is-rows')} style={vars({ '--cols': parts.length })}>
                {options.map((o, i) => (
                  <Pick key={o.name} type="radio" name="pv-option" on={i === pick} onChange={() => choosePick(i)}>
                    <Plan o={o} parts={parts} callWord={callWord} />
                  </Pick>
                ))}
              </div>
            </fieldset>
          )}
          {options.length === 1 && (
            <div className="pv-start-set">
              <p>Your plan</p>
              <div className="pv-pick-row is-options" style={vars({ '--cols': parts.length })}>
                <div className="pv-choice on">
                  <Plan o={option} parts={parts} callWord={callWord} />
                </div>
              </div>
            </div>
          )}
          {dated && (
            <fieldset className={cx('pv-weeks', !weeks.length && 'is-wait')}>
              <legend>Pick your kickoff week</legend>
              <div className="pv-pick-row is-weeks">
                {(weeks.length ? weeks : [null, null, null, null]).map((d, i) => (
                  <Pick key={i} type="radio" name="pv-week" on={i === week} onChange={() => setWeek(i)}>
                    <b>{d ? shortDate(d) : `Week ${i + 1}`}</b>
                  </Pick>
                ))}
              </div>
            </fieldset>
          )}
          {choices.map((c) => (
            <fieldset key={c.label} className="pv-chips">
              <legend>{c.label}</legend>
              <div>
                {c.options.map((option) => (
                  <Pick key={option} type="checkbox" name={`pv-${c.label}`} on={Boolean(chosen[c.label]?.includes(option))} onChange={() => choose(c, option)}>
                    <b>{option}</b>
                  </Pick>
                ))}
              </div>
            </fieldset>
          ))}
          {questions.length > 0 && <Questions list={questions} />}
        </div>
        <div className="pv-yes" data-rise style={vars({ '--d': 2 })}>
          <header>
            <Face person={{ name, photo: BRAND.senderPhoto || undefined }} size={44} />
            <span>
              <b>To {name}</b>
              {role.join(', ')}
            </span>
            <button type="button" className="pv-textlink no-print" onClick={copy}>
              {copied ? 'Copied' : 'Copy'}
            </button>
          </header>
          <p className="pv-yes-subject">{yesSubject(client, option)}</p>
          <div className="pv-yes-body">
            {letter.map((p, i) => (
              <p key={i}>
                {p.map((b, j) =>
                  b.mine ? (
                    <b key={`${j}-${b.text}`} className="pv-yes-mine">
                      {b.text}
                    </b>
                  ) : (
                    b.text
                  ),
                )}
              </p>
            ))}
          </div>
          <div className="pv-yes-go no-print">
            {sign && (
              <a className="pv-btn is-big" href={sign} target="_blank" rel="noreferrer">
                Review and sign <Arrow />
              </a>
            )}
            {!option && (
              <a className="pv-btn is-big" href={booking} target="_blank" rel="noreferrer">
                Book a call <Arrow />
              </a>
            )}
            {!sign && (
              <a className={cx('pv-btn is-big', !option && 'is-quiet')} href={href}>
                Send this to {BRAND.senderFirstName} {option && <Arrow />}
              </a>
            )}
            {option && (
              <a className="pv-btn is-big is-quiet" href={booking} target="_blank" rel="noreferrer">
                Book a call
              </a>
            )}
            {lede && <p>{lede}</p>}
          </div>
        </div>
        <p className="pv-unsure no-print" data-rise style={vars({ '--d': 1 })}>
          <span>Not sure yet?</span>
          {callers.length > 0 && (
            <a className="pv-textlink" href={introLink(email, client, callers, greeting)}>
              Talk to one of our references first
            </a>
          )}
          <Share {...share} className="pv-textlink" />
        </p>
      </div>
      {phases.length > 0 && (
        <div className="pv-road-ahead" data-rise style={vars({ '--d': 3 })}>
          <Road phases={phases} start={start} />
        </div>
      )}
    </>
  )
}

/** What an option is, on the card that picks it: its price, the parts it builds, the calls it promises and what sets it apart. */
function Plan({ o, parts, callWord }: { o: Props['options'][number]; parts: Props['parts']; callWord: string }) {
  const { big, words, figure } = priced(o.price)
  return (
    <>
      <b>{o.name}</b>
      <span className={cx('pv-pick-price', !figure && 'is-words')}>
        <strong>{big}</strong> {words}
      </span>
      {o.then && !o.then.decide && (
        <span>
          then {o.then.price} from {o.then.from}
        </span>
      )}
      {parts.length > 0 ? <Keys parts={parts} has={comesWith(o)} /> : o.calls && o.calls <= 80 && <Lights total={o.calls} lit={o.calls} columns={10} />}
      <span className="pv-pick-gets">
        {o.calls && (
          <b>
            {o.calls}
            {o.atLeast && '+'} qualified {callWord}
          </b>
        )}
        {parts.length > 0 && <span>{apart(o, parts) ?? partsIn(o, parts)}</span>}
      </span>
    </>
  )
}

function Pick({ type, name, on, onChange, children }: { type: 'radio' | 'checkbox'; name: string; on: boolean; onChange: () => void; children: ReactNode }) {
  return (
    <label className={cx('pv-choice', on && 'on')}>
      <input type={type} name={name} checked={on} onChange={onChange} />
      {children}
    </label>
  )
}

/** Older proposals list what still has to be agreed instead of offering it as taps. */
function Questions({ list }: { list: string[] }) {
  const asking = list.filter((q) => q.trim().endsWith('?')).length * 2 >= list.length
  return (
    <div className="pv-need">
      <h3>{asking ? 'Questions to settle first' : 'Before we start'}</h3>
      <ul>
        {list.map((q) => (
          <li key={q}>
            {asking ? (
              <span className="pv-q" aria-hidden>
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
  )
}
