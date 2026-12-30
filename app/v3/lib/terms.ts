import type { OptionStory, Then } from '../types'

/**
 * Reads an offer's own sentences for what it costs and what it promises. A proposal written for this design gives most of
 * it as fields; an older one has only its words. Where a sentence can be read two ways nothing is taken from it: its words
 * stay on the page as they were written, and the page says less.
 */

/** A date or a limit belongs to the sentence it stands in. No look-behind in here: an iPad from before 2023 can't read one,
 *  and one it can't read stops the whole page. */
export const sentences = (s: string) => s.replace(/([.;?!])\s+/g, '$1\n').split('\n').filter(Boolean)

/** What a text promises, sentence by sentence. "No minimums are guaranteed" promises nothing, while "if we don't hit 40, we
 *  work free" does: a condition can be negative without the promise being so. */
export const promises = (s: string) =>
  sentences(s)
    .filter((x) => !/\b(?:no|not|never|without|nothing|\w+n['\u2019]t)\b(?!-)/i.test(x.replace(/\b(?:if|when|unless|until|once|should)\b[^,.;]*/gi, ' ')))
    .join(' ')

/* ---------- prices ---------- */

/** The first dollar figure in a line: "$10,000 upfront" and "$10K upfront" are both 10,000. */
export function money(s: string): number | undefined {
  const hit = s.match(/\$\s?([\d,]+(?:\.\d+)?)\s?([KM])?\b/i)
  if (!hit) return undefined
  return Number(hit[1].replace(/,/g, '')) * (/k/i.test(hit[2] ?? '') ? 1_000 : /m/i.test(hit[2] ?? '') ? 1_000_000 : 1)
}

const dollars = (s: string) => (s.match(/\$[\d,]+(?:\.\d+)?/g) ?? []).map((v) => Number(v.replace(/[$,]/g, '')))

const DATED = '(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\\.?\\s\\d{1,2}'
const MONTHLY = /\$\s?([\d,]+(?:\.\d+)?)(K)?\s*(?:\/\s?mo(?:nth)?\b|(?:(?:a|per|each|every) month|monthly)\b)/i
export const isMonthly = (price: string) => MONTHLY.test(price)
const monthlies = (s: string) => [...s.matchAll(new RegExp(MONTHLY, 'gi'))]
const amount = (hit: RegExpMatchArray) => Number(hit[1].replace(/,/g, '')) * (hit[2] ? 1000 : 1)
/** The low end of a range, right before its high end: "$3K to" in "$3K to $10K a month". */
const LOW_END = /(\$\s?[\d,.]+K?)\s*(?:\bto\b|-|\u2013)\s*$/i

/** "$6,500/mo Mar 12" names the day without a word before it. */
const FROM = new RegExp(`(?:\\b(?:from|on|starts?|starting)|\\/\\s?mo(?:nth)?|\\bmonth)\\s+(Day\\s\\d+|Month\\s\\d+|${DATED})\\b`)
/** Only the day itself, without the word that led to it. */
function firstDay(s: string) {
  const hit = s.match(FROM)
  return hit && Object.assign(hit, { 0: hit[1], index: hit.index! + hit[0].length - hit[1].length })
}
/** "Before Day 45" is a day earlier than "by Day 45", so only "by" names the last day itself. */
const STOP = new RegExp(`\\b(?:stop(?:ped)?|opt(?:s|ed)? out|cancel(?:led|ed)?)\\s+by\\s+(Day\\s\\d+|${DATED})\\b`, 'i')
/** Something the buyer has to ask for. */
export const CHOICE = /\boption(?:al|ally)?\b|\b(?:may|can|could)\b|\bif you (?:want|like|choose|wish|ask|decide|need)\b|\bonly if\b|\b(?:up)?on request\b|\bif requested\b|\bwhen(?:ever)? you want\b/i
const FILLER = /\b(?:then|continues?|converts?|goes|moves|rolls|starts?|starting|automatically|the|plan|it|this|at|to|on|from|into|unless|you|or|and|is|are|a|monthly|retainer|after|sprint|pilot|launch)\b|[^\w$]+/gi

/** "Continues at $4,000/mo on Day 61…" belongs in the small print under an option, not among what it includes. */
export const TERM = /continues at|day 6\d|day 9\d|month \d\+|revenue share|unless (?:you |it's |it is )?stop|cancel|opt out|month to month|billed|\brenews?\b/i

const PLATFORM = '(?:meta|google|facebook|instagram|linkedin|youtube|tiktok|the platforms?)\\b'
const ADS = new RegExp(`\\bads?\\b|\\badvertis|\\bmedia (?:spend|budget)\\b|\\b(?:paid|goes)\\b[^,;]{0,24}\\bto ${PLATFORM}`, 'i')
const PAID_THEM = new RegExp(`^[^,;(]*[,(]?\\s*(?:and\\s+)?(?:paid|goes)\\b[^,;]{0,24}\\bto ${PLATFORM}`, 'i')

/** Money for the ads is the buyer's own spend, never our price: "Meta ads ($3K to $10K/mo, paid straight to Meta)". */
function forAds(said: string, hit: RegExpMatchArray) {
  const tail = said.slice(hit.index! + hit[0].length)
  const next = tail.split(/[,;()+]|\b(?:plus|and|with)\b/i)[0]
  return ADS.test(said.slice(0, hit.index)) || ADS.test(next) || PAID_THEM.test(tail)
}

/** "…with misses settled first" and "…before a monthly fee starts": the monthly price waits for that. */
const MISSES = '\\bmiss(?:es|ed (?:\\w+ )?(?:calls?|meetings?))\\b'
const WAITS = new RegExp(`${MISSES}[^.;]*\\b(?:settled|refunded|made (?:up|good)|paid back|worked free)\\b[^.;]*\\b(?:first|before)\\b`, 'i')
const HELD = /\bno (?:new )?monthly (?:fee|price|retainer|bill)\b[^.;]*\buntil\b[^.;]*\b(?:miss(?:es|ed)|settled|reconciled)\b/i
export const waits = (s: string) => WAITS.test(promises(s)) || sentences(s).some((x) => HELD.test(x))
/** The small print doesn't say it a second time. */
const WAITS_ONLY = new RegExp(`^(?:any |all )?${MISSES}(?: are)? settled first\\.?$`, 'i')

/** What a billing sentence says besides the price, the first day and the last day to stop. "…unless you stop by Day 45, and
 *  any missed calls are refunded first" keeps its second half. Anything between those facts keeps the whole sentence. */
function alsoSaid(said: string, facts: Array<RegExpMatchArray | null | undefined>) {
  const found = facts.filter((f): f is RegExpMatchArray => Boolean(f))
  const end = Math.max(...found.map((f) => f.index! + f[0].length))
  const between = found.reduce((s, f) => s.replace(f[0], ' '), said.slice(0, end)).replace(FILLER, '')
  if (between) return said
  const tail = said.slice(end).replace(/^[\s,;:.]+/, '').replace(/^(?:and|with|but)\s+/i, '').trim()
  return tail.split(/\s+/).length >= 3 && !WAITS_ONLY.test(tail) ? tail.charAt(0).toUpperCase() + tail.slice(1) : ''
}

/** "Continues at $4,000/mo on Day 61 unless you stop by Day 45" as its facts, and the small print without that sentence.
 *  Two prices in one sentence, a range, the money for the ads and a fee the buyer has to ask for ("you may continue at…")
 *  stay in their own words: nobody is charged those by default. With a last day to stop in the same sentence it goes on by
 *  itself, whatever the verb. */
export function afterwards(terms: string[]): { then?: Then; terms: string[] } {
  for (const term of terms) {
    const parts = sentences(term)
    for (const [i, said] of parts.entries()) {
      const fees = monthlies(said).filter((hit) => !forAds(said, hit))
      if (new Set(fees.map(amount)).size !== 1 || LOW_END.test(said.slice(0, fees[0].index))) continue
      const stop = said.match(STOP)
      const begins = firstDay(said) ?? [...said.matchAll(/\b(Day\s\d+|Month\s\d+)/g)].find((d) => !stop || d.index! < stop.index! || d.index! >= stop.index! + stop[0].length)
      if (!begins || (CHOICE.test(said) && !stop)) continue
      const next = parts[i + 1] ?? ''
      const last = stop ?? (ADS.test(next) || monthlies(next).length ? null : next.match(STOP))
      const fee = amount(fees[0])
      const rest = term.replace(said, alsoSaid(said, [fees[0], begins, stop])).trim()
      return {
        then: { price: `$${fee.toLocaleString('en-US')} a month`, fee, from: begins[1], stop: last?.[1] },
        terms: terms.map((t) => (t === term ? rest : t)).filter(Boolean),
      }
    }
  }
  return { terms }
}

/** What the buyer pays for ads on top of our price: "about $6,000 a month", from "About $6,000 a month in ad spend". Ads they
 *  may leave out are not part of the cost. */
export function adMoney(lines: string[]) {
  for (const said of lines.flatMap(sentences)) {
    const hit = monthlies(said).find((h) => amount(h) > 0 && forAds(said, h))
    if (!hit || CHOICE.test(said) || !promises(said)) continue
    const before = said.slice(0, hit.index)
    const low = before.match(LOW_END)?.[1]
    const rough = /(?:\babout|\baround|\broughly|\bestimated|~)\s*(?:\$\s?[\d,.]+K?\s*(?:\bto\b|-|\u2013)\s*)?$/i.test(before)
    return `${rough ? 'about ' : ''}${low ? `${low} to ` : ''}$${hit[1]}${hit[2] ?? ''} a month`
  }
  return undefined
}

/** What those ads cost over the whole launch, at the high end: "$2,000 to $3,000 a month" is $6,000 in 60 days. */
export function adsOver(ads: string | undefined, days: number) {
  const most = Math.max(0, ...[...(ads ?? '').matchAll(/\$\s?([\d,]+(?:\.\d+)?)(K)?/gi)].map(amount))
  return most ? most * (isMonthly(ads!) ? Math.max(1, Math.round(days / 30)) : 1) : undefined
}

/** How long something says it runs, in days: "a 90-day launch", "3 months", "$5K/mo x 3". */
function lasts(s: string) {
  const days = s.match(/\b(\d{2,3})[\s-]days?\b/i)
  const months = s.match(/\b(\d{1,2})[\s-]months?\b|[x\u00d7]\s?(\d{1,2})\b/i)
  return days ? Number(days[1]) : months ? Number(months[1] ?? months[2]) * 30 : undefined
}

/** What an option costs from the first day of the launch to the last. A monthly price counts once for every month, and only
 *  when something says how many there are: a sum on a guess is wrong by two or three times. */
export function launchFee(o: { name: string; price: string; outcome: string }, days?: number) {
  const price = o.price.replace(/[,;]?\s*\bthen\b.*$/i, '')
  const hit = price.match(MONTHLY)
  if (!hit) return money(price)
  const runs = lasts(`${price} ${o.name} ${o.outcome}`) ?? days
  /* Calls counted by the month beside a price by the month: how many the launch brings is anybody's guess. */
  const each = /^[^,\u00b7]*(?:\/\s?mo(?:nth)?|\b(?:a|per|each|every) month)\b/i.test(o.outcome)
  return !runs || each || price.replace(hit[0], '').includes('$') ? undefined : amount(hit) * Math.max(1, Math.round(runs / 30))
}

/* ---------- the guarantee ---------- */

const FREE_WORK = /\bwork(?:s|ed|ing)?\s+(?:for\s+)?free\b|\bfree\s+(?:\w+\s+)?work\b/i
export const worksFree = (guarantee: string) => FREE_WORK.test(promises(guarantee))

/** "…or we work free, for up to 60 more days": how long, never how much money comes back. */
const FREE_FOR = /\b(?:for\s+)?(?:up to|at most|no more than|limited to|capped at|caps? at|a maximum of|another)\s+(?:another\s+)?(\d+\s+(?:(?:more|extra|additional|calendar|business|working)\s+)*(?:days?|weeks?|months?))\b/i
export const freeFor = (guarantee: string) => sentences(guarantee).flatMap((s) => (FREE_WORK.test(s) && s.match(FREE_FOR)?.[1]) || [])[0]

/** Words that put a limit on the money back. One that only says how long free work runs doesn't count. */
const LIMIT = /\bcap(?:s|ped)?\b|\bup to\b|\bat most\b|\bmaximum\b|\blimited\b|\blimit of\b|\bno more than\b|\bexceed|\$[\d,.]+[KM]?\s+(?:in )?total\b|\bnon-?refundable\b|\bcredits?\b|\bno (?:cash|refunds?)\b|\bonly (?:on|for)\b/i
const limited = (s: string) => sentences(s).some((x) => LIMIT.test(/\bfree\b/i.test(x) ? x.replace(FREE_FOR, ' ') : x))

type Named = Pick<OptionStory, 'tag' | 'name'>

/** The sentences of a guarantee that speak about one option: those that name it, and those that name none. "$250 on the
 *  other" is about them all. */
export function about(options: Named[], at: number, guarantee: string) {
  return sentences(guarantee)
    .filter((s) => {
      const numbers = [...s.matchAll(/\boptions?\s+(0?\d\b(?:\s*(?:,|&|\/|\bor\b|\band\b)\s*0?\d\b)*)/gi)].flatMap((m) => m[1].match(/\d+/g)!.map(Number))
      const named = options.map((o, i) => numbers.includes(Number(o.tag.match(/\boption\s+0?(\d)\b/i)?.[1]) || i + 1) || (o.name !== '' && s.toLowerCase().includes(o.name.toLowerCase())))
      return named[at] || !named.some(Boolean) || /\bthe other\b/i.test(s)
    })
    .join(' ')
}

/** The refund as a part of the fee and never as a price for one call: "the share we missed comes back", "a pro-rata refund". A
 *  price per call is what a lead vendor quotes, so nothing on the page may do that sum when the promise doesn't. */
const SHARE = /\bshare\b[^.;]{0,60}\b(?:back|refund)|\brefund[^.;]{0,60}\bshare\b|\b(?:half|a quarter|a third)\b[^.;]{0,40}\bfee\b[^.;]{0,20}\bback\b|\bpro[ -]?rata\b/i

/** Money back for each missed call. A figure the model writes on the option counts, unless the guarantee names a limit that
 *  the option leaves out: then the written words stand alone, because a drawing would promise more. One found in the guarantee
 *  counts when it is the fee shared over the calls and the sentence promises money back. A promise to return the share we
 *  missed is that same sum, said without the figure. `said` is what the guarantee says about this option, and `all` is the
 *  whole of it. */
export function refundFor({ fee, calls, perMiss, cap }: { fee?: number; calls?: number; perMiss?: number; cap?: number }, said: string, all: string): { perMiss?: number; cap?: number; share?: true } {
  /* A limit of nothing is no money back at all, and a guarantee that only speaks about another option is not this one's. */
  if (!fee || !calls || (!perMiss && !said) || (cap === undefined ? limited(said) : !(cap > 0))) return {}
  const promise = promises(all)
  const each = perMiss || (/\bback\b|\brefund/i.test(promise) ? dollars(promise).find((w) => Math.abs(w - fee / calls) < 1) : undefined)
  if (each && dollars(promise).includes(each)) return { perMiss: each, cap }
  if (SHARE.test(promises(said || all))) return { perMiss: each || fee / calls, cap, share: true }
  return each ? { perMiss: each, cap } : {}
}

const PAYS = /\bback\b|\brefund|\bfree\b|\bbill\b|\bcredit/i
const SHORT = /\bmiss(?!ed shows?\b)|\bshort\b|\bfewer\b|\bunder\b|\bbelow\b|\buntil (?:we hit|met)\b|\bif we (?:don['\u2019]t|do not)\b/i
const COUNTED = /\b\d+\b[^.;]{0,60}\bguaranteed\b|\bguarantee[ds]?\b[^.;]{0,40}\b\d+\s+(?:[\w-]+\s+){0,3}(?:calls|meetings|demos|appointments|opportunities)\b/i
const DENIED = /\b(?:no|not|never|without)\b[^.;]*\b(?:guarante|floor\b|minimum (?:number|calls|meetings))/i

/** Whether a promise stands behind a number of calls: something happens for the ones we miss, or the number itself is
 *  guaranteed. "No-shows get replaced free" says neither. */
export const standsBehind = (guarantee: string) => sentences(promises(guarantee)).some((s) => (PAYS.test(s) && SHORT.test(s)) || COUNTED.test(s))

/** An option can say that it comes without the promise: "Without: a guaranteed number of calls". */
export const goesWithout = (o: Pick<OptionStory, 'outcome' | 'lines' | 'terms' | 'without'>) =>
  o.without.some((l) => /guarante|minimum|\bfloor\b/i.test(l)) || [o.outcome, ...o.lines, ...o.terms].some((l) => DENIED.test(l))
