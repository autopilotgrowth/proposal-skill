import type { ProposalModel } from '@/lib/proposals'
import { acvBounds, allBack, exact, usd } from './lib/calc'
import { dayOf } from './lib/dates'
import { stateCodes, stateName } from './lib/geo'
import { about, adMoney, adsOver, afterwards, CHOICE, freeFor, goesWithout, isMonthly, launchFee, money, promises, refundFor, sentences, standsBehind, TERM, waits, worksFree } from './lib/terms'
import { canStop, comesWith, inside, partsIn, stays, word } from './lib/summary'
import { introLink } from './lib/yes'
import peopleFile from '@/library/people.json'
import { BRAND } from '@/brand'
import proofFile from '@/library/proof.json'
import faqFile from '@/library/faq.json'
import costsFile from '@/library/costs.json'
import workFile from '@/library/work.json'
import type {
  Brought,
  CalcOption,
  Chapter,
  Gear,
  IncludedKind,
  Journey,
  Lane,
  Logo,
  Message,
  OptionStory,
  OwnPeople,
  Part,
  PartArt,
  Person,
  ProofStory,
  Ran,
  Reach,
  Screen,
  SiteKind,
  Step,
  Story,
  TableStory,
  Target,
} from './types'

/**
 * Turns a proposal model into the story the page draws. It runs on the server only: the library's notes and any
 * unused rows never reach a prospect's browser.
 *
 * Two shapes are accepted. New proposals write one key per exhibit (`included`, `market`, `targets`, `proof`…).
 * Older ones carry `chapters[].blocks[]`; `gather` flattens those into the same keys, so any proposal can be shown
 * in this design without being rewritten.
 */

type Raw = Record<string, any>

interface LibraryProof extends Omit<ProofStory, 'logo'> {
  match: string[]
  tags: string[]
  headline?: string
  logo?: Logo
  /** What we ran to get it: "Meta ads and cold email". */
  ran?: string
  /** We're business partners with them, and the page says so by itself. */
  partner?: boolean
}

const PROOF = proofFile as unknown as Record<string, LibraryProof>
const PEOPLE = peopleFile as unknown as Record<string, Omit<Person, 'id'> & { tags?: string[]; team?: boolean; private?: string; on?: string }>
const FAQ = faqFile as Record<string, { q: string; a: string }>
const COSTS = costsFile as Record<string, { who: string; yearlyUsd?: number; monthlyUsd?: number; note?: string }>
const RAN = workFile as Record<string, Ran & { client: string; headline?: string; back?: Brought }>

const EMAIL = BRAND.email
const BOOKING = BRAND.bookingUrl

const list = (v: unknown): any[] => (Array.isArray(v) ? v : [])
const text = (v: unknown) => (typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : '')
/** State codes the map can draw. Anything else, such as a blank still to be filled in, is left off it. */
const known = (codes: unknown) => list(codes).map(text).filter((c) => stateCodes.includes(c))
const firstNumber = (s: string) => {
  const m = s.replace(/,/g, '').match(/\d+(?:\.\d+)?/)
  return m ? Number(m[0]) : 0
}
/** "2,500 to 4,000" is two numbers, never four. */
const wholes = (s = '') => (s.replace(/(\d),(?=\d{3})/g, '$1').match(/\d+/g) ?? []).map(Number)

/** Block types that travel with another block, so the chapter's title belongs to the other one. */
const SUPPORTING = new Set(['timeline', 'creative'])

const plain = (v: unknown): v is Raw => Boolean(v) && typeof v === 'object' && !Array.isArray(v)

function gather(model: Raw): Raw {
  if (!Array.isArray(model.chapters)) return { ...model }
  const out: Raw = { ...model, chapters: undefined }
  for (const chapter of model.chapters as Raw[]) {
    const blocks = list(chapter.blocks)
    const main = blocks.filter((b) => !SUPPORTING.has(b.type))
    blocks.forEach((block: Raw) => {
      const props: Raw = { ...(block.props ?? block.data ?? block) }
      const key: string = block.type === 'evidence' && (props.inAppendix || chapter.appendix) ? 'appendix' : block.type
      const alone = main.length === 1 && main[0] === block
      if (alone) {
        props.title = block.title ?? chapter.title
        props.lede = block.lede ?? chapter.lede
        const notes = list(chapter.takeaways)
        if (notes.length && key !== 'appendix') props.note ??= notes[0]
      } else {
        props.title = block.title
        props.lede = block.lede
      }
      if (key === 'timeline') out.timeline = props.phases
      else if (key === 'evidence') (out.evidence ??= []).push(props)
      else if (key === 'appendix' && /^questions?$/i.test(text(list(props.columns)[0]))) out.questions ??= { title: props.title, items: table(props).rows.map(([q, a]) => ({ q: q.primary, a: a?.primary })) }
      else if (key === 'appendix') (out.appendices ??= []).push({ ...props, nav: chapter.navLabel })
      else out[key] ??= props
    })
  }
  return out
}

/* ---------- the team on LinkedIn ---------- */

const ROLES = ['Growth Partner', 'Account Executive', 'Partnerships Lead', 'Client Partner', 'Sales Director', 'Partner Manager']
/** Our biggest team is 100. A larger number in an older chapter counts the people we write to. */
const CREW = 200

/** Who reaches out on LinkedIn: from `bench`, or counted from the numbers in an older LinkedIn chapter. */
function benchFrom(m: Raw, company: string) {
  const b: Raw = m.bench ?? {}
  const stats = list(m.linkedin?.stats).map((s: Raw) => ({ label: text(s.label), value: text(s.value) }))
  const counted = stats.filter((s) => /profiles|partners|people/i.test(s.label)).map((s) => wholes(s.value)).find((n) => n.length > 0 && n[0] <= CREW) ?? []
  const [people, upTo] = b.people ? [Number(b.people), Number(b.upTo) || undefined] : counted
  if (!people) return undefined
  const range = (v: unknown) => (Array.isArray(v) ? v.join(' to ') : text(v)) || undefined
  return {
    people,
    upTo: upTo && upTo > people ? upTo : undefined,
    each: Number(b.each) || wholes(stats.find((s) => /per profile/i.test(s.label))?.value)[0] || 100,
    roles: list(b.roles).length ? list(b.roles).map(text) : ROLES,
    /* Default headline wording uses "at [Company]". */
    tie: text(b.tie) || `at ${company}`,
    plan: range(b.plan),
    floor: range(b.floor),
    when: text(b.when) || undefined,
  }
}

/* ---------- proof and people ---------- */

function publicProof(entry: LibraryProof): ProofStory {
  const { client, logo, big, unit, span, story, series, split, from, facts, replies, ran, partner } = entry
  /* What we ran to get the result is said once: here, unless the drawing or the words beside it already say so. */
  const told = Boolean(split) || !ran || `${unit} ${span ?? ''} ${story}`.toLowerCase().includes(ran.toLowerCase())
  const whole = `${told ? '' : `From ${ran}. `}${story}${partner ? ` ${client} is also our business partner.` : ''}`
  return { client, logo, big, unit, span, story: whole, series, split, from, facts, replies, tie: partner ? 'our partner' : undefined }
}

/** A result with no room to draw everyone it started from says so in words. */
const inWords = ({ from, ...p }: ProofStory): ProofStory => (from ? { ...p, story: `From ${from.total.toLocaleString('en-US')} ${from.unit}. ${p.story}` } : p)

/** Match whole company names only so partial words never cross-match. */
function matchProof(name: string) {
  const said = [name, ...name.split(/\s*(?:&|\+|\/|,|\band\b)\s*/i)].map((s) => s.trim().toLowerCase())
  return Object.entries(PROOF).filter(([, p]) => [p.client, ...p.match].some((m) => said.includes(m.toLowerCase())))
}

function proofFrom(raw: Raw | undefined): { stories: ProofStory[]; headline?: string } {
  if (!raw) return { stories: [] }
  const ids: string[] = []
  const stories: ProofStory[] = []
  const add = (id: string) => {
    const entry = PROOF[id]
    if (!entry) throw new Error(`Unknown proof "${id}". Use an id from library/proof.json: ${Object.keys(PROOF).join(', ')}`)
    if (!ids.includes(id)) {
      ids.push(id)
      stories.push(publicProof(entry))
    }
  }
  if (raw.lead) add(raw.lead)
  list(raw.others).forEach((o) => (typeof o === 'string' ? add(o) : stories.push(o as ProofStory)))
  list(raw.items).forEach((item: Raw) => {
    const found = matchProof(text(item.client))
    if (found.length) found.forEach(([id]) => add(id))
    else
      stories.push({
        client: text(item.client),
        big: text(item.value),
        unit: text(item.headline),
        story: text(item.detail),
      })
  })
  return { stories, headline: ids.length ? PROOF[ids[0]].headline : undefined }
}

