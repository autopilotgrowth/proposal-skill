/** Advance widths of Space Grotesk 600, in ems, for the characters a headline uses. */
const ADVANCE: Array<[number, string]> = [
  [0.26, 'ijlI '],
  [0.29, '.,:;!\'\u2018\u2019'],
  [0.39, 'r()/'],
  [0.45, 'f1-t'],
  [0.49, '"\u201c\u201d'],
  [0.53, 'szFLv'],
  [0.58, 'kEaeZ?cxT&7'],
  [0.61, 'P25hnouyJS38$KVY69'],
  [0.64, 'ARbdgpqCX40'],
  [0.67, 'BGHDNOQU'],
  [0.78, 'w%'],
  [0.86, 'mMW'],
]
const WIDTH = new Map(ADVANCE.flatMap(([w, chars]) => [...chars].map((c) => [c, w] as const)))

const ems = (text: string, tracking: number) => [...text].reduce((sum, c) => sum + (WIDTH.get(c) ?? 0.6) - tracking, 0)

/** How wide a line of headline sets, in ems, with the tracking every headline uses. */
export const headline = (text: string) => ems(text, 0.03)

/** How many lines the text takes in a column this many ems wide. */
export function linesIn(text: string, room: number) {
  let lines = 1
  let line = ''
  for (const word of text.split(' ')) {
    const longer = line ? `${line} ${word}` : word
    if (line && headline(longer) > room) lines += 1
    line = line && headline(longer) > room ? word : longer
  }
  return lines
}

/** How many tiles stand in a row, for a block about this many times wider than tall. A full last row wins. */
export function across(total: number, shape: number) {
  const want = Math.sqrt(total * shape)
  const near = Array.from({ length: 41 }, (_, i) => i + 10).filter((c) => c > want * 0.72 && c < want * 1.38)
  const spare = (c: number) => (c - (total % c)) % c
  return (near.length ? near : [10]).sort((a, b) => spare(a) - spare(b) || Math.abs(a - want) - Math.abs(b - want))[0]
}

/** The same for a result's one big number, which is set tighter. */
export const numeral = (text: string) => ems(text, 0.065)
