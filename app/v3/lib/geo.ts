import dots from './usdots.json'

const D = dots as unknown as {
  step: number
  row: number
  w: number
  h: number
  names: Record<string, string>
  at: Record<string, [number, number]>
  runs: Record<string, Array<[number, number, number]>>
}

export const MAP = { w: D.w, h: D.h, step: D.step }
export const stateName = (code: string) => D.names[code] ?? code
/** California's middle is a thin strip beside Nevada, so its name sits in the south where the state is wide. */
const NAMED_AT: Record<string, [number, number]> = { CA: [100, 338] }
export const stateAt = (code: string) => NAMED_AT[code] ?? D.at[code]
export const stateCodes = Object.keys(D.runs)

export function stateDots(code: string) {
  const out: Array<[number, number]> = []
  for (const [row, start, count] of D.runs[code] ?? [])
    for (let c = start; c < start + count; c++) out.push([c * D.step + (row % 2 ? D.step / 2 : 0), row * D.row])
  return out
}

/** Round dots in one path: a zero-length line with round caps draws a dot. */
const dotted = (at: Array<[number, number]>) => at.map(([x, y]) => `M${x.toFixed(1)} ${y.toFixed(1)}h0`).join('')
export const statePath = (code: string) => dotted(stateDots(code))

/** Lit neighbours would read as one shape, so the second one keeps its side of their border dim. */
export function litStates(codes: string[]) {
  const taken: Array<[number, number]> = []
  return codes.map((code) => {
    const all = stateDots(code)
    const touches = ([x, y]: [number, number]) => taken.some(([a, b]) => Math.abs(a - x) < D.step * 1.2 && Math.abs(b - y) < D.row * 1.2)
    const edge = all.filter(touches)
    const lit = all.filter((d) => !edge.includes(d))
    taken.push(...all)
    return { code, all: dotted(all), lit: dotted(lit), edge: dotted(edge) }
  })
}

const rad = (d: number) => (d * Math.PI) / 180
const P1 = rad(29.5)
const P2 = rad(45.5)
const N = (Math.sin(P1) + Math.sin(P2)) / 2
const C = 1 + Math.sin(P1) * (2 * N - Math.sin(P1))
const R0 = Math.sqrt(C) / N
const raw = (lam: number, phi: number) => {
  const r = Math.sqrt(C - 2 * N * Math.sin(phi)) / N
  return { x: r * Math.sin(N * lam), y: R0 - r * Math.cos(N * lam) }
}
const MID = raw(rad(-0.6), rad(38.7))

/** Lower 48 only: the same projection the dots were made with. */
export function project(lat: number, lng: number): [number, number] {
  const p = raw(rad(lng + 96), rad(lat))
  return [487.5 + 1300 * (p.x - MID.x), 305 - 1300 * (p.y - MID.y)]
}
