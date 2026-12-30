import type { Gear, SiteKind } from '../types'
import { scatter } from '../lib/calendar'
import { vars } from './base'

/** A small drawing of the kind of place a target is. Same light as the rest of the page: dark steel, warm windows.
 *  Its colours come from `<Paints />`, which each page prints once. */

export type P = [number, number, number]
/** Two-to-one isometric: x runs down-right, y runs down-left, z runs up. */
export const at = ([x, y, z]: P) => `${(x - y).toFixed(3)},${((x + y) / 2 - z).toFixed(3)}`
const poly = (...pts: P[]) => pts.map(at).join(' ')

const faces = (x: number, y: number, z: number, w: number, d: number, h: number) => ({
  top: poly([x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]),
  left: poly([x, y + d, z], [x + w, y + d, z], [x + w, y + d, z + h], [x, y + d, z + h]),
  right: poly([x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]),
})

interface Shape {
  w: number
  d: number
  h: number
  floors: number
  cols: number
  side: number
  /** Share of windows with someone home. */
  lit: number
  /** Ground in front of the building: parking, or a loading yard. */
  yard: number
  /** The highest thing in the drawing, when that is a sign or a tower. */
  tall?: number
}

const SHAPES: Record<SiteKind, Shape> = {
  apartments: { w: 5.2, d: 2.6, h: 4.1, floors: 5, cols: 8, side: 4, lit: 0.5, yard: 2.5 },
  hotel: { w: 4.2, d: 2.5, h: 5.2, floors: 7, cols: 7, side: 4, lit: 0.42, yard: 2.3, tall: 6.15 },
  casino: { w: 6.2, d: 3.3, h: 1.3, floors: 1, cols: 0, side: 0, lit: 0.62, yard: 2.6, tall: 6.5 },
  dealer: { w: 5.9, d: 2.1, h: 1.5, floors: 1, cols: 0, side: 0, lit: 1, yard: 4.1, tall: 2.9 },
  shop: { w: 4.4, d: 2.8, h: 1.7, floors: 1, cols: 0, side: 0, lit: 1, yard: 2.4, tall: 2.3 },
  solar: { w: 5, d: 2.9, h: 1.9, floors: 2, cols: 7, side: 4, lit: 0.6, yard: 2.6, tall: 2.5 },
  tower: { w: 3.1, d: 2.9, h: 6, floors: 10, cols: 6, side: 6, lit: 0.4, yard: 1.7, tall: 6.95 },
  office: { w: 5, d: 3, h: 3, floors: 4, cols: 9, side: 5, lit: 0.46, yard: 2.2 },
  company: { w: 4.4, d: 2.9, h: 3.4, floors: 5, cols: 8, side: 5, lit: 0.46, yard: 1.9 },
  clinic: { w: 4.6, d: 3, h: 2.3, floors: 3, cols: 7, side: 4, lit: 0.6, yard: 2.3 },
  warehouse: { w: 6, d: 3.6, h: 1.5, floors: 1, cols: 0, side: 0, lit: 0, yard: 2.4 },
  plaza: { w: 6.2, d: 2.1, h: 1.35, floors: 1, cols: 0, side: 3, lit: 0.8, yard: 3 },
}

function Box({ x, y, z, w, d, h, tone = 'wall', edge = true }: { x: number; y: number; z: number; w: number; d: number; h: number; tone?: 'wall' | 'dark' | 'lit' | 'soft'; edge?: boolean }) {
  const f = faces(x, y, z, w, d, h)
  const c = {
    wall: ['#3a425c', 'url(#pvb-l)', 'url(#pvb-r)', '#5d6788'],
    soft: ['#444d6a', '#2a3044', '#1c2130', '#6a759a'],
    dark: ['#262c3d', '#1a1f2d', '#11151f', '#434c66'],
    lit: ['#ffd98a', '#f5a524', '#b06a10', '#ffe6b0'],
  }[tone]
  return (
    <g strokeLinejoin="round">
      <polygon points={f.left} fill={c[1]} />
      <polygon points={f.right} fill={c[2]} />
      <polygon points={f.top} fill={c[0]} stroke={edge ? c[3] : 'none'} strokeWidth={0.035} />
    </g>
  )
}

