import { BRAND } from '@/brand'
import type { Journey, OptionStory, OutboundNumbers, PaidNumbers, Part, Person, Screen, Story, Then } from '../types'
import { carries, exact, outbound, paid, usd } from './calc'
import { dayOf } from './dates'
import { sentences } from './terms'
import { or } from './yes'

/**
 * The plan in a few facts, for the person who was not on the call: what it is, what it costs, what happens if it
 * fails, where it has worked and what it takes from them. The second screen and the printed one-page summary both draw
 * these, so they can never disagree.
 */

type Of<K extends Screen['kind']> = Extract<Screen, { kind: K }>
export const find = <K extends Screen['kind']>(story: Story, kind: K) => story.chapters.flatMap((c) => c.screens).find((s) => s.kind === kind) as Of<K> | undefined

export const singular = (s: string) => s.replace(/s$/, '')

const WORDS = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten']
export const word = (n: number) => WORDS[n] ?? String(n)

/** Part names inside a sentence: "phone calls and LinkedIn messages", "the LinkedIn outreach team". */
const theParts = (names: string[]) => strung(names.map((n) => `${/\bteam$/i.test(n) ? 'the ' : ''}${inside(n)}`))

/** "Phone calls and LinkedIn messages stay with us." */
export function withUs(names: string[]) {
  const said = theParts(names)
  return `${said.charAt(0).toUpperCase()}${said.slice(1)} ${names.length > 1 || /s$/i.test(names[0]) ? 'stay' : 'stays'} with us.`
}

/** "Eight stay yours.", or with the rest named: "You keep all but phone calls and LinkedIn messages." */
export const stays = (kept: number, count: number, notKept?: string[]) => {
  if (!kept) return ''
  if (kept === count) return 'All of them stay yours.'
  if (notKept && notKept.length > 0) return `You keep all but ${theParts(notKept)}.`
  return `${kept === 1 ? 'One stays' : `${word(kept)} stay`} yours.`
}

export interface Built {
  id: string
  days?: number
  count: number
  kept: number
  notKept: string[]
  steps: string[]
  /** Each step with its own parts, when every step has some. */
  rows?: Array<{ name: string; parts: Part[] }>
  loop: boolean
}

/** A part comes with every option unless it names the one it belongs to. */
export const comesWith = (o?: { name: string }) => (p: { only?: string }) => !p.only || p.only === o?.name

/** "All ten parts", or "7 of the 10 parts" when an option leaves some out. */
export function partsIn(o: { name: string }, parts: Part[]) {
  const has = parts.filter(comesWith(o)).length
  return has === parts.length ? `All ${word(has).toLowerCase()} parts` : `${has} of the ${parts.length} parts`
}

/** What sets two options apart, by the names the parts have everywhere else: "With landlord ads, phone calls and LinkedIn
 *  messages", and "No landlord ads, phone calls or LinkedIn messages" on the one that leaves them out. */
export function apart(o: { name: string }, parts: Part[]) {
  const gone = parts.filter((p) => !comesWith(o)(p)).map((p) => inside(p.name))
  if (gone.length) return `No ${or(gone)}`
  const own = parts.filter((p) => p.only).map((p) => p.name)
  return own.length ? `With ${inside(strung(own))}` : undefined
}

/** What an option builds: how many parts, how many of them stay, and the steps of the path they belong to. */
function builtFor(story: Story, o?: OptionStory): Built | undefined {
  const system = find(story, 'system')
  const stack = find(story, 'stack')
  if (!system) return undefined
  const rawGroups = stack?.groups ?? []
  const groups = rawGroups.map((g) => g.parts.filter(comesWith(o)))
  const parts = groups.flat()
  const steps = system.steps.map((s) => s.name)
  const rows =
    groups.length === steps.length && parts.length > 0
      ? steps.map((name, i) => ({ name: rawGroups[i]?.name || name, parts: groups[i] })).filter((r) => r.parts.length > 0)
      : undefined
  return {
    id: (stack ?? system).id,
    days: stack?.days,
    count: parts.length,
    kept: parts.filter((p) => p.keep).length,
    notKept: parts.filter((p) => !p.keep).map((p) => p.name),
    steps,
    rows,
    loop: Boolean(system.loop),
  }
}