function person(id: string, extra?: Raw): Person {
  const entry = PEOPLE[id]
  if (!entry) throw new Error(`Unknown person "${id}". Use an id from library/people.json: ${Object.keys(PEOPLE).join(', ')}`)
  const { tags: _tags, team: _team, private: _private, on: _on, ...rest } = entry
  return { id, ...rest, ...extra }
}

/** An ad from the library, without the notes on where it may be shown. */
function ranAs(id: string) {
  const entry = RAN[id]
  if (!entry) throw new Error(`Unknown ad "${id}". Use an id from library/work.json: ${Object.keys(RAN).join(', ')}`)
  const { client, src, w, h, alt, caption, headline, back } = entry
  return { client, piece: { src, w, h, alt, caption }, headline, back }
}

const idFor = (name: string) => name.toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, '')

function references(raw: Raw | undefined): Person[] {
  return list(raw?.references).map((r: Raw | string) => {
    if (typeof r === 'string') return person(r)
    const id = idFor(text(r.name))
    return PEOPLE[id] ? person(id, { proof: text(r.proof) || undefined }) : { id, name: text(r.name), role: text(r.company), proof: text(r.proof), canCall: true }
  })
}

/* ---------- market, targets ---------- */

/** Kinds that are a business before they are a building. */
const FIRMS = new Set<SiteKind>(['company', 'office', 'clinic', 'dealer', 'shop', 'solar'])

function kindOf(s: string): SiteKind {
  if (/data cent(er|re)|colocation|\bcolo\b|\brack/i.test(s)) return 'warehouse'
  if (/multifamily|apartment|residen/i.test(s)) return 'apartments'
  if (/casino/i.test(s)) return 'casino'
  if (/dealer(ship)?s?\b/i.test(s)) return 'dealer'
  if (/hotel|hospitality|resort|lodg/i.test(s)) return 'hotel'
  if (/warehouse|logistic|industrial|fleet|distribution|manufactur/i.test(s)) return 'warehouse'
  if (/plaza|retail|shopping|\bmalls?\b|town cent(er|re)|crossing/i.test(s)) return 'plaza'
  if (/clinic|health|hospital|medical/i.test(s)) return 'clinic'
  if (/office|campus|headquarter/i.test(s)) return 'office'
  return 'tower'
}

const cell = (c: unknown): { primary: string; sub?: string } =>
  c && typeof c === 'object' ? { primary: text((c as Raw).primary), sub: text((c as Raw).sub) || undefined } : { primary: text(c) }

const table = (raw: Raw): TableStory => ({
  columns: list(raw.columns).map(text),
  marks: list(raw.marks).map((m) => (m === 'yes' || m === 'no' ? m : undefined)),
  rows: list(raw.rows).map((r: Raw) => list(r.cells ?? r).map(cell)),
  footnote: text(raw.footnote) || undefined,
})

/** "Assessed Value and City" over "$148.0M · Irving, TX" is two facts in one cell; the page has room to say them apart. */
function apart(f: { label: string; value: string }) {
  const names = f.label.split(/\s+and\s+/i)
  const values = f.value.split(/\s+·\s+/)
  if (names.length !== 2 || values.length !== 2) return [f]
  return values.map((value, i) => ({ label: names[i].charAt(0).toUpperCase() + names[i].slice(1), value }))
}

/** Facts are written as ["Owner", "Harbor Group"] or as { label, value }. */
const factsFrom = (raw: unknown) => list(raw).map((f: any) => (Array.isArray(f) ? { label: text(f[0]), value: text(f[1]) } : { label: text(f.label), value: text(f.value) }))

/** A list of named companies or sites, not a checklist. */
const NAMED = /^(propert|agency|compan|employer|target|account|site|partner|brand|clinic)/i
/** How we reach someone is our business; what they own is the buyer's. */
const INTERNAL = /mail host|channel|source|route|who we'd contact/i
const CHANNELS_ONLY = /^(?:(?:linkedin|e-?mail|calls?|calling|mobile|phone|texts?|meta|ads|direct mail|mail)\b[\s+/&,]*)+$/i

function targetsFrom(raw: Raw | undefined, appendices: Raw[]): { items: Target[]; total: number } {
  if (raw) {
    const items = list(raw.items).map((t: Raw) => ({
      name: text(t.name),
      sub: text(t.sub) || undefined,
      kind: (t.kind as SiteKind) ?? kindOf(`${t.name} ${t.sub}`),
      tag: text(t.tag) || undefined,
      facts: factsFrom(t.facts),
      why: text(t.why) || undefined,
    }))
    return { items, total: Number(raw.total) || items.length }
  }
  const source = appendices.map(table).find((t) => NAMED.test(t.columns[0] ?? ''))
  if (!source) return { items: [], total: 0 }
  const items = source.rows.map((row) => ({
    name: row[0].primary,
    sub: row[0].sub,
    kind: kindOf(row.map((c) => `${c.primary} ${c.sub ?? ''}`).join(' ')),
    facts: row
      .slice(1)
      .map((c, i) => ({ label: source.columns[i + 1] ?? '', value: [c.primary, c.sub].filter((s) => s && !CHANNELS_ONLY.test(s)).join(' · ') }))
      .filter((f) => f.value && !INTERNAL.test(f.label))
      .flatMap(apart),
  }))
  return { items, total: items.length }
}

const STATE_NAMES = stateCodes.map((code) => [code, new RegExp(`\\b${stateName(code)}\\b(?!,? D\\.?C)`)] as const)

/** States a sizing chapter already names, in the order it names them. */
const statesIn = (s: string) =>
  STATE_NAMES.map(([code, re]) => ({ code, at: s.search(re) }))
    .filter((x) => x.at >= 0 && !(x.code === 'VA' && /West Virginia/.test(s) && !/(^|[^t]) Virginia/.test(s)))
    .sort((a, b) => a.at - b.at)
    .map((x) => x.code)

function marketFrom(raw: Raw | undefined, evidence: Raw[]): { states: string[]; lanes: Lane[]; unit?: string; pins?: any[]; from?: Raw } {
  if (raw) {
    const lanes = list(raw.lanes).map((l: Raw) => ({
      name: text(l.name),
      size: text(l.size),
      value: Number(l.value) || firstNumber(text(l.size)),
      note: text(l.note) || undefined,
    }))
    return { states: known(raw.states), lanes, unit: text(raw.unit) || undefined, pins: raw.pins }
  }
  // An older sizing table: a name, a count, a note.
  const from = evidence.find((e) => list(e.rows).filter((r: Raw) => firstNumber(cell(r.cells?.[1]).primary) >= 20).length >= 3)
  if (!from) return { states: [], lanes: [] }
  const lanes = list(from.rows).map((r: Raw) => {
    const size = cell(r.cells[1]).primary
    return { name: cell(r.cells[0]).primary.replace(/\s*\((?:New|Priority)[^)]*\)/i, ''), size, value: firstNumber(size), note: cell(r.cells[2]).primary || undefined }
  })
  return { states: statesIn(`${text(from.title)} ${text(from.lede)}`), lanes, from }
}

/* ---------- what is included ---------- */

function includedKind(s: string): IncludedKind {
  if (/linkedin/i.test(s)) return 'linkedin'
  if (/meta|\bads?\b/i.test(s)) return 'ads'
  if (/call(ing)?\b|phone|voice/i.test(s)) return 'calls'
  if (/partner|referral|invite/i.test(s)) return 'partners'
  if (/mail/i.test(s)) return 'email'
  if (/\bpage\b|website|application/i.test(s)) return 'page'
  if (/list|sourc|target/i.test(s)) return 'list'
  if (/crm|handoff/i.test(s)) return 'crm'
  if (/screen|qualif/i.test(s)) return 'screening'
  return 'list'
}

/** What a teammate's own words say they do, drawn. */
const WORK: Array<[RegExp, IncludedKind]> = [
  [/\bllcs?\b|\bowners?\b/i, 'owner'],
  [/\bpage\b|\bwebsite\b|\bapplication\b/i, 'page'],
  [/\breport/i, 'week'],
  [/\blists?\b|\bparcels?\b|\btracks\b|\btriggers?\b/i, 'list'],
  [/\bcrm\b|hubspot|salesforce|gohighlevel/i, 'crm'],
  [/\bcalendar\b|\bbooks calls\b/i, 'calendar'],
  [/\brepl|\boutreach\b|\bdelivery\b/i, 'linkedin'],
  [/\bads?\b|\bmeta\b/i, 'ads'],
  [/\bdata\b|\bsystems?\b/i, 'list'],
]

/** The first drawing that fits their work and stands nowhere else on the page. */
function drawn(words: string, taken: Set<IncludedKind>): IncludedKind {
  const fits = WORK.filter(([re]) => re.test(words)).map(([, kind]) => kind)
  const kind = fits.find((k) => !taken.has(k)) ?? fits[0] ?? 'report'
  taken.add(kind)
  return kind
}