function Car({ x, y, i }: { x: number; y: number; i: number }) {
  const tones: Array<'soft' | 'dark'> = ['soft', 'dark']
  return (
    <g>
      <polygon points={poly([x - 0.05, y - 0.05, 0], [x + 0.6, y - 0.05, 0], [x + 0.6, y + 1.14, 0], [x - 0.05, y + 1.14, 0])} fill="#000" opacity={0.45} />
      <Box x={x} y={y} z={0.09} w={0.54} d={1.08} h={0.2} tone={tones[i % 2]} />
      <Box x={x + 0.06} y={y + 0.3} z={0.29} w={0.42} d={0.5} h={0.17} tone="dark" />
    </g>
  )
}

function Van({ x, y, tone }: { x: number; y: number; tone: 'soft' | 'dark' }) {
  return (
    <g>
      <polygon points={poly([x - 0.06, y - 0.05, 0], [x + 0.74, y - 0.05, 0], [x + 0.74, y + 1.56, 0], [x - 0.06, y + 1.56, 0])} fill="#000" opacity={0.45} />
      <Box x={x} y={y} z={0.1} w={0.66} d={1.5} h={0.28} tone={tone} />
      <Box x={x + 0.02} y={y} z={0.38} w={0.62} d={1.12} h={0.4} tone={tone} />
      <polygon points={poly([x + 0.08, y + 1.13, 0.42], [x + 0.58, y + 1.13, 0.42], [x + 0.58, y + 1.13, 0.68], [x + 0.08, y + 1.13, 0.68])} fill="#0a0d16" />
    </g>
  )
}

/** Stands at the head of a parking space, screen toward the driver. */
function Charger({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <Box x={x} y={y} z={0} w={0.24} d={0.16} h={0.86} tone="soft" />
      <polygon points={poly([x + 0.04, y + 0.16, 0.48], [x + 0.2, y + 0.16, 0.48], [x + 0.2, y + 0.16, 0.78], [x + 0.04, y + 0.16, 0.78])} fill="url(#pvb-w)" />
    </g>
  )
}

/** What we sell goes up piece by piece once the place has signed. */
const goesUp = (signed: boolean | undefined, i: number) => (signed ? { className: 'pvb-gear', style: vars({ '--i': i }) } : {})

/** Rows of panels, tipped toward the street. */
function Panels({ x, y, z, w, d, cols, rows, signed }: { x: number; y: number; z: number; w: number; d: number; cols: number; rows: number; signed?: boolean }) {
  const pw = w / cols
  const pd = d / rows
  return (
    <g stroke="#93a8e6" strokeWidth={0.028} strokeLinejoin="round">
      {Array.from({ length: rows }, (_, r) => (
        <g key={r} {...goesUp(signed, r * 2)}>
          {Array.from({ length: cols }, (_, c) => {
            const x0 = x + c * pw + pw * 0.03
            const x1 = x + (c + 1) * pw - pw * 0.03
            const y0 = y + r * pd + pd * 0.12
            const y1 = y + (r + 1) * pd - pd * 0.12
            return <polygon key={c} points={poly([x0, y0, z + 0.26], [x1, y0, z + 0.26], [x1, y1, z + 0.05], [x0, y1, z + 0.05])} fill={(r + c) % 2 ? '#2a3a72' : '#31437f'} />
          })}
        </g>
      ))}
    </g>
  )
}

interface Pane {
  pts: string
  on: number
}

/** The part of the drawing a kind of place takes up. */
const PAD = 0.55
function view(kind: SiteKind) {
  const s = SHAPES[kind]
  const minX = -(s.d + s.yard + PAD) - 0.3
  const maxX = s.w + PAD + 0.3
  const top = s.tall ?? s.h + 0.6
  const bottom = (s.w + PAD + s.d + s.yard) / 2 + 0.35
  return { minX, maxX, bottom, x: minX - 0.4, y: -top - 0.2, w: maxX - minX + 0.8, h: bottom + top + 0.4 }
}

/** The corners of one window on the wall to the right. */
function sidePane([x0, y0, z0]: P, [w, d, h]: P, floors: number, side: number, f: number, c: number): P[] {
  const fh = (h - 0.45) / Math.max(1, floors)
  const z = z0 + 0.32 + f * fh
  const gap = (d - 0.3) / side
  const y = y0 + 0.15 + c * gap + gap * 0.16
  return [
    [x0 + w, y, z],
    [x0 + w, y + gap * 0.68, z],
    [x0 + w, y + gap * 0.68, z + fh * 0.58],
    [x0 + w, y, z + fh * 0.58],
  ]
}