/** "$10,000 upfront" as its figure and its words. A price with no figure in it is all words. */
export function priced(price: string) {
  const big = price.match(/\$\s?[\d,]+(?:\.\d+)?[KM]?/)?.[0]
  return big ? { big, words: price.replace(big, '').trim(), figure: true } : { big: price, words: '', figure: false }
}

/** What comes after the launch, as a line and a smaller one. On a new plan nothing renews and they pick on the call. One that
 *  went out before keeps its own terms: "Then $6,500 a month from Day 61." and "Stop by Day 45 and pay nothing more." */
export const goesOn = (t: Then) => (t.decide ? 'Nothing renews on its own.' : `Then ${t.price} from ${t.from}${t.once ? `, once ${t.once}` : ''}.`)
export const canStop = (t: Then) => (t.stop && !t.decide ? `Stop by ${t.stop} and pay nothing more.` : '')

/** The last day of the launch, from the day a monthly price would start: "Day 60" for "Day 61". */
function lastDay(t: Then) {
  const [, unit, first] = t.from.match(/^(Day|Week|Month)\s(\d+)$/i) ?? []
  return Number(first) > 1 ? `${unit} ${Number(first) - 1}` : undefined
}
const youChoose = (t: Then, on?: string) => `${lastDay(t) ? `After ${lastDay(t)}` : 'After that'}${on ? ` on ${on}` : ''}, you choose`

export interface Choices {
  title: string
  rows: Array<{ name: string; what?: string; cost: string }>
}
/** Whose work it is, because the two monthly prices sound alike until somebody says that. */
const [UPKEEP, MANAGED] = ['you run it, we keep lists fresh', 'we do all the work']
/** Where one option can go from the last day, short enough for a card. `on` names that option when another one has other
 *  prices. Nothing when its terms were already set. */
export const choices = (t: Then, on?: string): Choices | undefined =>
  t.decide
    ? {
        title: youChoose(t, on),
        rows: [{ name: 'Your team runs it', cost: 'No more fees' }, ...(t.upkeep ? [{ name: 'Light upkeep', what: UPKEEP, cost: t.upkeep }] : []), { name: 'We keep running it', what: MANAGED, cost: t.price }],
      }
    : undefined

export interface WaysOn {
  title: string
  line: string
  /** The call where they pick, and the last day of the launch when the terms name one. */
  days: [string, string?]
  /** One column for each option, and none when they all cost the same. */
  names: string[]
  rows: Array<{ name: string; what?: string; costs: string[] }>
}

/** Where they can go from the last day, and what each way costs on each option. Only when every option leaves it to them. */
export function waysOn(all: OptionStory[]): WaysOn | undefined {
  const options = [...all].sort((a, b) => Number(b.lead) - Number(a.lead))
  const terms = options.flatMap((o) => o.then ?? [])
  if (!terms.length || terms.length < options.length || !terms.every((t) => t.decide)) return undefined
  const rows: WaysOn['rows'] = [
    { name: 'Your team runs it', costs: terms.map(() => 'No more fees') },
    ...(terms.some((t) => t.upkeep) ? [{ name: 'Light upkeep', what: UPKEEP, costs: terms.map((t) => t.upkeep ?? 'Not offered') }] : []),
    { name: 'We keep running it', what: MANAGED, costs: terms.map((t) => t.price) },
  ]
  const same = rows.every((r) => new Set(r.costs).size === 1)
  return {
    title: `${youChoose(terms[0])}.`,
    days: [terms[0].decide!, lastDay(terms[0])],
    line: `Nothing renews on its own. We book a call for around ${terms[0].decide} to go through the results. Staying is month to month, with 15 days’ notice.`,
    names: same ? [] : options.map((o) => o.name),
    rows: same ? rows.map((r) => ({ ...r, costs: r.costs.slice(0, 1) })) : rows,
  }
}

/** The day their choice falls on, or the last day to stop. */
export const choiceDay = (t?: Then) => t?.decide ?? t?.stop
/** "the $6,500 a month from Day 61", or "the $6,500 a month if we stay on" when that is up to them. Ads are paid on top. */
export const laterFee = (t: Then, ads?: number) => `the ${t.price} ${t.decide ? 'if we stay on' : `from ${t.from}`}${ads ? ', before ad spend' : ''}`