/* ---------- what we build ---------- */

/** The picture on a part's key, read from its name. `art` in the data settles a name this can't read. */
const KEYS: Array<[RegExp, PartArt]> = [
  [/linkedin|\bdms?\b|\btexts?\b|\brepl(?:y|ies)\b/i, 'chat'],
  [/\bads?\b|\bmeta\b|poster/i, 'ad'],
  [/mail/i, 'mail'],
  [/hand-?off/i, 'handoff'],
  [/\breport|\bnumbers\b/i, 'report'],
  [/\bcrm\b|\bnotes?\b|\bscripts?\b/i, 'notes'],
  [/calendar|booking/i, 'calendar'],
  [/check|screen|qualif|\bscor(?:e|es|ing)\b|\brules\b/i, 'check'],
  [/phone|\bcall(?:s|er|ing)?\b|voice/i, 'phone'],
  [/everything|worked|library|playbook/i, 'star'],
  [/\bpage\b|website|landing/i, 'page'],
  [/\bmap\b/i, 'map'],
  [/\blists?\b|accounts|targets/i, 'list'],
  [/contact|owner|people|buyer|names/i, 'person'],
]
export const artOf = (name: string): PartArt => KEYS.find(([re]) => re.test(name))?.[1] ?? 'star'

/** The parts of the build, under the step each one belongs to. A step's name comes from the system when the group has none. */
function partsFrom(m: Raw, steps: Step[]) {
  return list(m.stack?.groups)
    .map((g: Raw, i) => ({
      name: text(g.name) || steps[i]?.name || '',
      parts: list(g.parts).map((p: Raw): Part => ({
        name: text(p.name),
        line: text(p.line),
        from: text(p.from),
        day: dayOf(text(p.from)) ?? 1,
        keep: Boolean(p.keep),
        only: text(p.only) || undefined,
        art: (p.art as PartArt) ?? artOf(text(p.name)),
      })),
    }))
    .filter((g) => g.parts.length > 0)
}

/** The ways we reach people: the first of them to start is when a buyer sees something happen. */
const REACHES: PartArt[] = ['mail', 'ad', 'phone', 'chat']

/** What the same launch costs with people of their own. Pay for the same number of days, each rounded down to the hundred, so
 *  what the reader adds up is what the page says. When we would cost more there is nothing to show, and `readiness.py` says so. */
function ownPeople(m: Raw, days: number, all: Part[], callWord: string, pick?: OptionStory, several?: boolean): (OwnPeople & { title: string }) | undefined {
  const rows = list(m.stack?.hires).map((h) => {
    if (typeof h !== 'string') return h as Raw
    if (!COSTS[h]) throw new Error(`Unknown hire "${h}". Use an id from library/costs.json: ${Object.keys(COSTS).join(', ')}`)
    return COSTS[h] as Raw
  })
  const hires = rows.map((r) => ({ who: text(r.who), cost: Math.floor(((Number(r.monthlyUsd) || Number(r.yearlyUsd) / 12) * days) / 30 / 100 + 1e-9) * 100 })).filter((h) => h.who && h.cost > 0)
  const total = hires.reduce((sum, h) => sum + h.cost, 0)
  if (!pick?.fee || total <= pick.fee) return undefined
  const parts = all.filter(comesWith(pick))
  const first = [...parts].sort((a, b) => a.day - b.day).find((p) => REACHES.includes(p.art)) ?? parts[0]
  const one = hires.length === 1
  const after = pick.then && (pick.then.decide ? 'Nothing renews on its own' : canStop(pick.then).replace(/\.$/, ''))
  return {
    title: `${word(hires.length)} hire${one ? '' : 's'} for ${days} days cost${one ? 's' : ''} about ${usd(total)}.`,
    hires,
    total,
    basis: [`Typical US pay for ${days} days, before benefits and software.`, ...rows.map((r) => text(r.note))].filter(Boolean).join(' '),
    ours: { fee: pick.fee, parts, basis: `${several ? `${pick.name}, ${inside(partsIn(pick, all))}` : partsIn(pick, all)}.${pick.ads ? ' Ad spend is the same either way.' : ''}` },
    rows: [
      ...(first ? [{ ask: 'Up and running', theirs: rows.map((r) => text(r.ready)).find(Boolean) ?? `Once ${one ? 'they’re' : 'both are'} hired and trained`, ours: `${first.name} from ${first.from}` }] : []),
      { ask: 'Who runs it', theirs: `You hire, train and manage ${one ? 'them' : 'both'}`, ours: `We do. You take the ${callWord}` },
      ...(after ? [{ ask: `After Day ${days}`, theirs: `The salar${one ? 'y goes' : 'ies go'} on`, ours: after }] : []),
    ],
  }
}

/* ---------- the options and the money ---------- */

const letters = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '')

/** Which calculator option stands for each option on sale: the same name first, then a fee that only one of each has, then
 *  the same place in two lists of one length. One that says another price or another number of calls never does, whatever it
 *  is called. Gives an index into `calc`, or -1. */
function paired(paths: Raw[], calc: CalcOption[]): number[] {
  /* A monthly price is not what the calculator's whole term costs, so it can't rule anything out. */
  const fees = paths.map((p) => (isMonthly(text(p.price)) ? undefined : money(text(p.price))))
  const agree = (i: number, c: CalcOption) => (!fees[i] || c.fee === fees[i]) && (!Number(paths[i].calls) || c.floor === Number(paths[i].calls))
  const once = (all: unknown[], v: unknown) => all.filter((x) => x === v).length === 1
  const out = paths.map((p, i) => calc.findIndex((c) => c.name !== '' && letters(c.name) === letters(text(p.name)) && agree(i, c)))
  paths.forEach((_, i) => {
    if (out[i] >= 0 || !once(fees, fees[i])) return
    const at = calc.findIndex((c, k) => !out.includes(k) && c.fee === fees[i] && agree(i, c))
    if (at >= 0 && once(calc.map((c) => c.fee), fees[i])) out[i] = at
  })
  if (paths.length === calc.length) paths.forEach((_, i) => out[i] < 0 && !out.includes(i) && agree(i, calc[i]) && (out[i] = i))
  return out
}

interface Offered {
  /** The option the page opens on. */
  lead: number
  /** How long the launch runs, when something says so. */
  days?: number
  callWord: string
  guarantee: string
}

function optionsFrom(paths: Raw[], sized: Array<CalcOption | undefined>, { lead, days, callWord, guarantee }: Offered): OptionStory[] {
  const names = paths.map((p) => ({ tag: text(p.tag), name: text(p.name) }))
  const options = paths.map((p: Raw, i): OptionStory => {
    const price = text(p.price)
    const outcome = text(p.outcome)
    const calls = Number(p.calls) || sized[i]?.floor || undefined
    const fee = sized[i]?.fee ?? launchFee({ name: text(p.name), price, outcome }, days)
    const all = list(p.lines).map(text).filter(Boolean)
    const explicit = list(p.terms).map(text).filter(Boolean)
    const own = explicit.length > 0 || Boolean(p.then)
    const lines = own ? all : all.filter((l) => !TERM.test(l))
    const small = own ? explicit : all.filter((l) => TERM.test(l))
    const after = p.then
      ? { then: { price: text(p.then.price), fee: money(text(p.then.price)) ?? 0, from: text(p.then.from), decide: text(p.then.decide) || undefined, upkeep: text(p.then.upkeep) || undefined, stop: text(p.then.stop) || undefined, once: text(p.then.once) || undefined }, terms: small }
      : afterwards(small)
    const said = about(names, i, guarantee)
    const cap = text(p.refundCap)
    const without = list(p.without).map(text)
    const agreed = Number(p.perMiss) || undefined
    const none = !agreed && goesWithout({ outcome, lines, terms: after.terms, without })
    const back: Pick<OptionStory, 'perMiss' | 'cap' | 'share'> = none ? {} : refundFor({ fee, calls, perMiss: agreed, cap: cap === '' ? undefined : Number(cap) }, said, guarantee)
    return {
      ...names[i],
      price,
      fee,
      calls,
      outcome,
      lines,
      terms: after.terms,
      recommended: Boolean(p.recommended),
      lead: i === lead,
      ...back,
      guaranteed: !none && (back.perMiss !== undefined || /guarante|\bfloor\b/i.test(promises(outcome)) || standsBehind(said)),
      ads: text(p.adSpend) || adMoney(all),
      adsNote: text(p.adSpend) && !adMoney([...all, ...small]) ? `Plus ${text(p.adSpend)} in ${text(p.adsOn) || 'Meta'} ads` : undefined,
      then: after.then && { ...after.then, once: after.then.once ?? (waits([...small, said].join(' ')) ? `any missed ${callWord} are settled` : undefined) },
      why: text(p.why) || undefined,
      plus: text(p.plus) || undefined,
      without,
      exclusive: text(p.exclusive?.text) ? { states: known(p.exclusive.states), text: text(p.exclusive.text) } : undefined,
    }
  })
  /* "Everything in Ads only, plus:" brings that option's ad money with it. */
  return options.map((o) => {
    const ads = o.ads ?? options.find((x) => x !== o && x.name !== '' && o.plus?.toLowerCase().includes(x.name.toLowerCase()))?.ads
    return { ...o, ads, adsNote: o.adsNote ?? (!ads && options.some((x) => x.adsNote) ? 'No ads to pay for' : undefined) }
  })
}