/** The one window a story follows: where the person we write to works. A place without upper floors uses its glass front. */
function theirWindow(kind: SiteKind): P[] {
  const { w, d, h, floors, side } = SHAPES[kind]
  if (kind === 'casino') return sidePane([1.1, 0.35, h], [4, 1.3, 4.4], 8, 2, 5, 0)
  if (side) return sidePane([0, 0, 0], [w, d, h], floors, side, Math.floor(floors * 0.6), Math.min(1, side - 1))
  const [x0, x1, z0, z1] = kind === 'dealer' ? [4.2, 4.92, 0.06, 1.08] : kind === 'shop' ? [3.28, 3.72, 0, 0.82] : [4.58, 5.5, 0.1, 0.98]
  return [
    [x0, d, z0],
    [x1, d, z0],
    [x1, d, z1],
    [x0, d, z1],
  ]
}
const middle = (pts: P[]) => {
  const n = pts.length
  const [x, y, z] = [0, 1, 2].map((i) => pts.reduce((sum, p) => sum + p[i], 0) / n)
  return { x: x - y, y: (x + y) / 2 - z }
}

/** Where that window lands when the drawing stands on the floor of a box `w` by `h`. */
export function windowIn(kind: SiteKind, w: number, h: number) {
  const v = view(kind)
  const scale = Math.min(w / v.w, h / v.h)
  const at = middle(theirWindow(kind))
  return { x: (w - v.w * scale) / 2 + (at.x - v.x) * scale, y: h - v.h * scale + (at.y - v.y) * scale }
}

/** Windows on the two walls we can see. */
function windows([x0, y0, z0]: P, [w, d, h]: P, floors: number, cols: number, side: number, seed: number, door = false): Pane[] {
  const out: Pane[] = []
  const fh = (h - 0.45) / Math.max(1, floors)
  for (let f = 0; f < floors; f++) {
    const z = z0 + 0.32 + f * fh
    const wh = fh * 0.58
    for (let c = 0; c < cols; c++) {
      const gap = (w - 0.4) / cols
      const x = x0 + 0.2 + c * gap + gap * 0.16
      const ww = gap * 0.68
      if (door && f === 0 && Math.abs(c - (cols - 1) / 2) < 0.6) continue
      out.push({ pts: poly([x, y0 + d, z], [x + ww, y0 + d, z], [x + ww, y0 + d, z + wh], [x, y0 + d, z + wh]), on: scatter(seed * 31 + f * 17 + c * 5) })
    }
    for (let c = 0; c < side; c++) {
      out.push({ pts: poly(...sidePane([x0, y0, z0], [w, d, h], floors, side, f, c)), on: scatter(seed * 47 + f * 13 + c * 7 + 90) })
    }
  }
  return out
}

/** The dark windows come on one by one once the place has signed. */
const Windows = ({ panes, lit, signed }: { panes: Pane[]; lit: number; signed?: boolean }) => (
  <>
    {panes.map((p, i) => (
      <polygon key={i} points={p.pts} className={p.on < lit ? 'pvb-on' : undefined} fill={p.on < lit ? 'url(#pvb-w)' : '#2b334a'} opacity={p.on < lit ? 1 : 0.75} />
    ))}
    {signed && panes.map((p, i) => p.on >= lit && <polygon key={`on-${i}`} points={p.pts} className="pvb-wake" style={vars({ '--i': p.on.toFixed(2) })} fill="url(#pvb-w)" />)}
  </>
)

/** A flat shape on the front wall, `y` being the wall. */
const front = (y: number, x0: number, x1: number, z0: number, z1: number) => poly([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1])

/** Kinds of place with a flat roof and nothing else on it. */
const FLAT = new Set<SiteKind>(['apartments', 'office', 'company', 'clinic', 'warehouse', 'plaza', 'shop', 'dealer'])

/** The ground a kind of place needs, and how high it stands. */
export function groundOf(kind: SiteKind) {
  const s = SHAPES[kind]
  return { x: -PAD, y: -PAD, w: s.w + PAD * 2, d: s.d + s.yard + PAD * 2, tall: s.tall ?? s.h + 0.35 }
}