/** "2,494 shops + 457 EV-certified" leads with 2,494, and "10 to 20 shops" with all of "10 to 20". The rest is what a short
 *  line can still say: `also` is a second group, when it has a count of its own. */
export function counted(size: string) {
  const lead = size.match(/^[~$]?[\d,.]+[KM+]?(?:\s*(?:to|-|\u2013)\s*[$]?[\d,.]+[KM+]?)?(?![\w%])/)?.[0] ?? size
  const rest = size.slice(lead.length).trim()
  const also = rest.split(/\s\+\s|^\+\s/)[1]?.trim()
  return { lead, rest, also: also && /\d/.test(also) ? also : undefined }
}

/** "Clay, Apollo and Meta" */
export const listed = (names: string[]) => names.join(', ').replace(/, ([^,]*)$/, ' and $1')

/** What the agreement says about a call they don't think counts. */
export const LAST_WORD = 'You have the last word.'
export const strike = (one: string) => `You have three business days to strike a ${one} that doesn’t fit.`

/** Everyone a buyer can call, in one sentence: "all three" of the people quoted above it, plus whoever else will talk. */
export function canCall(said: Person[], call: Person[]) {
  const first = (p: Person) => p.name.split(' ')[0]
  const from = (p: Person) => (p.role.includes(', ') ? `${p.name} of ${p.role.split(', ').slice(1).join(', ')}` : p.role ? `${p.name} (${p.role})` : p.name)
  const quoted = said.filter((p) => call.some((c) => c.id === p.id))
  const them = quoted.length < said.length || said.length === 1 ? listed(quoted.map(first)) : said.length === 2 ? 'both of them' : `all ${word(said.length).toLowerCase()}`
  const rest = listed(call.filter((p) => !said.some((s) => s.id === p.id)).map(from))
  return `You can call ${[them, rest].filter(Boolean).join(', plus ')}.`
}

/** The same day in two places: "Day 45 / 60" is Day 45, and two named dates have to read the same. */
export const sameDay = (a: string, b: string) => a.trim() === b.trim() || (dayOf(a) !== null && dayOf(a) === dayOf(b))

/** "New York City, Exec Comp / Rewards" already says where in its first words. */
const brief = (s = '', most = 26) => (s.length <= most ? s : s.slice(0, Math.max(0, s.slice(0, most + 1).lastIndexOf(','))))

export interface Reached {
  title: string
  id: string
  rows: Array<{ name: string; figure?: string; note?: string }>
}

/** Names that keep their capital in the middle of a sentence. "LinkedIn" and "CRM" show it by themselves. */
const PROPER = /^(?:Facebook|Instagram|Google|Meta|Reddit|Bing|Salesforce|Slack|Zoom)\b/
/** A name as it reads inside a sentence: "Landlord ads" is "landlord ads", and "LinkedIn" stays as it is. */
export const inside = (n: string) => (/^[A-Z][a-z]*\b/.test(n) && !PROPER.test(n) ? n.charAt(0).toLowerCase() + n.slice(1) : n)
/** "Owner emails, landlord ads and phone calls", from names that each start with a capital. */
export function strung(names: string[]) {
  const said = names.map((n, i) => (i ? inside(n) : n))
  return said.length < 2 || said.some((n) => / and /.test(n)) ? said.join(', ') : `${said.slice(0, -1).join(', ')} and ${said[said.length - 1]}`
}

/** "Full build without landlord ads, phone calls, LinkedIn messages or an exclusive territory." */
export const leavesOut = (from: string, names: string[]) => (names.length ? `${from} without ${or(names.map((n) => inside(n.replace(/[.\s]+$/, ''))))}.` : '')