/** How long the launch runs, when the calendar sets it or the promise says it: "40 calls in 60 days". */
function saidDays(hero: Raw, outcome: string) {
  const said = [outcome, hero.h1Highlight, hero.h1Outcome, hero.h1Rest].map(text).join(' ').match(/\b(\d{2,3})[\s-]days?\b/i)
  const days = Number(hero.calendar?.days) || Number(said?.[1])
  return days >= 14 && days <= 120 ? days : undefined
}

/* ---------- where the ads run ---------- */

/** Ours run on Facebook unless the plan names somewhere else, and ads in one place say nothing about ads in another. */
const PLACES = [/google|search/i, /linkedin/i, /youtube/i, /tiktok/i, /facebook|\bmeta\b|instagram/i]
const HOME = PLACES[PLACES.length - 1]
/** Work that is not an ad, so a place named with it isn't either. */
const OTHER_WORK = /\b(?:outreach|messages?|invitations?|profiles?|inbox|e-?mails?|calls?|calling|phones?|texts?|posts?|mail|partners?|referrals?)\b/i

interface Placed {
  where: RegExp[]
  maybe: boolean
}

/** The places a plan puts ads in: named right before the word ("Google and Facebook ads"), after it ("ads on TikTok"), or
 *  anywhere in an item that is about nothing else. "LinkedIn outreach and optional Meta ads" is Facebook alone. */
