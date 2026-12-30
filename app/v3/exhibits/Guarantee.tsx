'use client'

import { useEffect, useRef, useState } from 'react'
import type { Screen } from '../types'
import { exact, lightRows, part, refund, shortOf } from '../lib/calc'
import { LAST_WORD, singular, strike } from '../lib/summary'
import { cx, Tick, vars } from '../ui/base'
import { useOption } from '../ui/choice'
import { useSeen } from '../ui/motion'

type Props = Extract<Screen, { kind: 'guarantee' }>

export function Guarantee(props: Props) {
  return props.options.length ? <Tested {...props} /> : <Written {...props} />
}

/** The promise, tested: it opens on every call booked and drops to a launch that comes up short, with the money coming back. */
function Tested({ options, callWord, written, terms, alternative, freeFor, counts, strikes, only }: Props) {
  const first = Math.max(
    0,
    options.findIndex((o) => o.recommended),
  )
  const [pick, choose] = useOption(
    options.map((o) => o.name),
    first,
  )
  const o = options[pick]
  const [booked, setBooked] = useState(shortOf(o.calls))
  const [mine, setMine] = useState(false)
  const { ref, seen, still } = useSeen<HTMLDivElement>('-18%')
  const taken = useRef(false)
  const opening = options[first].calls
  /* The first touch hands it over, wherever the run has got to. */
  useEffect(() => {
    if (still || taken.current) return
    if (!seen) {
      setBooked(opening)
      return
    }
    const rest = shortOf(opening)
    let raf = 0
    const timer = setTimeout(() => {
      const t0 = performance.now()
      const step = (t: number) => {
        if (taken.current) return
        const p = Math.min(1, (t - t0) / 1500)
        setBooked(Math.round(opening + (rest - opening) * (1 - Math.pow(1 - p, 3))))
        if (p < 1) raf = requestAnimationFrame(step)
      }
      raf = requestAnimationFrame(step)
    }, 900)
    return () => {
      clearTimeout(timer)
      cancelAnimationFrame(raf)
    }
  }, [seen, still, opening])
  /* Another option, picked here or anywhere else on the page, opens on its own short month. */
  const shown = useRef(pick)
  useEffect(() => {
    if (shown.current === pick) return
    shown.current = pick
    taken.current = true
    setBooked(shortOf(options[pick].calls))
  }, [pick, options])
  const take = (n: number) => {
    taken.current = true
    setMine(true)
    setBooked(n)
  }
  const got = Math.min(booked, o.calls)
  const missed = o.calls - got
  const back = refund(o, got)
  const one = singular(callWord)
  const { cols, shape } = lightRows(o.calls)
  return (
    <div className="pv-guard" data-rise ref={ref}>
      <div className="pv-guard-play">
        {options.length > 1 && (
          <div className="pv-seg is-row" role="radiogroup" aria-label="Option">
            {options.map((x, i) => (
              <button
                key={x.name}
                type="button"
                role="radio"
                aria-checked={i === pick}
                onClick={() => {
                  setMine(true)
                  choose(i)
                }}
              >
                {x.name}, {x.calls}&nbsp;{callWord}
              </button>
            ))}
          </div>
        )}
        <div className="pv-guard-field" style={vars({ '--cols': cols, '--shape': shape.toFixed(3) })} aria-hidden>
          {Array.from({ length: o.calls }, (_, i) => (
            <button type="button" tabIndex={-1} key={i} className={i < got ? 'on' : undefined} onClick={() => take(i + 1 === got ? i : i + 1)} />
          ))}
        </div>
        <label className="pv-slider">
          <span>
            Say we book
            <output>
              {got} of {o.calls} {callWord}
            </output>
          </span>
          <input type="range" min={0} max={o.calls} value={got} style={vars({ '--at': `${(got / o.calls) * 100}%` })} aria-valuetext={`${got} of ${o.calls} ${callWord}`} onChange={(e) => take(Number(e.target.value))} />
        </label>
      </div>
      <div className="pv-guard-out" aria-live={mine ? 'polite' : 'off'}>
        {missed > 0 ? (
          <>
            <p className="pv-guard-big">
              <b>{exact(back)}</b> back to you
            </p>
            <p className="pv-guard-sum">
              {got === 0 && back === o.fee
                ? `Not one ${one} booked, so the whole fee comes back.`
                : `${missed} ${missed === 1 ? one : callWord} short${o.share ? ` of ${o.calls}, so ${part(missed, o.calls)} of your fee comes back` : `, at ${exact(o.perMiss)} each`}${back === o.cap ? `, up to ${exact(o.cap)}` : ''}.`}
            </p>
          </>
        ) : (
          <>
            <p className="pv-guard-big">
              <b>All {o.calls}</b> booked
            </p>
            <p className="pv-guard-sum">That’s the number we’re signing up for.</p>
          </>
        )}
        {/* The promise in the words of the agreement, so nothing in it depends on how we drew it. */}
        {(written || alternative) && <p className="pv-guard-or">{written ?? 'Or keep the money in, and we keep working free. You choose.'}</p>}
        {only && <p className="pv-guard-terms">The refund comes with {only}.</p>}
      </div>
      <Rules counts={counts} one={one} terms={terms} strikes={strikes} />
    </div>
  )
}

/** A promise with no figure to draw is still the promise, so its own words stand where the refund would. */
function Written({ written, terms, counts, strikes, callWord }: Props) {
  return (
    <div className="pv-guard is-written" data-rise>
      <p className="pv-guard-written">{written ?? terms}</p>
      {written && terms && !counts.length && <p className="pv-guard-terms">{terms}</p>}
      {counts.length > 0 && <Rules counts={counts} one={singular(callWord)} terms={written ? terms : undefined} strikes={strikes} />}
    </div>
  )
}

/** What a call has to be before it counts, who decides when they disagree, and when the promise holds. */
function Rules({ counts, one, terms, strikes }: { counts: string[]; one: string; terms?: string; strikes: boolean }) {
  if (!counts.length && !terms) return null
  return (
    <div className={cx('pv-guard-rules', !(counts.length && terms) && 'is-alone')}>
      {counts.length > 0 && (
        <div>
          <h3>
            What counts as a {one}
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
        </div>
      )}
      {terms && (
        <div>
          <h3>The terms</h3>
          <p className="pv-guard-terms">
            {terms} {strikes && strike(one)}
          </p>
        </div>
      )}
    </div>
  )
}
