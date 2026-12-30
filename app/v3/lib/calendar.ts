/** The cover's calendar: the guaranteed calls spread over the days they are promised in, slow at first and then steady. */

export interface Slot {
  week: number
  day: number
  /** 0 or 1 at any normal pace: a day holds two calls before any day holds three. */
  row: number
  order: number
  /** The kind of buyer it carries, or -1 for a call with nobody's name on it. */
  label: number
}

/** A kind of buyer: the week we first write to them, and the most calls that may carry their name. */
export interface Kind {
  from: number
  most?: number
}

/** What a tile has room for: labels that all end in the same word lose it, so "HVAC owner" and "Roofing owner" read "HVAC" and "Roofing". */
export function tileNames(labels: Array<{ name: string }>) {
  const words = labels.map((l) => l.name.split(' '))
  const last = words[0]?.[words[0].length - 1]
  const shared = words.length > 1 && words.every((w) => w.length > 1 && w[w.length - 1] === last)
  return words.map((w) => (shared ? w.slice(0, -1) : w).join(' '))
}

/** Same scatter on the server and in the browser. */
export function scatter(n: number) {
  let h = Math.imul(n + 1, 0x9e3779b1)
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b)
  return ((h ^ (h >>> 13)) >>> 0) / 2 ** 32
}

export function weeksFor(days: number) {
  return Math.min(18, Math.max(4, Math.ceil(days / 7)))
}

/** The working days of a week that fall inside the launch: Day 60 is a Thursday, so that Friday stays empty. */
const openDays = (days: number, week: number) => [0, 1, 2, 3, 4].filter((d) => week * 7 + d < days)

/** 60 days hold 44 working days. */
export const workingDays = (days: number) => Array.from({ length: weeksFor(days) }, (_, w) => openDays(days, w).length).reduce((a, b) => a + b, 0)

function perWeek(calls: number, open: number[], begins: number) {
  const weights = open.map((n, i) => (i < begins ? 0 : n * (1 - Math.exp(-(i - begins + 0.55) / 1.9))))
  const sum = weights.reduce((a, b) => a + b, 0)
  const raw = weights.map((w) => (w / sum) * calls)
  const out = raw.map((r, i) => Math.min(Math.floor(r), open[i] * 2))
  let left = calls - out.reduce((a, b) => a + b, 0)
  const next = raw
    .map((r, i) => ({ i, f: r - Math.floor(r) }))
    .filter(({ i }) => weights[i] > 0)
    .sort((a, b) => b.f - a.f || b.i - a.i)
  /* What one week cannot hold goes to the weeks with room. Past two calls a day everywhere, they stack. */
  while (left > 0) {
    const room = next.filter(({ i }) => out[i] < open[i] * 2)
    for (const { i } of room.length ? room : next) {
      if (left > 0) {
        out[i] += 1
        left -= 1
      }
    }
  }
  return out
}

/** Nobody books before they have heard from us, and no call lands after the last day of the launch. */
export function schedule(calls: number, days: number, kinds: Kind[] = [], seed = 0): Slot[] {
  const open = Array.from({ length: weeksFor(days) }, (_, w) => openDays(days, w))
  const live = open.filter((d) => d.length).length
  const begins = kinds.length ? Math.min(live - 1, Math.max(0, Math.min(...kinds.map((k) => k.from)) - 1)) : 0
  const slots: Slot[] = []
  perWeek(
    calls,
    open.map((d) => d.length),
    begins,
  ).forEach((count, week) => {
    const used = [0, 0, 0, 0, 0]
    /* The first calls land late in their week: outreach has only just started. */
    const rank = (d: number) => (week === begins ? [3, 4, 2, 1, 0].indexOf(d) : scatter(seed + week * 11 + d))
    const order = [...open[week]].sort((a, b) => rank(a) - rank(b))
    Array.from({ length: count }, (_, i) => order[i % order.length])
      .sort((a, b) => a - b)
      .forEach((day) => {
        slots.push({ week, day, row: used[day], order: slots.length, label: 0 })
        used[day] += 1
      })
  })
  if (!kinds.length) return slots
  /* Kinds are dealt evenly and never twice running while there is another. One that joins later starts level with the rest. */
  const share = kinds.map(() => 0)
  const count = kinds.map(() => 0)
  const joined = new Set<number>()
  let last = -1
  slots.forEach((s, i) => {
    const started = kinds.flatMap((k, j) => (k.from <= s.week + 1 ? [j] : []))
    const ready = started.filter((j) => count[j] < (kinds[j].most ?? Infinity))
    const level = Math.min(Infinity, ...ready.filter((j) => joined.has(j)).map((j) => share[j]))
    ready.forEach((j) => {
      if (joined.has(j)) return
      joined.add(j)
      share[j] = Number.isFinite(level) ? level : 0
    })
    /* When every kind we write to has all the calls it may carry, the rest keep their place and carry no name. */
    const pool = ready.length > 1 ? ready.filter((j) => j !== last) : ready
    if (!pool.length) {
      s.label = last = -1
      return
    }
    const least = Math.min(...pool.map((j) => share[j]))
    const tied = pool.filter((j) => share[j] === least)
    s.label = last = tied[Math.floor(scatter(seed + i * 7 + 3) * tied.length)]
    share[last] += 1
    count[last] += 1
  })
  return slots
}
