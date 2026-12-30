/** Dates on the last screen. They come from the reader's clock, so a page opened next month never offers last week. */

const DAY = 86_400_000
const print = (month: 'short' | 'long') => (d: Date) => d.toLocaleDateString('en-US', { month, day: 'numeric', timeZone: 'UTC' })
export const shortDate = print('short')
export const longDate = print('long')

/** The next four Mondays, leaving out the week between Christmas and New Year's. */
export function mondays(now: Date, count = 4) {
  const d = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()))
  d.setUTCDate(d.getUTCDate() + ((8 - d.getUTCDay()) % 7 || 7))
  const out: Date[] = []
  while (out.length < count) {
    const quiet = d.getUTCMonth() === 11 && d.getUTCDate() >= 24
    if (!quiet) out.push(new Date(d))
    d.setTime(d.getTime() + 7 * DAY)
  }
  return out
}

/** "Days 1 to 2" gives day 1, "Weeks 2 to 8" gives day 8, "Day 45 / 60" gives day 45. Named dates give nothing. */
export function dayOf(when: string): number | null {
  if (/·/.test(when)) return null
  const week = when.match(/^weeks?\s+(\d+)/i)
  if (week) return (Number(week[1]) - 1) * 7 + 1
  const day = when.match(/^days?\s+(\d+)/i)
  return day ? Number(day[1]) : null
}

/** What a milestone means on a calendar: a week is done by its Friday, and a run of weeks starts on its Monday. */
export function dateFor(when: string, start: Date) {
  const day = dayOf(when)
  if (day === null) return null
  const on = (n: number) => shortDate(new Date(start.getTime() + (n - 1) * DAY))
  if (/^weeks\s/i.test(when)) return `From ${on(day)}`
  if (/^week\s/i.test(when)) return `By ${on(day + 4)}`
  return on(day)
}
