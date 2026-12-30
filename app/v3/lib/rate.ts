/** How many of the people at one step reach the next, as lights: 3,600 of 180,000 is one light in fifty. */
export interface Rate {
  total: number
  lit: number
  words: string
}

/** "180,000" and "1.2M" as numbers. A step written in words, in money or as a share has no count of people. */
export function countOf(s?: string) {
  if (!s || /[$%]/.test(s)) return 0
  const m = s.replace(/,/g, '').match(/^[^\d]{0,2}(\d+(?:\.\d+)?)\s*([km])?\b/i)
  return m ? Number(m[1]) * ({ k: 1e3, m: 1e6 }[m[2]?.toLowerCase() as 'k' | 'm'] ?? 1) : 0
}

export function rate(from: number, to: number): Rate | undefined {
  if (!(from > 0 && to > 0) || to > from) return undefined
  if (to === from) return { total: Math.min(from, 10), lit: Math.min(from, 10), words: 'All of them' }
  if (from <= 120) return { total: from, lit: to, words: `${to} of those ${from}` }
  const share = to / from
  if (share >= 0.95) {
    const total = Math.min(MOST, Math.round(1 / (1 - share)))
    return { total, lit: total - 1, words: 'Nearly all of them' }
  }
  /* "4 in 10" or "1 in 3", whichever is closer to what the counts say, and "About" when it is only close. */
  const words = (lit: number, of: number) => `${Math.abs(lit / of / share - 1) > 0.04 ? 'About ' : ''}${lit} in ${of.toLocaleString('en-US')}`
  const tenths = Math.min(9, Math.max(1, Math.round(share * 10)))
  const total = Math.max(2, Math.round(1 / share))
  if (Math.abs(share - tenths / 10) < Math.abs(share - 1 / total)) return { total: 10, lit: tenths, words: words(tenths, 10) }
  return { total, lit: 1, words: words(1, total) }
}

/** The first step has no step before it, so it is drawn as a full field: everyone. */
export const EVERYONE = 216
/** More lights than this in one field are dust. */
export const MOST = 600
/** Columns for `n` lights in a field about `shape` times as wide as tall, with a full last row when one is close. */
export function columnsFor(n: number, shape: number) {
  const ideal = Math.sqrt(n * shape)
  let best = Math.max(1, Math.round(ideal))
  let off = Infinity
  for (let c = 1; c <= n; c++) {
    const d = Math.abs(Math.log(c / ideal))
    if (n % c === 0 && d < 0.34 && d < off) [best, off] = [c, d]
  }
  return best
}