function reached(story: Story, pick?: OptionStory): Reached | undefined {
  const market = find(story, 'market')
  if (market) {
    const shown = market.lanes.length > 7 ? 6 : 7
    const rows = market.lanes.slice(0, shown).map((l) => {
      const { lead, also } = counted(l.size)
      return { name: l.name, figure: lead, note: also && `and ${also}` } as Reached['rows'][number]
    })
    return { title: 'Who we go after', id: market.id, rows: market.lanes.length > 7 ? [...rows, { name: `And ${market.lanes.length - shown} more kinds` }] : rows }
  }
  const targets = find(story, 'targets')
  if (targets) {
    const figures = targets.items.every((t) => (t.facts[0]?.value ?? '').length <= 22)
    return { title: 'Who we’d call first', id: targets.id, rows: targets.items.map((t) => (figures ? { name: t.name, figure: t.facts[0]?.value } : { name: t.name, note: brief(t.sub) })) }
  }
  const included = find(story, 'included')
  const stack = find(story, 'stack')
  /* The steps themselves already stand on the first tile, so this one says what gets built for each. */
  if (!included && stack) {
    const steps = stack.groups.map((g) => g.parts.filter(comesWith(pick)).map((p) => p.name)).filter((names) => names.length)
    return { title: 'What you get', id: stack.id, rows: steps.map((names) => ({ name: strung(names) })) }
  }
  if (!included) return undefined
  const shown = included.items.length > 6 ? 5 : 6
  const rows: Reached['rows'] = included.items.slice(0, shown).map((it) => ({ name: it.title, note: it.meta && brief(it.meta) }))
  return { title: 'What we run for you', id: included.id, rows: included.items.length > 6 ? [...rows, { name: `And ${included.items.length - shown} more` }] : rows }
}

/** "a 25% margin", and "an 80% margin" when the number is said with a vowel. */
export const percent = (n: number) => `${/^(8|11$|18$)/.test(String(n)) ? 'an' : 'a'} ${n}%`

interface Payback {
  big: string
  line: string
  /** The same line for where the bars are drawn beside it, when they already say what a customer is worth. */
  plain?: string
  /** How few of the calls that takes: "1 call in 40". */
  odds?: string
  later?: string
  /** What it costs, then what that many customers bring in. */
  bars: Array<{ name: string; value: number }>
}

/** "One site's margin", or "One client" when all of what they pay is ours to count. */
const brings = (big: string, margin = 100) => (margin >= 100 ? big : `${big}${big.endsWith('s') ? '’' : '’s'} margin`)

/** "1 call in 40", kept on one line: how few of them have to sign before it has paid for itself. */
export const oneIn = (calls: number, need: number, callWord: string) => (Number.isFinite(need) && need * 2 <= calls ? `1 ${singular(callWord)} in ${Math.floor(calls / need)}`.replace(/ /g, '\u00a0') : undefined)

/** What it takes for the plan to pay for itself, on the numbers the calculator opens with. */
export function breakEven(n: OutboundNumbers | PaidNumbers): Payback | undefined {
  if (n.preset === 'paid') {
    const r = paid(n.fee, n.adSpend, n.costPerApp, n.show, n.close, n.offer, n.margin)
    const need = Math.max(1, Math.ceil(r.breakEven - 1e-9))
    if (!Number.isFinite(need)) return undefined
    const big = need === 1 ? `One ${n.dealWord}` : `${need} ${n.dealWord}s`
    const covers = `cover${need === 1 ? 's' : ''} the month, ads${n.fee ? ' and fee' : ''}`
    return {
      big,
      line: `${covers}, at ${usd(n.offer)}${need === 1 ? '' : ' each'}.`,
      plain: need === 1 && (n.margin ?? 100) >= 100 ? `${covers}.` : undefined,
      bars: [
        { name: 'The month', value: r.outlay },
        { name: brings(big, n.margin), value: (need * n.offer * (n.margin ?? 100)) / 100 },
      ],
    }
  }
  const o = n.options.find((x) => x.recommended) ?? n.options[0]
  const r = outbound(n, o, o.floor, n.close, n.acv, n.margin)
  const need = Math.max(1, Math.ceil(r.breakEven - 1e-9))
  if (!Number.isFinite(need)) return undefined
  const then = o.then && carries(r.perCustomer, o.then.fee, n.dealWord)
  const big = need === 1 ? `One ${n.dealWord}` : `${need} ${n.dealWord}s`
  const worked = `${usd(n.acv)}${need === 1 ? '' : ` a ${n.dealWord}`} and ${percent(n.margin)} margin`
  return {
    big,
    bars: [
      { name: o.ads ? 'The fee and ads' : 'The fee', value: r.outlay },
      { name: brings(big, n.margin), value: need * r.perCustomer },
    ],
    line: `pay${need === 1 ? 's' : ''} for ${o.ads ? 'the fee and the ads' : 'the whole fee'}, at ${worked}.`,
    plain: `At ${worked}.`,
    odds: oneIn(o.floor, need, n.callWord),
    /** "One site every 3 months covers the $6,500 a month if we stay on." */
    later: then && `${then} ${/^One/.test(then) ? 'covers' : 'cover'} ${laterFee(o.then!, o.ads)}.`,
  }
}