const adsIn = (words: string, whole: boolean): Placed[] =>
  (whole ? [promises(words)] : sentences(promises(words)))
    .filter((s) => /\bads?\b/i.test(s))
    .map((s) => {
      const near = [...s.matchAll(/([^.;:(]*?)\bads?\b(?:[^.;,(]*?\bon\b([^.;(]*))?/gi)].map((m) => `${m[1].split(OTHER_WORK).pop()} ${m[2] ?? ''}`).join(' ')
      const where = PLACES.filter((re) => re.test(whole ? s.replace(new RegExp(`\\b\\w+ ${OTHER_WORK.source}`, 'gi'), ' ') : near))
      return { where: where.length ? where : [HOME], maybe: CHOICE.test(s) }
    })

/* ---------- how one name becomes a call ---------- */

function journeyFrom(m: Raw, targets: Target[], company: string, callWord: string): Journey {
  const j: Raw = m.journey ?? {}
  const samples = list(m.creative?.samples)
  const mail: Raw | undefined = samples.find((s: Raw) => s.kind === 'email')
  const dm = list(m.linkedin?.messages)
  const target = j.target ?? targets[0]
  const name = text(target?.name) || 'First on your list'
  const facts = factsFrom(target?.facts)
  const owner = facts.find((f) => /owner/i.test(f.label))
  const kind = (target?.kind as SiteKind) ?? kindOf(`${name} ${target?.sub ?? ''}`)
  const ad: Journey['ad'] = j.ad && {
    lines: list(j.ad.lines).map(text),
    picture: text(j.ad.picture),
    headline: text(j.ad.headline),
    button: text(j.ad.button) || 'Apply',
    others: list(j.ad.others).map(text).slice(0, 2),
  }
  const form = list(j.form).map((f: any) => (Array.isArray(f) ? [text(f[0]), text(f[1])] : [text(f.q), text(f.a)]) as [string, string])
  const call = callWord.replace(/s$/, '')
  const body = list(j.email?.body).length ? list(j.email.body).map(text) : list(mail?.lines).map(text)
  const steps: Journey['steps'] = [
    {
      id: 'find',
      tab: 'Find',
      title: 'We find who can say yes',
      body: 'We map every account that fits your rules, then check each contact before anything goes out.',
      you: '45 minutes, for a kickoff and a sample list',
    },
    {
      id: 'write',
      tab: 'Reach',
      title: 'They hear from us, in your voice',
      body: 'Short, plain messages about their own business. Nothing sends until you approve the wording.',
      you: 'One OK on the messages we send',
    },
    {
      id: 'reply',
      tab: 'Reply',
      title: 'They answer, we keep it moving',
      body: 'We work every inbox daily. For the first two weeks you approve each answer before it goes.',
      you: '5 minutes a day for two weeks',
    },
    {
      id: 'check',
      tab: 'Check',
      title: 'We check them against your rules',
      body: 'Bad fits never reach your calendar, and they never count toward your number.',
      you: 'Nothing',
    },
    {
      id: 'book',
      tab: 'Book',
      title: `The ${call} lands on your calendar`,
      body: 'The time, the full conversation and the notes arrive together, so your team walks in ready.',
      you: `Time for the ${callWord} we book`,
    },
  ]
  /* Someone who answers an ad comes to us, so these steps read differently. */
  const led: Partial<Record<Journey['steps'][number]['id'], Raw>> = ad
    ? {
        find: { title: 'We aim at people who can say yes', body: 'We write your rules down first, then build the audience around them.', you: '45 minutes, for one kickoff call' },
        write: { title: 'They see an ad in your words', body: 'Several run at once. Weak ones stop, and the money moves to the winner.', you: 'One OK on the ads we run' },
        ...(form.length ? { reply: { title: 'They apply in about two minutes', body: 'A few short questions sort buyers from browsers before anyone talks.', you: 'Nothing' } } : {}),
        book: { body: 'Reminders go out by text and email. Their answers arrive with the invite, so your team walks in ready.' },
      }
    : {}
  const thread: Message[] = list(j.thread).length
    ? list(j.thread).map((t: Raw) => ({ from: t.from === 'them' ? 'them' : 'us', who: text(t.who) || undefined, text: text(t.text) }))
    : dm.length
      ? dm.map((t: Raw) => ({ from: t.tone === 'in' ? 'them' : 'us', who: text(t.sender) || undefined, text: text(t.text) }))
      : [
          { from: 'them', text: 'Maybe. What would this cost us?' },
          { from: 'us', text: `It depends on your setup, so that is what the ${call} is for. Does Thursday at 10:30 work?` },
          { from: 'them', text: 'Thursday works.' },
        ]
  const rules = list(j.rules).length ? list(j.rules).map(text) : ['Can say yes to the work', 'Fits the area and size you set', 'Not already your customer', 'Agreed to a set time']
  const report = reportFrom(j.report)
  if (report)
    steps.push({
      id: 'learn',
      tab: 'Learn',
      title: 'You sign them, we find more',
      body: `Your team closes. The report shows which ${ad ? 'ads bring people who sign, so those keep running and the rest stop' : 'kinds of buyer sign, so the next list has more of them'}.`,
      you: 'Tell us who signed',
    })
  return {
    /* With no email and no ad to show, the step that shows one is left out. */
    steps: steps.filter((s) => s.id !== 'write' || ad || body.length > 0).map((s) => ({ ...s, ...led[s.id], ...(list(j.steps).find((x: Raw) => x.id === s.id) ?? {}) })),
    target: {
      name,
      sub: text(target?.sub) || undefined,
      person: text(target?.person) || undefined,
      kind,
      place: owner || !FIRMS.has(kind) ? 'The place' : 'The company',
      found: owner ? { label: 'Who owns it', value: owner.value } : (facts[0] ?? { label: 'Why them', value: 'Fits every rule you set' }),
      ask: text(target?.ask) || 'Who can say yes',
    },
    email: {
      from: text(j.email?.from) || company,
      to: text(j.email?.to) || (target ? name : 'Decision maker'),
      subject: text(j.email?.subject) || text(mail?.headline).replace(/^subject:\s*/i, '') || 'quick question',
      body,
    },
    ad,
    form: form.length ? form.slice(0, 5) : undefined,
    thread,
    rules: rules.slice(0, 5),
    miss: text(j.miss) || 'Only looking, with no project',
    event: {
      title: text(j.event?.title) || `${company} and ${target ? name : 'a qualified buyer'}`,
      when: text(j.event?.when) || 'Thursday, 10:30 to 11:00',
      who: text(j.event?.who) || (owner ? 'Owner confirmed' : 'Decision maker confirmed'),
      notes: list(j.event?.notes).map(text),
    },
    crm: {
      name: text(j.crm?.name) || text(m.handoff?.record?.crmName) || 'Your CRM',
      fields: list(j.crm?.fields).length
        ? (list(j.crm.fields) as Array<[string, string]>)
        : list(m.handoff?.record?.properties).map((p: Raw) => [text(p.label), text(p.value)] as [string, string]),
    },
    report,
  }
}

/** Each row is a kind of buyer (or an ad), the calls it brought and how many of them signed. */
function reportFrom(raw: Raw | undefined): Journey['report'] {
  const rows = list(raw?.rows)
    .map(([name, calls, signed]: any) => ({ name: text(name), calls: Number(calls), signed: Number(signed) }))
    .filter((r) => r.name && r.calls > 0 && r.signed >= 0 && r.signed <= r.calls)
  const next = text(raw?.next)
  return rows.length > 1 && next ? { name: text(raw?.name) || 'Weekly report', when: text(raw?.when) || undefined, rows: rows.slice(0, 3), next } : undefined
}

/** The ad's first line, short enough to sit on a drawing of the ad. */
function adLine(sample: Raw | undefined) {
  const line = text(sample?.headline).replace(/\s+in\s+(?:\[[^\]]*\]|[A-Z][\w\s]*)(?=\?)/, '')
  return !line ? undefined : line.length <= 30 ? line : /^own /i.test(line) ? 'Own a commercial property?' : undefined
}

/* ---------- the numbers ---------- */

const bounds = (d: Raw) => {
  const { min, max, step } = acvBounds(d as { defaultAcvUsd: number })
  return { acvMin: min, acvMax: max, acvStep: step }
}

/** A sum with a number missing prints "$NaN", or a margin nobody gave, so without them the calculator stays off the page. */
const worked = (d: Raw) =>
  (d.preset === 'paid'
    ? ['defaultAdSpendUsd', 'defaultCostPerAppUsd', 'defaultShowRatePct', 'defaultCloseRatePct', 'defaultOfferValueUsd']
    : ['defaultAcvUsd', 'defaultCloseRatePct', 'defaultGrossMarginPct']
  ).every((k) => Number(d[k]) > 0)

function calcOptions(d: Raw, guaranteed: boolean): CalcOption[] {
  const opts = list(d.options)
  if (opts.length)
    return opts
      .map((o: Raw) => ({
        name: text(o.name) || text(o.label),
        fee: Number(o.totalFeeUsd),
        floor: Number(o.guaranteedCalls),
        modeled: Number(o.modeledCalls ?? o.guaranteedCalls),
        recommended: Boolean(o.recommended),
        guaranteed,
      }))
      .filter((o) => o.fee > 0 && o.floor > 0)
  if (!d.monthlyFeeUsd || !d.guaranteedCalls) return []
  return [
    {
      name: 'This plan',
      fee: Number(d.monthlyFeeUsd) * Number(d.sprintMonths ?? 1),
      floor: Number(d.guaranteedCalls),
      modeled: Number(d.modeledCalls ?? d.guaranteedCalls),
      recommended: true,
      guaranteed,
    },
  ]
}

/* ---------- the story ---------- */

export function composeStory(model: ProposalModel): Story {
  const m = gather(model as unknown as Raw)
  const slug = text(m.slug)
  const client = text(m.client)
  const company = text(m.shortName) || client
  const hero: Raw = m.hero ?? {}
  const cta: Raw = m.close ?? {}
  const calcRaw: Raw = m.numbers?.defaults ?? m.numbers ?? m.calculator?.defaults ?? {}
  const guaranteeText = [m.offer?.guaranteeHeadline, m.offer?.guaranteeTerms].map(text).filter(Boolean).join(' ')
  const calc = calcRaw.preset === 'paid' ? [] : calcOptions(calcRaw, standsBehind(guaranteeText))
  const paths = list(m.offer?.paths ?? m.offer?.options)
  const pairs = paired(paths, calc)
  /* One option leads everywhere: the cover, the summary, the calculator and the last screen. */
  const lead = [paths.findIndex((p) => p.recommended), paths.findIndex((p, i) => Number(p.calls) || calc[pairs[i]]), 0].find((i) => i >= 0)!
  const callWord = text(m.callWord) || (/meeting/i.test(text(paths[lead]?.outcome)) ? 'meetings' : 'calls')
  const single = callWord.replace(/s$/, '')
  const told = saidDays(hero, text(paths[lead]?.outcome))
  const days = told ?? 60
  const options = optionsFrom(paths, pairs.map((k) => calc[k]), { lead, days: Number(calcRaw.sprintMonths) * 30 || told, callWord, guarantee: guaranteeText })
  const pick: OptionStory | undefined = options[lead]
  const appendices = [...list(m.appendices), ...(m.appendix ? [m.appendix] : [])]
  const { items: targets, total } = targetsFrom(m.targets, appendices)
  const market = marketFrom(m.market, list(m.evidence))
  const cover = coverFrom(hero, pick, days, market.lanes, targets, callWord, m)
  /* What the small drawings call the people on the list: the real first targets, or the kinds of buyer on the calendar. */
  const names = targets.length >= 2 ? targets.slice(0, 4).map((t) => t.name) : (cover.calendar?.labels ?? []).map((l) => l.name)
  const { stories, headline } = proofFrom(m.proof)
  const refs = references(m.team)
  const callable = refs.filter((r) => r.canCall)
  const callers = callable.map((p) => p.name.split(' ')[0])
  const greeting = text(cta.from) || firstNames(text(m.preparedFor))
  const intro = introLink(EMAIL, company, callers, greeting)
  /* What this buyer sells stands on every drawing of a place they could sell it to. */
  const gear = (['ev', 'solar'] as const).find((g): g is Gear => g === text(hero.artwork))
  const dealWord = text(calcRaw.dealWord) || 'customer'
  /* Screens keep the ids the open tracker and its alerts already know: `offer`, `calculator`, `team`, `close`. */
  const chapters: Chapter[] = []
  const back = [...list(m.evidence).filter((e) => e !== market.from), ...appendices]
  const backId = (i: number) => (i <= 0 ? 'appendix' : `appendix-${i + 1}`)
  const fullList = back.findIndex((a) => NAMED.test(text(list(a.columns)[0])))
  const titled = (raw: Raw | undefined, fallback: string) => text(raw?.title) || fallback
  const extra = (raw: Raw | undefined) => ({ lede: text(raw?.lede) || undefined, note: text(raw?.note) || undefined })
  const chapter = (id: string, nav: string, screens: Array<Screen | false | undefined>) => {
    const kept = screens.filter(Boolean) as Screen[]
    if (!kept.length) return
    /* The way to say yes keeps its own address, because every button on the page points at it. */
    const own = kept[0].kind === 'start' ? 'close' : id
    chapters.push({ id: own, nav, screens: kept.map((s, i) => (i === 0 ? { ...s, id: own } : s)) })
  }

  /* Plan */
  const lanes = list(m.channels?.lanes)
  const included = list(m.included?.items).length
    ? list(m.included.items).map((x: Raw) => ({
        kind: (x.kind as IncludedKind) ?? includedKind(text(x.title)),
        title: text(x.title),
        line: text(x.line),
        meta: text(x.meta) || undefined,
        sample: text(x.sample) || undefined,
      }))
    : lanes.map((l: Raw) => ({ kind: includedKind(text(l.name)), title: text(l.name), line: text(l.summary), meta: text(l.metric) || undefined, sample: undefined as string | undefined }))
  const ad = adLine(list(m.creative?.samples).find((s: Raw) => s.kind === 'ad'))
  included.forEach((x) => (x.sample ??= x.kind === 'ads' ? ad : undefined))
  const steps: Step[] = list(m.system?.steps)
    .slice(0, 4)
    .map((s: Raw) => ({ kind: (s.kind as IncludedKind) ?? includedKind(text(s.name)), name: text(s.name), line: text(s.line), sample: text(s.sample) || (s.kind === 'ads' ? ad : undefined) }))
  const groups = partsFrom(m, steps)
  const parts = groups.flatMap((g) => g.parts)
  /* With a step for every group of parts, the cover can draw the system itself. `"exhibit": "calendar"` keeps the calls. */
  if (steps.length >= 3 && groups.length === steps.length && !/^(?:calendar|art)$/.test(text(hero.exhibit)))
    cover.layers = {
      steps: steps.map((s, i) => ({ name: groups[i].name || s.name, parts: groups[i].parts.map(({ name, keep, art }) => ({ name, keep, art })) })),
      place: (m.journey?.target?.kind as SiteKind) ?? targets[0]?.kind ?? 'company',
      gear,
      wins: text(hero.wins) || `Your next ${dealWord}`,
    }
  chapter('plan', 'The plan', [
    /* For whoever reads this without the call: the promise, the price, the risk and the next step, before any detail.
       `"glance": false` leaves it out, for a page shown before a price has been talked about. */
    m.glance !== false &&
      stories.length > 0 &&
      (options.length > 0 || market.lanes.length > 0) && { kind: 'glance', id: 'plan', title: days ? `${days}-day plan summary` : 'Plan summary' },
    list(m.asks?.rows).length > 0 && {
      kind: 'asks',
      id: 'asks',
      title: titled(m.asks, 'What you told us, and what this plan does about it.'),
      ...extra(m.asks),
      rows: list(m.asks.rows).slice(0, 4).map((r: Raw) => ({ ask: text(r.ask), answer: text(r.answer), to: text(r.to) || undefined })),
    },
    /* A seller of calls does one step of this. The screen draws that step in a small box and the whole path in ours. */
    steps.length >= 3 && {
      kind: 'system',
      id: 'system',
      title: titled(m.system, `Booked ${callWord} are one step. We build all ${word(steps.length).toLowerCase()}.`),
      ...extra(m.system),
      steps,
      built: text(m.system.built) || 'What we build with you',
      sold: Math.min(steps.length, Number(m.system.sold) || 2) - 1,
      soldBy: text(m.system.soldBy) || 'Most lead generation stops here',
      loop: text(m.system.loop) || undefined,
      client: company,
      targets: names,
      example: text(m.journey?.target?.name) || undefined,
      site: (m.journey?.target?.kind as SiteKind) ?? targets[0]?.kind,
      callWord,
    },
    included.length > 0 && {
      kind: 'included',
      id: 'included',
      title: titled(m.included ?? m.channels, `Everything between a cold list and a booked ${single}.`),
      ...extra(m.included ?? m.channels),
      items: included,
      client: company,
      targets: names,
      example: text(m.journey?.target?.name) || undefined,
      site: (m.journey?.target?.kind as SiteKind) ?? targets[0]?.kind,
      callWord,
    },
  ])

  /* Proof comes before the market: nobody studies a stranger's plan until they know it has worked. */
  const voiceIds: string[] = list(m.voices?.people ?? m.voices).map(text)
  /* A proposal written for this design shows the voices it names. An older one lends the quotes of its references. */
  const speakers = (voiceIds.length ? voiceIds.map((id) => person(id)) : m.design === 'v3' ? [] : refs).filter((p) => p.quote).slice(0, 3)
  const others = stories.slice(1, 3)
  /* Clients from another trade prove what we're like to work with, so they can stand beside the team and leave the results to the buyer's own trade. */
  const late = text(m.voices?.after) === 'team'
  const spoken = Array.isArray(m.voices) ? undefined : m.voices
  const quotes: Screen | false = speakers.length > 0 && {
    kind: 'voices',
    id: 'voices',
    title: titled(spoken, late ? 'Ask them what we’re like.' : callable.length ? 'Ask the people we’ve done this for.' : 'What the people we’ve done this for say.'),
    ...extra(spoken),
    people: speakers,
    call: callable.slice(0, 5),
    more: text(m.voices?.more) || undefined,
    intro,
  }
  const prints = list(m.work?.pieces ?? m.work).slice(0, 2).map((id) => ranAs(text(id)))
  /* Subset counts only print when the larger total is also shown on the page. */
  const brought = prints.flatMap((p) => (p.back ? [{ ...p.back, also: stories.some((s) => s.client === p.client) ? p.back.also : undefined }] : []))[0]
  chapter('proof', 'Results', [
    stories.length > 0 && {
      kind: 'proof',
      id: 'proof',
      title: titled(m.proof, headline ?? `${stories[0].big} ${stories[0].unit}${stories[0].span ? ` ${stories[0].span}` : ''}.`),
      ...extra(m.proof),
      lead: inWords(stories[0]),
      others: others.length === 1 ? others : others.map(inWords),
    },
    prints.length > 0 && {
      kind: 'work',
      id: 'work',
      title: titled(m.work, prints[0].headline ?? 'What an ad of yours could look like.'),
      ...extra(m.work),
      lede: text(m.work?.lede) || 'Yours would carry your offer, and nothing runs until you OK it.',
      pieces: prints.map((p) => p.piece),
      brought,
    },
    !late && quotes,
  ])

  /* Market */
  const gap: Raw | undefined = m.gap ?? m.category
  const columns = list(gap?.columns).map(text)
  const gapRows = list(gap?.rows).map((r: Raw) => ({ name: text(r.name), you: Boolean(r.isProspect), cells: list(r.channels) as Reach[], note: text(r.note) || undefined }))
  const peers = gapRows.filter((r) => !r.you)
  /* What this plan runs, in whatever words the proposal used for it. */
  const work = (
    included.length
      ? included.map((x) => `${x.kind === 'calls' ? 'phone' : x.kind} ${x.title}`)
      : /* A part's line says why it helps, "so calls don't hang on referrals", so only its name says what it does. */
        parts.length
        ? parts.map((p) => p.name)
        : options.flatMap((o) => [o.outcome, ...o.lines])
  )
    .join(' ')
    /* "With no ad spend" says what the plan leaves out. */
    .replace(/(?:\b(?:no|without|zero)|\$0)\s+(?:paid\s+)?ad(?:s|vertising)?\b(?:\s+(?:spend|budget))?/gi, ' ')
  const runs = (re: RegExp) => re.test(work)
  const ads = included.length
    ? included.flatMap((x) => adsIn(`${x.title}. ${x.line}`, x.kind === 'ads'))
    : parts.length
      ? parts.flatMap((p) => adsIn(p.name, /\bads?\b/i.test(p.name)))
      : options.flatMap((o) => o.lines).flatMap((l) => adsIn(l, false))
  const placed = (c: string): Reach | undefined => {
    const where = PLACES.find((re) => re.test(c)) ?? HOME
    const here = ads.filter((a) => a.where.includes(where))
    return here.length ? (here.every((a) => a.maybe) ? 'optional' : 'primary') : undefined
  }
  const ours = (c: string): Reach | undefined => {
    if (/\bads?\b|paid|social|google|search|facebook|\bmeta\b/i.test(c)) return placed(c)
    const does = (/outbound|direct|owner/i.test(c) && runs(/mail|linkedin|phone|calling|outbound|outreach/i)) || (/mail/i.test(c) && runs(/mail/i)) || (/linkedin/i.test(c) && runs(/linkedin/i)) || (/call|phone/i.test(c) && runs(/\bcall(s|ing)\b|phone/i)) || (/partner|referral/i.test(c) && runs(/partner|referral/i))
    return does ? 'primary' : undefined
  }
  /* The buyer's own row is where the plan puts them, on top of whatever they already do. */
  const today = gapRows.find((r) => r.you)
  const planned: Reach[] = list(gap?.plan).length ? list(gap?.plan) : columns.map((c, i) => ours(c) ?? today?.cells[i] ?? 'unseen')
  const plan = planned.some((c) => c !== 'unseen') ? { name: 'You, with this plan', cells: planned } : undefined
  const kinds = market.lanes.length
  chapter('market', 'Your market', [
    kinds > 0 && {
      kind: 'market',
      id: 'market',
      title: titled(
        m.market ?? market.from,
        `${word(kinds)} ${kinds > 1 ? 'kinds' : 'kind'} of buyer${market.states.length ? ` across ${market.states.length > 1 ? `${word(market.states.length).toLowerCase()} states` : 'one state'}` : ', counted'}.`,
      ),
      ...extra(m.market ?? market.from),
      /* A count from public records is a first count, and the buyer will check one they know. */
      ...(m.market && !text(m.market.note) && { note: 'These are early counts, before we take out repeats, poor fits and your current clients.' }),
      states: market.states,
      /* Beside a map there is room for the counts or the notes, and the counts are the argument. */
      lanes: market.states.length && kinds > 4 ? market.lanes.map(({ note: _note, ...l }) => l) : market.lanes,
      unit: market.unit,
      pins: market.pins,
    },
    m.funnel && (text(m.funnel.title) || list(m.funnel.steps).some((s: Raw) => s.displayValue)) && {
      kind: 'funnel',
      id: 'routes',
      title: titled(m.funnel, `The path from first touch to a ${single}.`),
      ...extra(m.funnel),
      calls: pick?.calls,
      unit: callWord,
      guaranteed: pick?.guaranteed ?? false,
      client: company,
      steps: list(m.funnel.steps).map((s: Raw) => ({
        title: text(s.title),
        detail: text(s.detail),
        value: text(s.displayValue) || undefined,
        fix: text(s.fix) || undefined,
        highlight: Boolean(s.highlight),
      })),
    },
    targets.length >= 3 && {
      kind: 'targets',
      id: 'targets',
      title: titled(m.targets, `${word(Math.min(6, targets.length))} example accounts across your markets.`),
      ...extra(m.targets),
      items: targets.slice(0, 6),
      more: total > 6 && fullList >= 0 ? { text: text(m.targets?.more) || `All ${total} are in the back`, id: backId(fullList) } : undefined,
      gear,
    },
    peers.length >= 2 && {
      kind: 'gap',
      id: 'gap',
      title: titled(gap, peers.some((p) => p.cells.includes('primary')) ? 'Where your competitors show up, and where this plan puts you.' : 'Where your competitors show up: almost nowhere.'),
      lede: text(gap?.lede) || undefined,
      note: text(gap?.takeaway) || undefined,
      columns,
      rows: peers.map(({ you: _you, ...r }) => r),
      plan,
    },
  ])

  /* How it works */
  const hasJourney = m.journey || m.process || m.creative || m.linkedin || m.handoff
  const journey = journeyFrom(m, targets, company, callWord)
  const bench = benchFrom(m, company)
  chapter('how', 'How it works', [
    Boolean(hasJourney) && {
      kind: 'journey',
      id: 'journey',
      title: titled(m.journey, journey.report ? `How one name becomes a signed ${dealWord}.` : `How one name becomes a booked ${single}, with little work from you.`),
      ...extra(m.journey),
      journey,
      gear,
    },
    bench && {
      kind: 'bench',
      id: 'linkedin',
      title: titled(m.bench ?? m.linkedin, `One person can send about ${bench.each} LinkedIn invitations a week. So we bring ${bench.people}${bench.upTo ? ` to ${bench.upTo}` : ''}.`),
      lede: text((m.bench ?? m.linkedin)?.lede) || 'Real, ID-verified people. You approve how they introduce themselves and every word they send.',
      note: text(m.bench?.note) || undefined,
      ...bench,
      callWord,
    },
  ])

  /* Numbers */
  const numbersRaw: Raw | undefined = m.numbers ?? m.calculator
  const monthly = options.flatMap((o) => (o.then ? [{ name: o.name, fee: o.then.fee }] : []))
  /* The sum uses the price and the number of calls on the price screen, whatever the calculator was given. */
  const onSale = options.flatMap((o, i): CalcOption[] =>
    o.fee && o.calls ? [{ name: o.name, fee: o.fee, floor: o.calls, modeled: Math.max(o.calls, calc[pairs[i]]?.modeled || 0), recommended: o.lead, guaranteed: o.guaranteed, ads: adsOver(o.ads, days), then: o.then, perMiss: o.perMiss, cap: o.cap, share: o.share }] : [],
  )
  /* On top of the ads the buyer pays us, so a month's sum without our price would be too good. A page with no prices leaves it out
     and says so. */
  const monthFee = Number(calcRaw.monthlyFeeUsd) || pick?.then?.fee || (pick && isMonthly(pick.price) ? money(pick.price) : undefined)
  const sum = calcRaw.preset === 'paid' ? worked(calcRaw) && (monthFee !== undefined || !options.length) : worked(calcRaw) && (onSale.length > 0 || calc.length > 0)
  const kept = parts.filter((p) => p.keep).length
  /* What a miss gives back, on the options whose refund is a figure. */
  const sized = options.filter((o) => o.calls && o.fee)
  const refundable = sized.filter((o) => o.perMiss).map((o) => ({ name: o.name, calls: o.calls!, perMiss: o.perMiss!, cap: o.cap, share: o.share, fee: o.fee!, recommended: o.lead }))
  const main = refundable.find((o) => o.recommended) ?? refundable[0]
  const alternative = typeof m.offer?.orWorkFree === 'boolean' ? m.offer.orWorkFree : worksFree(guaranteeText)
  const hire = ownPeople(m, days, parts, callWord, pick, options.length > 1)
  /* What it could be worth, then everything it buys, then what that costs with people of their own, right before the price. */
  chapter('calculator', 'Your numbers', [
    calcRaw.preset !== 'paid' && sum && {
      kind: 'numbers',
      id: 'calculator',
      title: titled(numbersRaw, 'What it could be worth, on your own numbers.'),
      ...extra(numbersRaw),
      numbers: {
        preset: 'outbound',
        options: onSale.length ? onSale : calc,
        months: Number(calcRaw.sprintMonths) || Math.max(1, Math.round(days / 30)),
        acv: Number(calcRaw.defaultAcvUsd),
        ...bounds(calcRaw),
        close: Number(calcRaw.defaultCloseRatePct),
        margin: Number(calcRaw.defaultGrossMarginPct),
        ltvYears: Number(calcRaw.ltvYears ?? 3),
        upfrontGp: Number(calcRaw.defaultUpfrontGpUsd ?? 0),
        dealWord,
        callWord,
      },
    },
    calcRaw.preset === 'paid' && sum && {
      kind: 'numbers',
      id: 'calculator',
      title: titled(numbersRaw, 'What it could be worth, on your own numbers.'),
      ...extra(numbersRaw),
      numbers: {
        preset: 'paid',
        fee: monthFee ?? 0,
        fees: monthly.length > 1 && monthly.some((f) => f.fee === monthFee) && new Set(monthly.map((f) => f.fee)).size > 1 ? monthly : undefined,
        adSpend: Number(calcRaw.defaultAdSpendUsd),
        adSpendMax: Number(calcRaw.maxAdSpendUsd ?? Number(calcRaw.defaultAdSpendUsd) * 3),
        costPerApp: Number(calcRaw.defaultCostPerAppUsd),
        show: Number(calcRaw.defaultShowRatePct),
        close: Number(calcRaw.defaultCloseRatePct),
        offer: Number(calcRaw.defaultOfferValueUsd),
        offerMax: Number(calcRaw.maxOfferValueUsd ?? Math.max(75_000, Number(calcRaw.defaultOfferValueUsd) * 2)),
        margin: Number(calcRaw.defaultGrossMarginPct) || undefined,
        dealWord: text(calcRaw.dealWord) || 'client',
        callWord,
      },
    },
  ])
  chapter('stack', 'What you get', [
    parts.length > 0 && {
      kind: 'stack',
      id: 'stack',
      title: titled(m.stack, `${word(parts.length)} parts, built in ${days} days. ${stays(kept, parts.length)}`.trim()),
      ...extra(m.stack),
      days,
      groups,
    },
    parts.length > 0 && hire && { kind: 'hire', id: 'hire', ...hire, title: titled(m.hire, hire.title), ...extra(m.hire) },
  ])

  /* Price */
  /* When the calls are only the proof that a system works, the promise says so and names what it is: money back. */
  const proves = steps.length > 0 && refundable.length > 0 && refundable.every((o) => o.share && allBack(o))
  chapter('offer', 'Price', [
    options.length > 0 && {
      kind: 'price',
      id: 'offer',
      title: titled(m.offer, `${word(options.length)} way${options.length > 1 ? 's' : ''} to start, *priced up front.*`),
      ...extra(m.offer),
      options,
      parts,
    },
    (refundable.length > 0 || guaranteeText !== '') && {
      kind: 'guarantee',
      id: 'guarantee',
      title: titled(
        m.guarantee,
        !main
          ? 'What happens *if we come up short.*'
          : proves
            ? 'If we miss, *you get money back.*'
          : !refundable.every(allBack)
            ? `If we come up short, *you get money back${alternative ? ' or we keep working free' : ''}.*`
            : refundable.every((o) => o.share)
              ? 'If we miss, *that share of your fee comes back.*'
              : refundable.length > 1
                ? `You pay for the ${callWord} we book. *The rest of your money comes back.*`
                : `Every ${single} we miss is ${exact(main.perMiss)} back. *Miss all ${main.calls} and you get it all back.*`,
      ),
      ...extra(m.guarantee),
      lede: text(m.guarantee?.lede) || (proves ? `The ${callWord} are how we’ll both know the system works, so that’s the number we guarantee.` : undefined),
      options: refundable,
      callWord,
      written: text(m.offer?.guaranteeHeadline) || undefined,
      terms: text(m.offer?.guaranteeTerms) || undefined,
      alternative,
      freeFor: alternative ? freeFor(guaranteeText) : undefined,
      counts: list(m.offer?.counts).map(text),
      strikes: options.length > 0 && options.every((o) => o.then?.decide),
      only: refundable.length > 0 && refundable.length < sized.length ? refundable.map((o) => o.name).join(' and ') : undefined,
    },
  ])

  /* Team, then the way to say yes */
  const stops = factsFrom(m.journey?.target?.facts).find((f) => /\bstop/i.test(f.label))?.value
  const taken = new Set([...included, ...steps].map((x) => x.kind))
  const team: Person[] = list(m.team?.members).map((x: Raw, i: number) => {
    const id = idFor(text(x.name))
    const art = i === 0 ? undefined : drawn(`${text(x.detail)} ${text(x.role)}`, taken)
    return { id, name: text(x.name), role: text(x.role), photo: PEOPLE[id]?.photo, portrait: PEOPLE[id]?.portrait, proof: text(x.detail), art, stops: art === 'owner' ? stops : undefined }
  })
  const phases = list(m.timeline).map((p: Raw) => ({ when: text(p.when), title: text(p.title), items: list(p.items).map(text) }))
  /* An answer kept in the library says "{days} days" and "{decide}", so it matches whatever this plan runs for. */
  const said = (s: unknown) => text(s).replace(/\{days\}/g, String(days)).replace(/\{decide\}/g, pick?.then?.decide ?? `Day ${days - 15}`)
  const answers = (raw: any) =>
    list(raw?.items ?? raw).map((f: any) => {
      if (typeof f === 'string' && !FAQ[f]) throw new Error(`Unknown question "${f}". Use an id from library/faq.json: ${Object.keys(FAQ).join(', ')}`)
      const { q, a } = typeof f === 'string' ? FAQ[f] : f
      return { q: said(q), a: said(a) }
    })
  const faq = answers(m.faq)
  const standing = answers(m.questions)
  /* The people a buyer can call stand beside the quotes. With no quotes on the page, they stand beside the team. */
  const beside = speakers.length ? [] : callable
  /* A pick-any row starts with everything on, because the plan covers all of it. A pick-one row waits for them. */
  const choices = list(cta.choices).map((c: Raw) => {
    const answers = list(c.options).map(text)
    return { label: text(c.label), options: answers, many: Boolean(c.many), picked: c.picked === undefined ? (c.many ? answers : []) : answers.filter((o) => list(c.picked).map(text).includes(o)) }
  })
  chapter('team', 'Team', [
    team.length > 0 && {
      kind: 'people',
      id: 'team',
      title: titled(m.team, beside.length ? "Who you'll work with, and who you can ask about us." : "Who you'll work with every week."),
      lede: text(m.team?.lede) || undefined,
      team,
      references: beside,
      rhythm: list(m.team?.rhythm).map((r: any) => (Array.isArray(r) ? { when: text(r[0]), what: text(r[1]) } : { when: text(r.when), what: text(r.what) })),
      client: company,
      targets: names,
      days,
      intro,
      callWord,
    },
    late && quotes,
    faq.length > 0 && {
      kind: 'faq',
      id: 'faq',
      title: titled(m.faq, 'What people ask before they start.'),
      items: faq,
      ask: { email: EMAIL, booking: text(cta.booking) || BOOKING, client: company },
    },
  ])
  chapter('close', 'Start', [
    {
      kind: 'start',
      id: 'close',
      title: titled(m.start, text(cta.heading) || 'Pick a week and we begin.'),
      lede: text(m.start?.lede) || text(cta.body) || undefined,
      options: options.map((o) => ({ name: o.name, price: o.price, ads: o.ads, then: o.then, recommended: o.lead, calls: o.calls, atLeast: new RegExp(`\\b${o.calls}\\+`).test(o.outcome) })),
      parts,
      phases,
      choices,
      questions: choices.length ? [] : list(cta.agenda).map(text),
      email: EMAIL,
      booking: text(cta.booking) || BOOKING,
      sign: text(cta.sign) || undefined,
      client: company,
      greeting,
      callWord,
      callers,
      signature: text(cta.signature) || BRAND.signature,
    },
  ])

  const appendix: Screen[] = back.map((a: Raw, i) => ({
    kind: 'table',
    id: backId(i),
    title: titled(a, 'The full list'),
    lede: text(a.lede) || undefined,
    table: table(a),
  }))
  if (standing.length)
    appendix.push({ kind: 'faq', id: 'questions', title: titled(m.questions, 'Common questions'), lede: text(m.questions?.lede) || undefined, items: standing })

  /* An answer links only to a screen this page has. */
  const ids = new Set([...chapters.flatMap((c) => [c.id, ...c.screens.map((s) => s.id)]), ...appendix.map((s) => s.id)])
  for (const s of chapters.flatMap((c) => c.screens)) if (s.kind === 'asks') s.rows = s.rows.map((r) => (r.to && !ids.has(r.to) ? { ...r, to: undefined } : r))

  return typeset({
    slug,
    client,
    clientLogo: m.clientLogo as Logo | undefined,
    preparedFor: text(m.preparedFor),
    forName: [text(m.preparedFor), text(m.preparedFor).toLowerCase().includes(client.toLowerCase()) ? '' : client].filter(Boolean).join(', '),
    cover,
    chapters,
    appendix,
    hasPrice: options.length > 0,
  })
}

/** Values the page prints get real quotes and commas; addresses, ids and dates the page parses stay as they are. */
const LITERAL = new Set(['src', 'url', 'id', 'slug', 'photo', 'portrait', 'poster', 'page', 'booking', 'sign', 'intro', 'email', 'when', 'kind', 'art', 'artwork', 'to', 'states'])

function typeset<T>(value: T, key = ''): T {
  if (typeof value === 'string') return (LITERAL.has(key) ? value : printed(value)) as T
  if (Array.isArray(value)) return (LITERAL.has(key) ? value : value.map((v) => typeset(v, key))) as T
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, typeset(v, k === 'email' && plain(v) ? '' : k)])) as T
  return value
}

