import { schedule, tileNames, weeksFor } from './calendar'

/**
 * The cover's calendar as one flat SVG, for places that cannot turn a box in space: the PDF, the link preview and
 * printed collateral. Same tilt, same schedule and same light as `exhibits/Calendar.tsx`.
 */

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri']
const TIMES = ['9:30', '10:00', '10:30', '11:00', '1:30', '2:00', '2:30', '3:30']

/* The board, in its own units. */
const W = 790
const PAD = { l: 8, r: 20, t: 20, b: 22 }
const TOP = 58
const HEAD = 26
const WK = 34
const GAP = 7
const EYE = 1900

const rad = (d: number) => (d * Math.PI) / 180

function camera(tilt: [number, number, number], origin: [number, number], eye: [number, number]) {
  const [a, b, c] = tilt.map(rad)
  /* CSS order: rotateX(a) rotateY(b) rotateZ(c) turns the point by c first, then b, then a. */
  return (x: number, y: number, z = 0): [number, number] => {
    const px = x - origin[0]
    const py = y - origin[1]
    const x1 = px * Math.cos(c) - py * Math.sin(c)
    const y1 = px * Math.sin(c) + py * Math.cos(c)
    const x2 = x1 * Math.cos(b) + z * Math.sin(b)
    const z2 = -x1 * Math.sin(b) + z * Math.cos(b)
    const y3 = y1 * Math.cos(a) - z2 * Math.sin(a)
    const z3 = y1 * Math.sin(a) + z2 * Math.cos(a)
    const k = EYE / (EYE - z3)
    return [(x2 + origin[0] - eye[0]) * k + eye[0], (y3 + origin[1] - eye[1]) * k + eye[1]]
  }
}

const n = (v: number) => v.toFixed(2)
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export interface BoardOptions {
  calls: number
  days: number
  /** Printed on the tiles. Leave out for a picture that is read at the size of a stamp. */
  labels?: Array<{ name: string; from: number; most?: number }>
  names?: string[]
  /** How many weeks carry words. Leave out for all of them; set it when the page fades the lower ones away. */
  named?: number
  /** How much of the picture's width the page shows, from the left, when its edge cuts the rest off. A word that would
   *  run past it is left out, so no job title is ever cut in half. */
  shows?: number
  /** Text on the board's top edge. */
  title?: string
  unit?: string
  seed?: number
  font?: string
  /** Soft light behind the tiles. A blur filter turns into a bitmap in a PDF, so print leaves it out. */
  bloom?: boolean
  tilt?: [number, number, number]
}