/** The one sentence of the terms that says when the guarantee holds. It travels with the promise wherever that is shortened. */
const holdsWhen = (terms = '') =>
  sentences(terms).find((s) => /\b(?:holds?|applies|counts?|starts?|covers?)\b.*\b(?:once|when|if|after|on|as long as|provided)\b/i.test(s) && s.length <= 220)?.replace(/;$/, '.')

type Refunded = Of<'guarantee'>['options'][number]
/** "$208 on Email only": what every other option gives back, where it differs, with its own limit. */
export const otherRates = (options: Refunded[], o: Refunded) =>
  options.filter((x) => x !== o && !(x.share && o.share && x.cap === o.cap) && (x.perMiss !== o.perMiss || x.cap !== o.cap)).map((x) => `${exact(x.perMiss)}${x.cap === undefined ? '' : `, up to ${exact(x.cap)},`} on ${x.name}`)

/** What happens if the launch comes up short, for the option the page leads with. Another option's own figure and any limit
 *  are part of it: whoever reads only this page must not expect more than the terms give. */
function risk(guard: Of<'guarantee'>, pick?: OptionStory): { big: string; or?: string; line: string; rule?: string; told?: string } {
  const own = guard.options.find((o) => o.name === pick?.name)
  const o = own ?? guard.options[0]
  const free = guard.alternative && pick?.calls
  /* New terms don't say how long free work runs. A page whose own terms do says it here too. */
  const most = guard.freeFor && `up to ${guard.freeFor}`
  const rule = holdsWhen(guard.terms)
  if (!o) return free ? { big: 'We work free', line: `${most ? `for ${most}, ` : ''}at no extra cost.`, rule, told: `If they fall short, they keep working free${most ? ` for ${most}` : ''}.` } : { big: 'In writing', line: guard.written ?? guard.terms ?? '', rule: guard.written ? rule : undefined }
  const rest = otherRates(guard.options, o)
  const where = own && !guard.only ? '' : ` on ${o.name}`
  const limit = o.cap === undefined ? '' : `, up to ${exact(o.cap)}`
  if (o.share)
    return {
      big: 'Money back',
      /* Said after the number of calls, where "money back" alone would sound like all of it. */
      or: 'or a share of your fee back',
      line: `If we land a quarter short${where}, you get a quarter of your fee back${limit}${own && free ? `, or ${most ? `${most} of free work` : 'we keep working free'}. You choose` : ''}.`,
      rule,
      told: own && `If they book fewer than ${o.calls}, we get that share of the fee back${limit}.`,
    }
  return {
    big: `${exact(o.perMiss)} back`,
    line: `for every ${singular(guard.callWord)} we miss${where}${rest.length ? ` (${listed(rest)})` : ''}${limit}.${own && free ? ` Or we keep working free${most ? ` for ${most}` : ''}.` : ''}`,
    rule,
    /* Another option's refund is no part of what they are passing on. */
    told: own && `They give back ${exact(o.perMiss)} for every ${singular(guard.callWord)} they miss${limit}.`,
  }
}

/** What another option costs after its first term. Dates it shares with the lead are said once, beside the lead's own price,
 *  and one of several short lines doesn't repeat that. */
export function thenToo(o: OptionStory, lead?: OptionStory, several = false) {
  if (!o.then) return ''
  if (o.then.decide) return `, then ${o.then.price} if we stay on`
  const same = lead?.then && lead.then.from === o.then.from && lead.then.stop === o.then.stop
  return `, then ${o.then.price}${same ? (several ? '' : ' on the same dates') : ` from ${o.then.from}${o.then.stop ? ` unless you stop by ${o.then.stop}` : ''}`}`
}