const printed = (s: string) =>
  s
    .replace(/(^|[\s(\[])"/g, '$1\u201c')
    .replace(/"/g, '\u201d')
    .replace(/(^|[\s(\[])'/g, '$1\u2018')
    .replace(/'/g, '\u2019')
    .replace(/\s+·\s+/g, ', ')
    /* "Week 1" and "Day 60" are one word to a reader, so they never split across lines. */
    .replace(/\b(Weeks?|Days?|Option) (\d)/g, '$1\u00a0$2')
    .replace(/(\d) sq ft\b/g, '$1\u00a0sq\u00a0ft')

const AFTER_A_NAME = /^(?:jr|sr|i{1,3}|iv|ph\.? ?d|m\.?d|j\.?d|mba|cpa|cfa|pe|pmp|esq|dds|dvm|rn)\.?$/i

/** "Dr. Dana Brooks, PhD and Sam Ortiz at Northstar Ops" becomes "Dana and Sam". */
export function firstNames(preparedFor: string) {
  const people = preparedFor
    .split(/\s*(?:,|&|\band\b)\s*/i)
    .map((p) => p.replace(/\s+(?:at|of|from)\s+.*$/i, '').replace(/^(?:dr|mr|mrs|ms|mx|prof)\.?\s+/i, '').trim())
    .filter((p) => p && !AFTER_A_NAME.test(p))
  const names = people.map((p) => p.split(/\s+/)[0]).filter((n) => /^\p{Lu}/u.test(n) && !/^(your|team|the)$/i.test(n))
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : (names[0] ?? '')
}

function coverFrom(hero: Raw, pick: OptionStory | undefined, days: number, lanes: Lane[], targets: Target[], callWord: string, m: Raw): Story['cover'] {
  const highlight = text(hero.h1Highlight)
  const rest = text(hero.h1Outcome) || text(hero.h1Rest)
  const cal: Raw = hero.calendar ?? {}
  const calls = Number(cal.calls) || pick?.calls || 0
  /* ["Hotel", 2] joins in Week 2, so its first call is never drawn before then. ["Casino", 2, 2] also gets two calls at most. */
  const labels = list(cal.labels).length
    ? list(cal.labels).map((l: any) => (Array.isArray(l) ? { name: text(l[0]), from: Number(l[1]) || 1, most: Number(l[2]) || undefined } : { name: text(l), from: 1 }))
    : lanes.map((l) => ({ name: short(l.name), from: 1 }))
  const names = lanes.length ? [] : targets.map((t) => t.name)
  const events = list(cal.events).length
    ? list(cal.events).map((e: Raw) => ({ name: text(e.name), sub: text(e.sub) }))
    : targets.slice(0, 6).map((t) => ({ name: t.name, sub: t.sub ?? '' }))
  return {
    highlight,
    rest,
    highlightFirst: hero.highlightFirst !== false,
    lede: text(hero.lede),
    fit: text(hero.founderFitLine) || undefined,
    kpis: list(hero.kpis).map((k: Raw) => ({ value: text(k.value), label: text(k.label), context: text(k.context) || undefined, good: k.tone === 'signal' || k.role === 'guarantee' })),
    walkthrough: m.walkthrough?.url ? { url: text(m.walkthrough.url), minutes: Number(m.walkthrough.minutes) || 2 } : undefined,
    calendar:
      calls >= 6 && hero.exhibit !== 'art'
        ? { calls, days, unit: callWord, labels, names, events }
        : undefined,
    artwork: text(hero.artwork) || 'market',
  }
}

function short(name: string) {
  return name
    .replace(/\s*\([^)]*\)/g, '')
    .replace(/^(commercial|certified|verified|direct)\s+/i, '')
    .split(/,| and | & /i)[0]
    .trim()
}