export function boardSvg(o: BoardOptions) {
  const weeks = weeksFor(o.days)
  const labels = o.labels ?? []
  const named = o.named ?? weeks
  const slots = schedule(o.calls, o.days, labels, o.seed ?? 7)
  const cell = Math.min(58, 470 / weeks - 7)
  const head = o.title || o.unit ? TOP : 12
  const H = PAD.t + head + HEAD + weeks * cell + (weeks - 1) * GAP + PAD.b
  const at = camera(o.tilt ?? [34, -24, 11], [W * 0.3, H * 0.4], [W * 0.2, H * 0.3])
  const colW = (W - PAD.l - PAD.r - WK - 5 * GAP) / 5
  const colX = (d: number) => PAD.l + WK + GAP + d * (colW + GAP)
  const rowY = (w: number) => PAD.t + head + HEAD + w * (cell + GAP)

  let minX = Infinity
  let minY = Infinity
  let maxX = -Infinity
  let maxY = -Infinity
  const p = (x: number, y: number, z = 0) => {
    const [a, b] = at(x, y, z)
    minX = Math.min(minX, a)
    maxX = Math.max(maxX, a)
    minY = Math.min(minY, b)
    maxY = Math.max(maxY, b)
    return `${n(a)} ${n(b)}`
  }
  const K = 0.5523
  const box = (x: number, y: number, w: number, h: number, r: number, z = 0) => {
    const q = r * (1 - K)
    return [
      `M${p(x + r, y, z)}L${p(x + w - r, y, z)}`,
      `C${p(x + w - q, y, z)} ${p(x + w, y + q, z)} ${p(x + w, y + r, z)}`,
      `L${p(x + w, y + h - r, z)}C${p(x + w, y + h - q, z)} ${p(x + w - q, y + h, z)} ${p(x + w - r, y + h, z)}`,
      `L${p(x + r, y + h, z)}C${p(x + q, y + h, z)} ${p(x, y + h - q, z)} ${p(x, y + h - r, z)}`,
      `L${p(x, y + r, z)}C${p(x, y + q, z)} ${p(x + q, y, z)} ${p(x + r, y, z)}Z`,
    ].join('')
  }
  /* A line of type lies flat on the board: near one point the turn is close to a plain shear. */
  const type = (x: number, y: number, size: number, text: string, fill: string, weight = 600) => {
    const [ax, ay] = at(x, y)
    const [bx, by] = at(x + 1, y)
    const [cx, cy] = at(x, y + 1)
    const m = [bx - ax, by - ay, cx - ax, cy - ay, ax, ay].map((v) => v.toFixed(4)).join(' ')
    return `<text transform="matrix(${m})" font-size="${size}" font-weight="${weight}" fill="${fill}">${esc(text)}</text>`
  }

  const plate = box(0, 0, W, H, 28)
  const back = box(0, 0, W, H, 28, -30)
  /* Everything else lies inside these two, so the picture's width is settled here. */
  const m = o.bloom ? 60 : 4
  const edge = minX - m + (o.shows ?? 1) * (maxX - minX + m * 2)
  const fitsIn = (x: number, y: number, size: number, words: string) => at(x + words.length * size * 0.6, y)[0] <= edge
  const cells: string[] = []
  const lit: string[] = []
  const words: string[] = []
  for (let w = 0; w < weeks; w++) {
    if (labels.length && w < named) words.push(type(PAD.l + 13, rowY(w) + cell / 2 + 5, 13, String(w + 1), '#6d7891', 400))
    for (let d = 0; d < 5; d++) cells.push(box(colX(d), rowY(w), colW, cell, 10))
  }
  if (labels.length) DAYS.forEach((d, i) => fitsIn(colX(i) + 8, PAD.t + head + 13, 13, d) && words.push(type(colX(i) + 8, PAD.t + head + 13, 13, d, '#929cb1', 400)))
  if (o.title) words.push(type(PAD.l + 42, PAD.t + 30, 24, o.title, '#fbbf24'))
  const names = o.names ?? []
  const kinds = tileNames(labels)
  const every = Math.max(1, Math.floor(slots.length / Math.max(1, names.length)))
  slots.forEach((s) => {
    const held = slots.filter((x) => x.week === s.week && x.day === s.day).length
    const both = held > 1
    const inner = cell - 8
    const h = (inner - 4 * (held - 1)) / held
    const x = colX(s.day) + 4
    const y = rowY(s.week) + 4 + s.row * (h + 4)
    lit.push(box(x, y, colW - 8, h, 7))
    if (!labels.length || s.week >= named) return
    const say = (s.order % every === 0 && names[s.order / every]) || kinds[s.label] || TIMES[(s.order * 3 + 2) % TIMES.length]
    const fits = (size: number) => Math.floor((colW - 22) / (size * 0.56))
    const size = both || say.length > fits(15) ? 13 : 15
    const room = fits(size)
    const said = say.length > room ? `${say.slice(0, room - 1).trim()}…` : say
    if (fitsIn(x + 9, y + h / 2, size, said)) words.push(type(x + 9, y + h / 2 + size * 0.35, size, said, '#211200'))
  })

  const box4 = [minX - m, minY - m, maxX - minX + m * 2, maxY - minY + m * 2].map(n)
  const glow = `<path d="${lit.join('')}" fill="#f5a524" opacity="0.55" filter="url(#bb)"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box4.join(' ')}" width="${box4[2]}" height="${box4[3]}"${o.font ? ` font-family="${o.font}"` : ''}>
<defs>
<linearGradient id="bp" x1="0" y1="0" x2="0.55" y2="1"><stop stop-color="#1f2740"/><stop offset=".5" stop-color="#10141f"/><stop offset="1" stop-color="#0a0d16"/></linearGradient>
<linearGradient id="bt" gradientUnits="userSpaceOnUse" x1="${n(minX)}" y1="${n(minY)}" x2="${n(minX + (maxX - minX) * 0.3)}" y2="${n(maxY)}"><stop stop-color="#ffd784"/><stop offset=".55" stop-color="#f8ae33"/><stop offset="1" stop-color="#ea920d"/></linearGradient>
${o.bloom ? '<filter id="bb" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="15"/></filter>' : ''}
</defs>
<path d="${back}" fill="#04060b" stroke="#f5a524" stroke-opacity=".28"/>
<path d="${plate}" fill="url(#bp)" stroke="#fff" stroke-opacity=".17"/>
<path d="${cells.join('')}" fill="#fff" fill-opacity=".04" stroke="#fff" stroke-opacity=".06"/>
${o.bloom ? glow : ''}
<path d="${lit.join('')}" fill="url(#bt)"/>
${words.join('\n')}
</svg>`
}
