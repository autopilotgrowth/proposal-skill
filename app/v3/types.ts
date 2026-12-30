/** What the page draws. `compose.ts` builds a Story from a model; nothing below the server reads the model itself. */

export interface Logo {
  src: string
  w: number
  h: number
  /** Printed beside a mark that carries no name. */
  word?: string
}

export interface ProofStory {
  client: string
  logo?: Logo
  big: string
  unit: string
  span?: string
  story: string
  /** `to` is the far end of a range: "3 to 4x" is 3, up to 4. */
  series?: Array<{ label: string; value: number; to?: number; text?: string; note?: string }>
  split?: Array<{ label: string; value: number }>
  /** Everyone it started from: 160 "qualified leads in Vermont". The ones that signed are lit among them, and `rate` says it in words. */
  from?: { total: number; unit: string; rate?: string }
  facts?: string[]
  /** What people really wrote back, with nothing in it that says who they are. */
  replies?: string[]
  /** Said beside the name wherever we have a stake in the client: "our partner". */
  tie?: string
}

/** An ad that really ran. */
export interface Ran {
  src: string
  w: number
  h: number
  alt: string
  caption: string
}

/** What came back from the ads, one tile each: 24 "property owners signed", of the 152 "people who answered 18 posters". */
export interface Brought {
  total: number
  unit: string
  won: number
  wonUnit: string
  /** How these count beside a bigger number on the same page, when shown together. */
  also?: string
}

export interface Person {
  id: string
  name: string
  role: string
  was?: string
  photo?: string
  portrait?: string
  quote?: string
  /** What changed for them, as one number: "250%", "growth, three years in a row". */
  figure?: { big: string; label: string }
  /** What the quote is about, for someone with no figure to show it. */
  about?: string
  video?: { src: string; start: number; poster?: string }
  page?: string
  proof?: string
  /** What happened for them, in one line: why this is a call worth making. */
  result?: string
  canCall?: boolean
  /** What this person does for the buyer, drawn. */
  art?: IncludedKind
  /** Where most emails to these buyers stop ("The leasing office"), beside who ours reach. */
  stops?: string
}

export type IncludedKind =
  | 'list'
  | 'email'
  | 'linkedin'
  | 'calls'
  | 'ads'
  | 'screening'
  | 'crm'
  | 'report'
  | 'domains'
  | 'calendar'
  | 'partners'
  | 'owner'
  | 'page'
  | 'week'

export type SiteKind = 'apartments' | 'hotel' | 'casino' | 'warehouse' | 'plaza' | 'office' | 'clinic' | 'tower' | 'company' | 'dealer' | 'shop' | 'solar'

/** What this buyer sells, drawn onto every site they could sell it to. */
export type Gear = 'ev' | 'solar'

export interface Target {
  name: string
  sub?: string
  kind: SiteKind
  /** The kind of buyer, in a word or two: "Dealer group". */
  tag?: string
  facts: Array<{ label: string; value: string }>
  why?: string
}

export interface Lane {
  name: string
  /** Printed exactly as written: "457 certified + 2,494 shops". */
  size: string
  value: number
  note?: string
}

export interface Message {
  from: 'us' | 'them'
  who?: string
  text: string
}

export interface JourneyStep {
  id: 'find' | 'write' | 'reply' | 'check' | 'book' | 'learn'
  tab: string
  title: string
  body: string
  /** The buyer's own part, short enough for one line: "One OK on the messages we send". */
  you: string
}

export interface Journey {
  steps: JourneyStep[]
  target: {
    name: string
    sub?: string
    person?: string
    kind: SiteKind
    /** "The place" for a building, "The company" for a business that buys for itself. */
    place: string
    /** The fact that shows we looked: the real owner, or why this company. */
    found: { label: string; value: string }
    /** "Who can say yes", or "Who we write to" when that person still needs someone else's yes. */
    ask: string
  }
  email: { from: string; to: string; subject: string; body: string[] }
  /** A plan led by ads shows the ad and the application where another plan shows an email and a chat. */
  ad?: { lines: string[]; picture: string; headline: string; button: string; others: string[] }
  form?: Array<[string, string]>
  thread: Message[]
  rules: string[]
  /** Someone in this market who would waste the buyer's time. */
  miss: string
  event: { title: string; when: string; who: string; notes: string[] }
  crm: { name: string; fields: Array<[string, string]> }
  /** What the calls taught us: who signed, by kind of buyer, and what that changes about who we go after next. With it the
   *  walkthrough has a sixth step and ends at a signed deal. */
  report?: { name: string; when?: string; rows: Array<{ name: string; calls: number; signed: number }>; next: string }
}

/** What the plan costs after its first term. It prints beside the first price, never only in the small print. */
export interface Then {
  /** What we charge when they ask us to keep running it: "$6,500 a month". */
  price: string
  fee: number
  /** "Day 61" */
  from: string
  /** The call where they pick what comes next: "Day 45". With it, nothing renews on its own. */
  decide?: string
  /** What light upkeep costs, when that is one of the choices: "$750 a month". */
  upkeep?: string
  /** Only on a proposal sent before 2026-12-24, whose plan goes on by itself: the last day to stop, "Day 45". */
  stop?: string
  /** What has to happen before the monthly price starts: "any missed calls are settled". */
  once?: string
}

