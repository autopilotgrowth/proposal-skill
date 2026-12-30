'use client'

import { useEffect, useRef, useState } from 'react'
import type { OutboundNumbers, PaidNumbers, Screen } from '../types'
import { callRange, carries, closeRange, exact, outbound, paid, refund, round1, shortUsd, usd } from '../lib/calc'
import { laterFee, oneIn } from '../lib/summary'
import { cx, vars } from '../ui/base'
import { useOption } from '../ui/choice'
import { Glide } from '../ui/motion'

type Props = Extract<Screen, { kind: 'numbers' }>

export function Numbers({ numbers }: Props) {
  return numbers.preset === 'paid' ? <Paid n={numbers} /> : <Outbound n={numbers} />
}

interface SliderProps {
  label: string
  hint?: string
  /** The hint says something just changed. */
  news?: boolean
  value: number
  min: number
  max: number
  step?: number
  show: string
  onChange: (n: number) => void
}

function Slider({ label, hint, news, value, min, max, step = 1, show, onChange }: SliderProps) {
  const at = max > min ? ((value - min) / (max - min)) * 100 : 0
  return (
    <label className="pv-slider">
      <span>
        <span>
          {label}
          {hint && <small className={news ? 'is-news' : undefined}>{hint}</small>}
        </span>
        <output>{show}</output>
      </span>
      <input type="range" min={min} max={max} step={step} value={value} aria-valuetext={show} style={vars({ '--at': `${at}%` })} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}

/** Tells the open tracker which numbers a buyer tried, so the follow-up can start from them. Picking an option on another
 *  screen also moves this one, so nothing is sent until somebody has touched the calculator itself. */
function useTelemetry(detail: Record<string, unknown>) {
  const touched = useRef(false)
  const key = JSON.stringify(detail)
  useEffect(() => {
    if (!touched.current) return
    const t = setTimeout(() => window.dispatchEvent(new CustomEvent('ap:proposal-calc', { detail: JSON.parse(key) })), 400)
    return () => clearTimeout(t)
  }, [key])
  const touch = () => {
    touched.current = true
  }
  return { onInput: touch, onClick: touch }
}

/** The options side by side, where two of them change the sum. */
function Options({ list, pick, choose }: { list: Array<{ name: string; line: string }>; pick: number; choose: (i: number) => void }) {
  return (
    <div className="pv-seg" role="radiogroup" aria-label="Option">
      {list.map((o, i) => (
        <button key={o.name} type="button" role="radio" aria-checked={i === pick} onClick={() => choose(i)}>
          {o.name}
          <small>{o.line}</small>
        </button>
      ))}
    </div>
  )
}

/** What comes in and what goes out on one scale, whichever of them is longer. */
function Bars({ made, paid }: { made: number; paid: number }) {
  const top = Math.max(made, paid, 1)
  return (
    <div className="pv-num-bars" aria-hidden>
      <i className="profit" style={vars({ '--long': (Math.max(0, made) / top).toFixed(4) })} />
      <i className="fee" style={vars({ '--long': (Math.max(0, paid) / top).toFixed(4) })} />
    </div>
  )
}

const many = (n: number, one: string) => (n === 1 ? `One ${one}` : `${n.toLocaleString('en-US')} ${one}s`)

function Outbound({ n }: { n: OutboundNumbers }) {
  const start = Math.max(
    0,
    n.options.findIndex((o) => o.recommended),
  )
  const [pick, choose] = useOption(
    n.options.map((o) => o.name),
    start,
  )
  const option = n.options[pick]
  const [calls, setCalls] = useState(option.floor)
  useEffect(() => setCalls(n.options[pick].floor), [pick, n.options])
  const [close, setClose] = useState(n.close)
  const [acv, setAcv] = useState(n.acv)
  const [margin, setMargin] = useState(n.margin)
  /* Under the number we promised, part of the fee comes back, so the sum is worked on what is left of it. */
  const back = option.perMiss && calls < option.floor ? refund({ calls: option.floor, perMiss: option.perMiss, cap: option.cap, share: option.share, fee: option.fee }, calls) : 0
  const fee = option.fee - back
  const r = outbound(n, { ...option, fee }, calls, close, acv, margin)
  const watch = useTelemetry({ selectedOption: option.name, monthlyFeeUsd: Math.round(option.fee / Math.max(1, n.months)), calls, acvUsd: acv, closeRatePct: close, marginPct: margin })

  const range = callRange(option)
  const rates = closeRange(n.close)
  const won = Math.floor(r.customers + 1e-9)
  const part = r.customers - won
  const need = Math.max(1, Math.ceil(r.breakEven - 1e-9))
  const odds = oneIn(calls, need, n.callWord)
  const later = option.then && carries(r.perCustomer, option.then.fee, n.dealWord)
  const rows = calls <= 14 ? 1 : calls <= 56 ? 2 : calls <= 105 ? 3 : 4
  /* It says what a miss gives back right beside the number that missed, on a line that's already there. A note of its own would
   *  move every slider in the middle of a drag. */
  const missed = option.guaranteed && calls < option.floor
  const promise = missed ? (back > 0 ? `${exact(back)} comes back` : `below the ${option.floor} guaranteed`) : option.guaranteed ? `${option.floor} guaranteed` : `${option.floor} is the target`
  return (
    <div className="pv-numbers" data-rise>
      <div className="pv-num-in" {...watch}>
        {n.options.length > 1 && <Options list={n.options.map((o) => ({ name: o.name, line: `${usd(o.fee)}, ${o.floor} ${n.callWord}` }))} pick={pick} choose={choose} />}
        <Slider label={`Qualified ${n.callWord}`} hint={promise} news={missed} value={calls} {...range} show={`${calls}`} onChange={setCalls} />
        <Slider label="How many you close" value={close} {...rates} show={`${close}%`} onChange={setClose} />
        <Slider label={`What one ${n.dealWord} pays you`} hint={n.upfrontGp > 0 ? `plus ${usd(n.upfrontGp)} profit up front` : undefined} value={acv} min={n.acvMin} max={n.acvMax} step={n.acvStep} show={usd(acv)} onChange={setAcv} />
        <Slider label="Your gross margin" value={margin} min={5} max={100} step={5} show={`${margin}%`} onChange={setMargin} />
      </div>
      <div className="pv-num-out" aria-live="polite">
        <div className="pv-num-field" style={vars({ '--cols': Math.ceil(calls / rows), '--rows': rows })} aria-hidden>
          {Array.from({ length: calls }, (_, i) => (
            <i key={i} className={cx(i < won && 'won', i === won && part > 0.04 && 'part')} style={vars(i === won ? { '--i': i, '--part': part.toFixed(3) } : { '--i': i })} />
          ))}
        </div>
        <p className="pv-num-line">
          <b>{round1(r.customers)}</b> new {n.dealWord}
          {r.customers === 1 ? '' : 's'} from {calls} {n.callWord}
        </p>
        <div className="pv-num-pay">
          <p>
            <b className="pv-num-profit">
              <Glide value={r.profit} format={shortUsd} />
            </b>
            <span>in gross profit{n.ltvYears <= 1 ? '' : ' in year one'}</span>
          </p>
          <Bars made={r.profit} paid={r.outlay} />
          <p className="pv-num-fee">
            <span>
              {usd(fee)} fee{back > 0 ? ' after the refund' : ''}
              {option.ads ? ` and ${usd(option.ads)} in ads` : ''}
            </span>
            <b>{r.outlay <= 0 ? 'Nothing to pay' : r.profit >= r.outlay ? `${shortUsd(r.profit - r.outlay)} more than ${option.ads ? 'you put in' : 'the fee'}` : `Below ${option.ads ? 'what you put in' : 'the fee'} at these numbers`}</b>
          </p>
        </div>
        <div className="pv-num-even">
          {Number.isFinite(need) ? (
            <p>
              <b>{many(need, n.dealWord)}</b> {need === 1 ? 'pays' : 'pay'} for all of it{option.ads ? ', ads included' : ''}.{odds && ` That’s ${odds}.`}
            </p>
          ) : (
            <p>At this margin no number of {n.dealWord}s pays for it.</p>
          )}
          {later && (
            <p>
              <b>{later}</b> {/^One/.test(later) ? 'covers' : 'cover'} {laterFee(option.then!, option.ads)}.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

function Paid({ n }: { n: PaidNumbers }) {
  const [spend, setSpend] = useState(n.adSpend)
  const [cpa, setCpa] = useState(n.costPerApp)
  const [show, setShow] = useState(n.show)
  const [close, setClose] = useState(n.close)
  const [offer, setOffer] = useState(n.offer)
  const [margin, setMargin] = useState(n.margin ?? 100)
  const fees = n.fees ?? []
  const [pick, choose] = useOption(
    fees.map((f) => f.name),
    Math.max(
      0,
      fees.findIndex((f) => f.fee === n.fee),
    ),
  )
  const fee = fees[pick]?.fee ?? n.fee
  const r = paid(fee, spend, cpa, show, close, offer, margin)
  const watch = useTelemetry({ ...(fees[pick] && { selectedOption: fees[pick].name }), adSpendUsd: spend, costPerAppUsd: cpa, showRatePct: show, closeRatePct: close, offerUsd: offer, ...(n.margin && { marginPct: margin }) })
  /* One light is one application until there are too many to see. */
  const per = Math.max(1, Math.ceil(r.applications / 126))
  const tiles = Math.max(1, Math.round(r.applications / per))
  const came = Math.min(tiles, Math.round(r.showed / per))
  const signed = r.customers / per
  const won = Math.floor(signed + 1e-9)
  const part = signed - won
  const rows = tiles <= 14 ? 1 : tiles <= 56 ? 2 : tiles <= 105 ? 3 : 4
  const need = Math.max(1, Math.ceil(r.breakEven - 1e-9))
  return (
    <div className="pv-numbers" data-rise>
      <div className="pv-num-in" {...watch}>
        {fees.length > 1 && <Options list={fees.map((f) => ({ name: f.name, line: `${usd(f.fee)} a month` }))} pick={pick} choose={choose} />}
        <Slider label="Ad spend a month" value={spend} min={Math.min(1000, n.adSpend)} max={n.adSpendMax} step={500} show={usd(spend)} onChange={setSpend} />
        <Slider label="Cost per application" value={cpa} min={10} max={Math.max(500, n.costPerApp * 2)} step={5} show={usd(cpa)} onChange={setCpa} />
        <Slider label="Show rate" value={show} min={20} max={100} show={`${show}%`} onChange={setShow} />
        <Slider label="Close rate" value={close} min={1} max={80} show={`${close}%`} onChange={setClose} />
        <Slider label={`What one ${n.dealWord} pays you`} value={offer} min={1000} max={n.offerMax} step={500} show={usd(offer)} onChange={setOffer} />
        {n.margin && <Slider label="Your gross margin" value={margin} min={5} max={100} step={5} show={`${margin}%`} onChange={setMargin} />}
      </div>
      <div className="pv-num-out" aria-live="polite">
        <div className="pv-num-field" style={vars({ '--cols': Math.ceil(tiles / rows), '--rows': rows })} aria-hidden>
          {Array.from({ length: tiles }, (_, i) => (
            <i key={i} className={cx(i < won ? 'won' : i < came && 'came', i === won && part > 0.04 && 'part')} style={vars(i === won ? { '--i': i, '--part': part.toFixed(3) } : { '--i': i })} />
          ))}
        </div>
        <p className="pv-num-line">
          <b className="is-won">
            {round1(r.customers)} new {n.dealWord}
            {round1(r.customers) === '1' ? '' : 's'}
          </b>{' '}
          from <b>
            {round1(r.showed)} {n.callWord}
          </b>{' '}
          and {round1(r.applications)} applications
          {per > 1 && <small>One light is {per} applications.</small>}
        </p>
        <div className="pv-num-pay">
          <p>
            <b className="pv-num-profit">
              <Glide value={r.earned} format={shortUsd} />
            </b>
            <span>{n.margin ? 'in gross profit' : 'in new business'} a month</span>
          </p>
          <Bars made={r.earned} paid={r.outlay} />
          <p className="pv-num-fee">
            <span>
              {usd(r.outlay)} in ads{fee ? ' and fee' : ''}
            </span>
            <b>{r.earned >= r.outlay ? `${shortUsd(r.earned - r.outlay)} more than you spend` : 'Below what you spend at these numbers'}</b>
          </p>
        </div>
        <div className="pv-num-even">
          {Number.isFinite(need) ? (
            <p>
              <b>{many(need, n.dealWord)}</b> {need === 1 ? 'covers' : 'cover'} the month.
            </p>
          ) : (
            <p>At this margin no number of {n.dealWord}s covers it.</p>
          )}
        </div>
      </div>
    </div>
  )
}