/** `theirs` stands the drawing on the floor of its box and rings the window of the person we write to. */
export function Building({ kind, className, ...place }: PlaceProps & { className?: string }) {
  const s = SHAPES[kind]
  const v = view(kind)
  const g = groundOf(kind)
  return (
    <svg className={className} viewBox={`${v.x} ${v.y} ${v.w} ${v.h}`} preserveAspectRatio={place.theirs ? 'xMidYMax meet' : undefined} overflow="visible" aria-hidden>
      <ellipse cx={(s.w - s.d - s.yard) / 2} cy={v.bottom * 0.56} rx={(v.maxX - v.minX) * 0.52} ry={v.bottom * 0.6} fill="url(#pvb-g)" />
      <polygon points={poly([g.x, g.y, 0], [g.x + g.w, g.y, 0], [g.x + g.w, g.y + g.d, 0], [g.x, g.y + g.d, 0])} fill="#0e1320" stroke="#f5a524" strokeOpacity={0.75} strokeWidth={0.05} strokeLinejoin="round" />
      <Place kind={kind} {...place} />
    </svg>
  )
}

interface PlaceProps {
  kind: SiteKind
  seed?: number
  gear?: Gear
  theirs?: boolean
  /** Every window on, and the gear going up in front of the reader. */
  signed?: boolean
}