export interface OptionStory {
  tag: string
  name: string
  price: string
  /** Digits only, when the price is one plain number. */
  fee?: number
  calls?: number
  outcome: string
  lines: string[]
  terms: string[]
  /** The one we'd pick, and say so. */
  recommended: boolean
  /** The one the cover, the summary and the calculator open on, whether or not we recommend it. */
  lead: boolean
  /** Money back for every call we miss, only when the written guarantee says so. `cap` is the most that comes back. */
  perMiss?: number
  cap?: number
  /** The promise returns the share of the fee we missed, and names no price for one call. */
  share?: boolean
  /** A written promise stands behind this option's number of calls. */
  guaranteed: boolean
  /** What the buyer pays for ads on top of our price: "about $6,000 a month". */
  ads?: string
  /** The ad money in a few words, when none of the option's own lines says it: "Plus $2,000 to $3,000 a month in ads". */
  adsNote?: string
  then?: Then
  /** Why the seller would pick this one, in the seller's own words. */
  why?: string
  /** "Everything in Email only, plus:" */
  plus?: string
  /** What a smaller option leaves out, so the difference reads at a glance. */
  without: string[]
  /** Who we turn away while the plan runs, with the states drawn when it names whole ones. */
  exclusive?: { states: string[]; text: string }
}

export interface CalcOption {
  name: string
  fee: number
  floor: number
  modeled: number
  recommended: boolean
  guaranteed: boolean
  /** What the buyer spends on ads over the launch, on top of the fee. */
  ads?: number
  perMiss?: number
  cap?: number
  share?: boolean
  then?: Then
}

export interface OutboundNumbers {
  preset: 'outbound'
  options: CalcOption[]
  months: number
  acv: number
  acvMin: number
  acvMax: number
  acvStep: number
  close: number
  margin: number
  ltvYears: number
  upfrontGp: number
  dealWord: string
  callWord: string
}

export interface PaidNumbers {
  preset: 'paid'
  fee: number
  /** What each option costs a month, when they differ. The reader switches between them. */
  fees?: Array<{ name: string; fee: number }>
  adSpend: number
  adSpendMax: number
  costPerApp: number
  show: number
  close: number
  offer: number
  offerMax: number
  /** What stays of each sale. Left out, the screen speaks of revenue and says so. */
  margin?: number
  dealWord: string
  callWord: string
}

export interface TableStory {
  columns: string[]
  /** `yes` puts a tick beside every value in that column, `no` a cross: what counts, and what never does. */
  marks: Array<'yes' | 'no' | undefined>
  rows: Array<Array<{ primary: string; sub?: string }>>
  footnote?: string
}

/** One step of the whole path, drawn as the thing the buyer will see. */
export interface Step {
  kind: IncludedKind
  name: string
  line: string
  sample?: string
}

/** What a part does, as a picture the size of a key. */
export type PartArt = 'list' | 'map' | 'person' | 'mail' | 'ad' | 'phone' | 'chat' | 'check' | 'handoff' | 'calendar' | 'report' | 'star' | 'page' | 'notes'

/** One thing we build, on the day it starts working for them. */
export interface Part {
  name: string
  /** What it puts right, in the buyer's own words. */
  line: string
  /** "Day 5", "Week 2" */
  from: string
  day: number
  /** Theirs after the launch. The others run while we work together. */
  keep: boolean
  /** Its picture, on the cover and beside its name. */
  art: PartArt
  /** The option that brings it, when not every option does: "Ads plus outreach". */
  only?: string
}

/** The same launch, done with people of their own. Every pay figure comes from `library/costs.json` or carries its source. */
export interface OwnPeople {
  hires: Array<{ who: string; cost: number }>
  total: number
  /** What the pay counts and what it leaves out. */
  basis: string
  /** Our price for the option the page leads with, and the parts it buys. */
  ours: { fee: number; parts: Part[]; basis: string }
  /** What else is different: one question, answered for each. */
  rows: Array<{ ask: string; theirs: string; ours: string }>
}

/** How much of a rival, or of this plan, shows up in one place. `optional` is only ever ours: it runs if the buyer wants it. */
export type Reach = 'primary' | 'present' | 'optional' | 'unseen'

export interface ScreenBase {
  id: string
  title: string
  lede?: string
  note?: string
}

