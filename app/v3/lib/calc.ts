import type { CalcOption, OutboundNumbers } from '../types'

/** The older calculator's formulas, plus the buyer's own ad money: a sum that leaves it out is the first thing their finance
 *  person finds. */
export function outbound(n: OutboundNumbers, option: CalcOption, calls: number, close: number, acv: number, margin: number) {
  const customers = (calls * close) / 100
  const perCustomer = (acv * margin) / 100 + n.upfrontGp
  const profit = customers * perCustomer
  const outlay = option.fee + (option.ads ?? 0)
  return {
    customers,
    perCustomer,
    profit,
    outlay,
    breakEven: perCustomer > 0 ? outlay / perCustomer : Infinity,
  }
}

/** How often one deal has to land to carry a monthly price: "One site every 3 months", "2 sites a month". */
export function carries(perDeal: number, monthly: number, dealWord: string) {
  if (perDeal <= 0 || monthly <= 0) return undefined
  const months = Math.floor(perDeal / monthly + 1e-9)
  if (months >= 2) return `One ${dealWord} every ${months} months`
  const need = Math.ceil(monthly / perDeal - 1e-9)
  return need === 1 ? `One ${dealWord} a month` : `${need} ${dealWord}s a month`
}

export function callRange(option: CalcOption) {
  return { min: Math.max(5, Math.floor(option.floor * 0.75)), max: Math.max(40, Math.round(option.modeled * 1.8)) }
}

export function closeRange(rate: number) {
  return { min: Math.max(1, Math.min(5, rate)), max: Math.min(100, Math.max(50, rate)) }
}

export function paid(fee: number, adSpend: number, costPerApp: number, show: number, close: number, offer: number, margin = 100) {
  const applications = costPerApp > 0 ? adSpend / costPerApp : 0
  const showed = (applications * show) / 100
  const customers = (showed * close) / 100
  const revenue = customers * offer
  const earned = (revenue * margin) / 100
  const outlay = adSpend + fee
  return { applications, showed, customers, revenue, earned, outlay, breakEven: offer > 0 && margin > 0 ? (outlay * 100) / (offer * margin) : Infinity }
}

export const usd = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`

/** "$250", and "$312.50" when the written figure has cents. */
export const exact = (n: number) => (Number.isInteger(Math.round(n * 100) / 100) ? usd(n) : `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`)

/** How many lights go in a row of the refund drawing, and their shape. The drawing keeps one height whatever the number,
 *  so a bigger promise gets more lights and never a taller screen. Full rows and lights that aren't too flat win. */
export function lightRows(calls: number, wide = 620, high = 170, gap = 9) {
  return [6, 8, 10, 12, 15, 20]
    .map((cols) => {
      const rows = Math.ceil(calls / cols)
      const w = (wide - (cols - 1) * gap) / cols
      const h = Math.max(4, Math.min((high - (rows - 1) * gap) / rows, w / 1.5))
      return { cols, shape: w / h, off: (w / h - 1.5) * 0.6 + Math.abs(1 - (rows * (h + gap) - gap) / high) + (calls % cols ? 0.3 : 0) }
    })
    .reduce((a, b) => (b.off < a.off ? b : a))
}

/** What the refund screen opens on: a quarter short, so a quarter of the fee comes back. */
export const shortOf = (calls: number) => Math.round(calls * 0.75)

interface Terms {
  calls: number
  perMiss: number
  cap?: number
  share?: boolean
  fee: number
}

/** True when missing every call returns the fee, give or take the cents each written figure was rounded by. */
export const allBack = (o: Terms) => o.cap === undefined && Math.abs(o.perMiss * o.calls - o.fee) <= o.calls

/** Money back at `got` calls, by the written terms: each miss at its written figure, and never past a written limit. A share
 *  of the fee is a whole number of dollars, rounded up for the buyer. */
export const refund = (o: Terms, got: number) => {
  if (got <= 0 && allBack(o)) return o.fee
  const owed = Math.max(0, o.calls - got) * o.perMiss
  return Math.min(o.cap ?? Infinity, o.share ? Math.ceil(owed - 1e-6) : owed)
}

/** "a quarter", "half", and "22.5%" for everything in between, so the share and the dollars beside it agree. */
export const part = (missed: number, of: number) => {
  const share = missed / of
  const said = ([[1, 'all'], [0.75, 'three quarters'], [0.5, 'half'], [0.25, 'a quarter']] as const).find(([n]) => Math.abs(share - n) < 1e-9)
  return said ? said[1] : `${Math.max(0.1, Math.round(share * 1000) / 10)}%`
}

/** $950,000 as $950K and $1,200,000 as $1.2M, for figures printed very large. */
export function shortUsd(n: number) {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(n >= 10_000_000 ? 0 : 1).replace(/\.0$/, '')}M`
  if (n >= 10_000) return `$${Math.round(n / 1000)}K`
  return usd(n)
}

/** One decimal below a hundred, so 14.4 and 14.6 don't print as the same number. */
export const round1 = (n: number) => (n >= 100 || Number.isInteger(n) ? Math.round(n).toLocaleString('en-US') : n.toFixed(1).replace(/\.0$/, ''))

/** Slider bounds for the value of one deal. */
export function acvBounds(d: { defaultAcvUsd: number; minAcvUsd?: number; maxAcvUsd?: number; acvStepUsd?: number }) {
  const def = d.defaultAcvUsd > 0 ? d.defaultAcvUsd : 2000
  /* A handle that starts at the far end reads as a best case, so the default always has room above it. */
  const room = def > 70_000 ? Math.ceil((def * 2.2) / 50_000) * 50_000 : 100_000
  const target = Math.max(d.maxAcvUsd && d.maxAcvUsd > 0 ? d.maxAcvUsd : room, def)
  const step = d.acvStepUsd && d.acvStepUsd > 0 ? d.acvStepUsd : target >= 500_000 ? 5000 : target > 100_000 ? 2500 : 500
  const low = target >= 500_000 ? 5000 : target > 100_000 ? 2500 : 2000
  const raw = d.minAcvUsd && d.minAcvUsd > 0 ? d.minAcvUsd : Math.min(low, Math.floor(def / step) * step || step)
  const min = Math.max(100, Math.min(raw, def))
  return { min, max: Math.max(min + step, target), step }
}