/** The promise in full, and without its number when that is the number of calls: a figure drawn large beside it says that. */
function promised(story: Story, o?: OptionStory) {
  const promise = o?.outcome || `${story.cover.highlight} ${story.cover.rest}`
  const calls = o?.calls ?? story.cover.calendar?.calls
  const lead = promise.match(/^(?:at least )?([\d,]+)\+?\s+/i)
  /** Who the calls are with, when the promise says so: "with building owners". */
  const whom = promise.match(/\bwith [^,.]+?(?=[,.]| guaranteed| in \d|$)/i)?.[0]
  return { promise, calls, whom, words: lead && Number(lead[1].replace(/,/g, '')) === calls ? promise.slice(lead[0].length) : undefined }
}

export interface PassedOn {
  names: string[]
  first: number
  notes: string[]
}

/** What a reader says when they pass the plan to somebody else, in their voice: one note for each option, so it is about the
 *  one they picked. Every fact in it is one the page gives, and it leaves the terms to the page. */
export function passOn(story: Story): PassedOn {
  const guard = find(story, 'guarantee')
  const options = find(story, 'price')?.options ?? []
  const note = (o?: OptionStory) => {
    const { promise, words } = promised(story, o)
    const made = builtFor(story, o)
    const cost = o && priced(o.price).figure ? `${o.price}${o.ads ? ' plus ad spend' : ''}` : ''
    const deal = [words && promise.replace(/\.$/, ''), cost].filter(Boolean).join(', for ')
    const parts = made?.count ? `, ${word(made.count).toLowerCase()} parts${made.kept ? `, and we keep ${made.kept === made.count ? 'all of it' : word(made.kept).toLowerCase()}` : ''}` : ''
    return [
      'Can you take a minute to look at this?',
      `It’s the plan from ${BRAND.name}${made ? `. They build us a whole sales system${parts}` : deal && `${words ? ': ' : ', for '}${deal.replace(/^At/, 'at')}`}.`,
      made && deal && `${words ? '' : 'It costs '}${deal}.`,
      guard && risk(guard, o).told,
      o && 'The terms are on the page.',
    ]
      .filter(Boolean)
      .join(' ')
  }
  return { names: options.map((o) => o.name), first: Math.max(0, options.findIndex((o) => o.lead)), notes: options.length ? options.map(note) : [note()] }
}

export function summary(story: Story) {
  const guard = find(story, 'guarantee')
  const proof = find(story, 'proof')
  const journey = find(story, 'journey')
  const numbers = find(story, 'numbers')
  const price = find(story, 'price')
  const start = find(story, 'start')
  const [pick, ...others] = [...(price?.options ?? [])].sort((a, b) => Number(b.lead) - Number(a.lead))
  const unit = guard?.callWord ?? story.cover.calendar?.unit ?? 'calls'
  const kpi = story.cover.kpis.find((k) => k.good)
  const worth = numbers && breakEven(numbers.numbers)
  const built = builtFor(story, pick)
  /* The parts already stand on the first tile, so what a build leaves to say is where they can go from its last day. */
  const priciest = others.some((o) => o.then?.price !== pick?.then?.price) ? pick?.name : undefined
  const after = built && pick?.then && choices(pick.then, priciest)
  return {
    unit,
    built,
    ...promised(story, pick),
    price: price && pick ? { id: price.id, pick, others, parts: price.parts } : undefined,
    after: after && { id: price!.id, ...after },
    risk: guard
      ? { id: guard.id as string | undefined, ...risk(guard, pick) }
      : kpi && { id: price?.id, big: kpi.value, line: [kpi.label, kpi.context].filter(Boolean).join('. ') },
    done: proof && { id: proof.id, stories: [proof.lead, ...proof.others].filter((p) => /\d/.test(p.big)) },
    worth: worth && { id: numbers!.id, ...worth },
    reach: after ? undefined : reached(story, pick),
    /* What the launch waits on. Telling us who signed comes later and takes a sentence, so the walkthrough says it. */
    needs: { id: journey?.id, lines: (journey?.journey.steps ?? []).filter((s) => s.id !== 'learn').map((s) => s.you).filter((s) => !/^nothing/i.test(s)) },
    start,
  }
}

/** The walkthrough follows a made-up buyer, and its report holds made-up numbers. Both are said beside it. */
export const madeUp = (j: Journey) => (j.report ? 'This is an example. Nothing has been sent, and the report’s numbers are made up.' : 'This is an example, so nothing has been sent.')

/** "3 of 10", or "none of 6". */
export const signedOf = (x: { calls: number; signed: number }) => `${x.signed || 'none'} of ${x.calls}`