export type Screen = ScreenBase &
  (
    | { kind: 'glance' }
    | { kind: 'asks'; rows: Array<{ ask: string; answer: string; to?: string }> }
    | { kind: 'system'; steps: Step[]; built: string; sold: number; soldBy: string; loop?: string; client: string; targets: string[]; example?: string; site?: SiteKind; callWord: string }
    | { kind: 'included'; items: Array<{ kind: IncludedKind; title: string; line: string; meta?: string; sample?: string }>; client: string; targets: string[]; example?: string; site?: SiteKind; callWord: string }
    | { kind: 'stack'; days: number; groups: Array<{ name: string; parts: Part[] }> }
    | ({ kind: 'hire' } & OwnPeople)
    | { kind: 'market'; states: string[]; lanes: Lane[]; unit?: string; pins?: Array<{ lat: number; lng: number; label: string }> }
    | { kind: 'targets'; items: Target[]; more?: { text: string; id: string }; gear?: Gear }
    | { kind: 'proof'; lead: ProofStory; others: ProofStory[] }
    | { kind: 'work'; pieces: Ran[]; brought?: Brought }
    | { kind: 'voices'; people: Person[]; call: Person[]; more?: string; intro: string }
    | { kind: 'gap'; columns: string[]; rows: Array<{ name: string; cells: Reach[]; note?: string }>; plan?: { name: string; cells: Reach[]; note?: string } }
    | { kind: 'journey'; journey: Journey; gear?: Gear }
    | {
        kind: 'bench'
        /** The people who reach out on LinkedIn, and the upper end when the plan is a range. */
        people: number
        upTo?: number
        /** Invitations one person sends in a week. */
        each: number
        roles: string[]
        /** What ties each headline to the client: "at Northstar Ops". */
        tie: string
        callWord: string
        /** Calls a month: what we plan for, and what goes in the contract. */
        plan?: string
        floor?: string
        /** Which option brings them, and from when. */
        when?: string
      }
    | { kind: 'funnel'; calls?: number; unit: string; guaranteed: boolean; client: string; steps: Array<{ title: string; detail: string; value?: string; fix?: string; highlight?: boolean }> }
    | { kind: 'numbers'; numbers: OutboundNumbers | PaidNumbers }
    /** `parts` is what we build. A card shows the ones its option brings, and with none it shows its calls. */
    | { kind: 'price'; options: OptionStory[]; parts: Part[] }
    | {
        kind: 'guarantee'
        /** The options with a written refund. Empty when the promise is made in words only. */
        options: Array<{ name: string; calls: number; perMiss: number; cap?: number; share?: boolean; fee: number; recommended: boolean }>
        callWord: string
        /** The promise in the words of the agreement, printed large when there is nothing to draw. */
        written?: string
        terms?: string
        /** "Or we keep working free until we hit it" is part of the promise, and how long that can go on: "60 more days". */
        alternative: boolean
        freeFor?: string
        /** What a call has to be before it counts, as agreed. */
        counts: string[]
        /** Every new agreement lets them strike a call that doesn't fit. A plan already sent keeps the terms it went out with. */
        strikes: boolean
        /** Who the refund covers, when it isn't every option: "Full build". */
        only?: string
      }
    | { kind: 'people'; team: Person[]; references: Person[]; rhythm: Array<{ when: string; what: string }>; client: string; targets: string[]; days: number; intro: string; callWord: string }
    | {
        kind: 'start'
        /** `atLeast` when the option's own promise says "40+", so its card never promises more than the page does. */
        options: Array<{ name: string; price: string; ads?: string; then?: Then; recommended: boolean; calls?: number; atLeast?: boolean }>
        /** The parts of the build, so each option shows which of them it comes with. */
        parts: Part[]
        phases: Array<{ when: string; title: string; items: string[] }>
        /** What the buyer can settle by tapping. Each answer lands in the email. */
        /** `picked` is what the email says before anything is tapped. */
        choices: Array<{ label: string; options: string[]; many: boolean; picked: string[] }>
        questions: string[]
        email: string
        booking: string
        sign?: string
        client: string
        greeting: string
        signature: string
        callWord: string
        /** First names of clients who take calls, so asking to talk to one is a single tap. */
        callers: string[]
      }
    /** `ask` is the way to send one more question. The answers at the back leave it out, because it stands with the first ones. */
    | { kind: 'faq'; items: Array<{ q: string; a: string }>; ask?: { email: string; booking: string; client: string } }
    | { kind: 'table'; table: TableStory }
  )

export interface Chapter {
  id: string
  nav: string
  screens: Screen[]
}

/** The whole system as one object: a slab for each step, a key for each part on it, and what it wins them standing on top. */
export interface Layered {
  steps: Array<{ name: string; parts: Array<Pick<Part, 'name' | 'keep' | 'art'>> }>
  place: SiteKind
  gear?: Gear
  /** "Your next signed site" */
  wins: string
}

export interface Cover {
  highlight: string
  rest: string
  highlightFirst: boolean
  lede: string
  fit?: string
  kpis: Array<{ value: string; label: string; context?: string; good: boolean }>
  walkthrough?: { url: string; minutes: number }
  /** Drawn first. The calendar is for a plan with no list of parts, and the artwork for one with neither. */
  layers?: Layered
  calendar?: {
    calls: number
    days: number
    unit: string
    /** Kinds of buyer, repeated across the tiles from the week each one starts. */
    labels: Array<{ name: string; from: number; most?: number }>
    /** Named accounts, each printed once. */
    names: string[]
    events: Array<{ name: string; sub: string }>
  }
  artwork: string
}

export interface Story {
  slug: string
  client: string
  clientLogo?: Logo
  preparedFor: string
  forName: string
  cover: Cover
  chapters: Chapter[]
  appendix: Screen[]
  hasPrice: boolean
}