/** Everything that stands on the ground, without the ground. */
export function Place({ kind, seed = 1, gear, theirs, signed }: PlaceProps) {
  const s = SHAPES[kind]
  const { w: W, d: D, h: H } = s
  const panes = windows([0, 0, 0], [W, D, H], s.cols || s.side ? s.floors : 0, s.cols, s.side, seed, true)
  const panels = gear === 'solar' && FLAT.has(kind)
  /* A sign stands where the first space would be; a van needs more room than a car. */
  const first = kind === 'casino' ? 1 : 0
  const stalls = kind === 'warehouse' || kind === 'shop' ? 0 : Math.floor((W + 0.2) / 0.86)
  const rows = kind === 'dealer' ? 2 : 1
  const full = kind === 'dealer' ? 0.93 : 0.58
  const lotY = D + 0.85
  const seat = theirs ? theirWindow(kind) : null
  const eye = seat && middle(seat)
  return (
    <>
      {/* Light on the ground from the front windows. */}
      <polygon points={poly([0.2, D, 0], [W - 0.2, D, 0], [W + 0.1, D + 0.8, 0], [-0.1, D + 0.8, 0])} fill="#f5a524" opacity={0.13} />
      <Box x={0} y={0} z={0} w={W} d={D} h={H} />
      <Windows panes={panes} lit={s.lit} signed={signed} />
      {s.cols > 0 && (
        <polygon points={poly([W / 2 - 0.34, D, 0], [W / 2 + 0.34, D, 0], [W / 2 + 0.34, D, 0.74], [W / 2 - 0.34, D, 0.74])} fill="url(#pvb-w)" />
      )}
      {panels && <Panels x={0.25} y={0.25} z={H} w={W - 0.5} d={D - 0.5} cols={Math.round(W)} rows={3} signed={signed} />}
      {!panels && (kind === 'apartments' || kind === 'office' || kind === 'company' || kind === 'clinic') && (
        <>
          <Box x={W * 0.16} y={D * 0.26} z={H} w={0.9} d={0.7} h={0.32} tone="soft" />
          <Box x={W * 0.62} y={D * 0.34} z={H} w={0.66} d={0.6} h={0.24} tone="soft" />
        </>
      )}
      {kind === 'hotel' && (
        <>
          <Box x={W * 0.2} y={D * 0.78} z={H} w={W * 0.6} d={0.12} h={0.56} tone="lit" />
          <Box x={W / 2 - 0.75} y={D} z={0.74} w={1.5} d={0.62} h={0.09} tone="lit" />
        </>
      )}
      {kind === 'casino' && (
        <>
          {[0, 1, 2, 3, 4, 5, 6, 7].filter((i) => i !== 3 && i !== 4).map((i) => (
            <polygon key={i} points={front(D, 0.3 + i * 0.72, 0.84 + i * 0.72, 0.16, 0.7)} fill="url(#pvb-w)" opacity={0.9} />
          ))}
          <polygon points={front(D, 0.12, W - 0.12, 0.9, 1.14)} fill="url(#pvb-w)" />
          <polygon points={poly([W, 0.15, 0.9], [W, D - 0.12, 0.9], [W, D - 0.12, 1.14], [W, 0.15, 1.14])} fill="#c27a14" />
          <polygon points={front(D, W / 2 - 0.6, W / 2 + 0.6, 0, 0.72)} fill="url(#pvb-w)" />
          <Box x={1.1} y={0.35} z={H} w={4} d={1.3} h={4.4} />
          <Windows panes={windows([1.1, 0.35, H], [4, 1.3, 4.4], 8, 9, 2, seed + 4)} lit={s.lit} signed={signed} />
          <Box x={1.55} y={1.5} z={H + 4.4} w={3.1} d={0.14} h={0.62} tone="lit" />
          <Box x={W / 2 - 1.1} y={D} z={0.76} w={2.2} d={0.78} h={0.11} tone="lit" />
        </>
      )}
      {kind === 'dealer' && (
        <>
          {[0, 1, 2, 3, 4, 5, 6].map((i) => (
            <polygon key={i} points={front(D, 0.2 + i * 0.8, 0.92 + i * 0.8, 0.06, 1.08)} fill="url(#pvb-w)" />
          ))}
          {[0, 1].map((i) => (
            <polygon key={i} points={poly([W, 0.2 + i * 0.9, 0.06], [W, 1 + i * 0.9, 0.06], [W, 1 + i * 0.9, 1.08], [W, 0.2 + i * 0.9, 1.08])} fill="#c98320" />
          ))}
          <Box x={-0.1} y={-0.1} z={1.2} w={W + 0.2} d={D + 0.2} h={0.42} tone="soft" />
          {panels && <Panels x={0.15} y={0.15} z={1.62} w={W - 0.3} d={D - 0.3} cols={6} rows={2} signed={signed} />}
          <polygon points={front(D + 0.1, W / 2 - 0.9, W / 2 + 0.9, 1.3, 1.52)} fill="url(#pvb-w)" />
        </>
      )}
      {kind === 'shop' && (
        <>
          {[0, 1].map((i) => (
            <g key={i}>
              <polygon points={front(D, 0.35 + i * 1.4, 1.55 + i * 1.4, 0.04, 1.04)} fill={i ? '#2b334a' : 'url(#pvb-w)'} />
              {[0.29, 0.54, 0.79].map((z) => (
                <polyline key={z} points={poly([0.35 + i * 1.4, D, z], [1.55 + i * 1.4, D, z])} stroke="#0d111b" strokeOpacity={0.45} strokeWidth={0.03} fill="none" />
              ))}
            </g>
          ))}
          <polygon points={front(D, 3.28, 3.72, 0, 0.82)} fill="url(#pvb-w)" />
          <Box x={0.3} y={D} z={1.2} w={W - 0.6} d={0.08} h={0.3} tone="lit" />
          {!panels && <Box x={W * 0.6} y={D * 0.24} z={H} w={0.8} d={0.7} h={0.32} tone="soft" />}
        </>
      )}
      {kind === 'solar' && <Panels x={0.2} y={0.2} z={H} w={W - 0.4} d={D - 0.4} cols={6} rows={3} />}
      {kind === 'tower' && (
        <>
          <Box x={W * 0.18} y={D * 0.18} z={H} w={W * 0.62} d={D * 0.62} h={0.4} tone="soft" />
          <line x1={0} y1={-H - 0.35} x2={0} y2={-H - 1} stroke="#8a96ba" strokeWidth={0.05} transform={`translate(${(W - D) / 2} ${(W + D) / 4})`} />
        </>
      )}
      {kind === 'clinic' && (
        <g fill="#f5a524">
          <polygon points={poly([W * 0.72, D, 1.5], [W * 0.72 + 0.2, D, 1.5], [W * 0.72 + 0.2, D, 2.1], [W * 0.72, D, 2.1])} />
          <polygon points={poly([W * 0.72 - 0.2, D, 1.7], [W * 0.72 + 0.4, D, 1.7], [W * 0.72 + 0.4, D, 1.9], [W * 0.72 - 0.2, D, 1.9])} />
        </g>
      )}
      {kind === 'warehouse' && (
        <>
          {[0, 1, 2, 3].map((i) => {
            const x = 0.5 + i * 1.36
            const on = signed || i !== 2
            return <polygon key={i} points={poly([x, D, 0.1], [x + 0.92, D, 0.1], [x + 0.92, D, 0.98], [x, D, 0.98])} fill={on ? 'url(#pvb-w)' : '#2b334a'} />
          })}
          {[0, 1, 2, 3].map((i) => (
            <polygon key={i} points={poly([0.6 + i * 1.36, 0.6, H], [1.4 + i * 1.36, 0.6, H], [1.4 + i * 1.36, D - 0.6, H], [0.6 + i * 1.36, D - 0.6, H])} fill="#4b5574" opacity={0.85} />
          ))}
          <Box x={0.6} y={D + 0.5} z={0.12} w={0.72} d={1.7} h={0.62} tone="soft" />
          <Box x={3.3} y={D + 0.62} z={0.12} w={0.72} d={1.6} h={0.62} tone="dark" />
        </>
      )}
      {kind === 'plaza' && (
        <>
          {[0, 1, 2, 3].map((i) => {
            const x = 0.24 + i * 1.46
            return (
              <g key={i}>
                <polygon points={poly([x, D, 0.08], [x + 1.24, D, 0.08], [x + 1.24, D, 0.74], [x, D, 0.74])} fill="url(#pvb-w)" />
                <Box x={x} y={D} z={0.78} w={1.24} d={0.3} h={0.07} tone={i % 2 ? 'soft' : 'lit'} />
              </g>
            )
          })}
        </>
      )}
      {Array.from({ length: stalls ? rows : 0 }, (_, r) => {
        const y = lotY + r * 1.62
        const spaces = Array.from({ length: stalls - first }, (_, i) => i + first)
        return (
          <g key={r}>
            {[...spaces, stalls].map((i) => (
              <polyline key={i} points={poly([0.05 + i * 0.86, y, 0], [0.05 + i * 0.86, y + 1.3, 0])} stroke="#69749a" strokeOpacity={0.7} strokeWidth={0.04} fill="none" />
            ))}
            {spaces.map((i) => {
              const x = 0.05 + i * 0.86
              const wired = gear === 'ev' && r === 0
              return (
                <g key={i}>
                  {wired && (
                    <g {...goesUp(signed, i)}>
                      <polygon points={poly([x + 0.06, y, 0], [x + 0.8, y, 0], [x + 0.8, y + 1.28, 0], [x + 0.06, y + 1.28, 0])} fill="#f5a524" opacity={0.16} />
                      <Charger x={x + 0.31} y={y - 0.18} />
                    </g>
                  )}
                  {scatter(seed * 5 + i * 3 + r * 41) < full && <Car x={x + 0.16} y={y + 0.1} i={i + r} />}
                </g>
              )
            })}
          </g>
        )
      })}
      {kind === 'shop' &&
        [0, 1, 2].map((i) => (
          <g key={i}>
            {gear === 'ev' && (
              <g {...goesUp(signed, i * 2)}>
                <Charger x={0.62 + i * 1.3} y={D + 0.42} />
              </g>
            )}
            {i !== 1 && <Van x={0.45 + i * 1.3} y={D + 0.72} tone={i ? 'dark' : 'soft'} />}
          </g>
        ))}
      {(kind === 'casino' || kind === 'dealer') && (
        <>
          {/* The sign by the road. */}
          <Box x={-0.35} y={D + s.yard - 0.35} z={0} w={0.62} d={0.2} h={kind === 'casino' ? 3 : 2.5} tone="dark" />
          <polygon points={front(D + s.yard - 0.15, -0.27, 0.19, 1.5, kind === 'casino' ? 2.88 : 2.38)} fill="url(#pvb-w)" />
        </>
      )}
      {seat && eye && (
        <>
          <polygon points={poly(...seat)} fill="#fff8e6" />
          <circle cx={eye.x} cy={eye.y} r={0.46} className="pvb-ring" fill="none" stroke="#ffd27a" strokeWidth={0.05} />
        </>
      )}
    </>
  )
}
