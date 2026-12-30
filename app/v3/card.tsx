import fs from 'fs'
import path from 'path'
import { ImageResponse } from 'next/og'
import widths from '@/library/fonts/space-grotesk-600.widths.json'
import { boardSvg } from './lib/board'
import { layersSvg } from './lib/drawing'
import { BRAND } from '@/brand'
import type { Logo, Story } from './types'

/**
 * The picture a chat or an inbox shows beside the link: the promise, both names and the system behind it.
 * 1200 x 630, and most people see it about as wide as a thumb, so it holds one sentence.
 */

const at = (...p: string[]) => path.join(process.cwd(), ...p)
const font = (file: string) => fs.readFileSync(at('library/fonts', file))

/** The drawing library reads PNG, JPEG and SVG only. */
function asData(src: string) {
  const file = at('public', decodeURIComponent(src))
  const kind = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml' }[path.extname(file).toLowerCase()]
  return kind && fs.existsSync(file) ? `data:${kind};base64,${fs.readFileSync(file).toString('base64')}` : undefined
}

const fit = (logo: Logo, tall: number, wide: number) => {
  const h = Math.min(tall, (wide * logo.h) / logo.w)
  return { height: Math.round(h), width: Math.round((h * logo.w) / logo.h) }
}

type Word = { text: string; lit: boolean }
const TIGHT = -0.035
const SPACE = 0.24
const wide = (s: string) => Array.from(s).reduce((a, c) => a + ((widths as Record<string, number>)[c] ?? 0.6) + TIGHT, 0)

/** The biggest type that fits the box, unless it leaves one short word alone on a line. */
function setLines(words: Word[], width: number, height: number) {
  const sizes = words.map((w) => wide(w.text))
  const lengthOf = (from: number, to: number) => sizes.slice(from, to).reduce((a, b) => a + b, 0) + SPACE * (to - from - 1)
  let best = { size: 0, score: 0, cuts: [0, words.length] }
  for (let n = 2; n <= Math.min(5, words.length); n++) {
    const walk = (cuts: number[]) => {
      if (cuts.length === n) {
        const all = [...cuts, words.length]
        const lengths = cuts.map((c, i) => lengthOf(c, all[i + 1]))
        const longest = Math.max(...lengths)
        const size = Math.min(86, width / longest, height / (n * 1.05))
        const ragged = lengths.reduce((a, l) => a + (1 - l / longest) ** 2, 0) / n
        const score = size * (1 - 0.6 * ragged - (Math.min(...lengths) < longest * 0.42 ? 0.18 : 0))
        if (score > best.score) best = { size, score, cuts: all }
        return
      }
      for (let c = cuts[cuts.length - 1] + 1; c <= words.length - (n - cuts.length); c++) walk([...cuts, c])
    }
    walk([0])
  }
  return { size: Math.floor(best.size), lines: best.cuts.slice(0, -1).map((c, i) => words.slice(c, best.cuts[i + 1])) }
}

export function drawCard(story: Story) {
  const { cover, client, clientLogo } = story
  const say = (s: string, lit: boolean): Word[] => s.split(/\s+/).filter(Boolean).map((text) => ({ text, lit }))
  const mine = say(cover.highlight, true)
  const rest = say(cover.rest, false)
  const { size, lines } = setLines(cover.highlightFirst ? [...mine, ...rest] : [...rest, ...mine], 560, 330)
  const theirs = clientLogo && asData(clientLogo.src)
  const layers = cover.layers && Buffer.from(layersSvg(cover.layers, 1.4)).toString('base64')
  const board = !layers && cover.calendar && Buffer.from(boardSvg({ calls: cover.calendar.calls, days: cover.calendar.days, seed: client.length, bloom: true })).toString('base64')
  return new ImageResponse(
    (
      <div
        style={{
          display: 'flex',
          position: 'relative',
          width: '100%',
          height: '100%',
          overflow: 'hidden',
          background: '#06070b',
          backgroundImage: 'radial-gradient(circle at 88% 58%, rgba(245,165,36,0.26), rgba(6,7,11,0) 46%), linear-gradient(135deg, #0d1220, #06070b 62%)',
          color: '#f4f6fa',
          fontFamily: 'Inter',
        }}
      >
        {layers && <img src={`data:image/svg+xml;base64,${layers}`} width={546} height={634} style={{ position: 'absolute', left: 652, top: 17, objectFit: 'contain' }} alt="" />}
        {board && <img src={`data:image/svg+xml;base64,${board}`} width={860} height={640} style={{ position: 'absolute', left: 610, top: 20, objectFit: 'contain' }} alt="" />}
        {!layers && !board && asData(`/${cover.artwork}.svg`) && <img src={asData(`/${cover.artwork}.svg`)} width={640} height={640} style={{ position: 'absolute', left: 620, top: 0, objectFit: 'contain' }} alt="" />}
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', width: 690, padding: '54px 0 54px 64px' }}>
          <div style={{ display: 'flex', alignItems: 'center', height: 46 }}>
            <img src={asData(BRAND.logoPath)} width={52} height={44} alt="" />
            <span style={{ marginLeft: 16, fontFamily: 'Space Grotesk', fontSize: 28 }}>{BRAND.name}</span>
            {theirs && clientLogo && <span style={{ width: 1.5, height: 38, margin: '0 24px', background: 'rgba(255,255,255,.24)' }} />}
            {theirs && clientLogo && <img src={theirs} {...fit(clientLogo, 46, 190)} alt="" />}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', fontFamily: 'Space Grotesk', fontSize: size, lineHeight: 1.05, letterSpacing: `${TIGHT}em` }}>
            {lines.map((line, i) => (
              <div key={i} style={{ display: 'flex', whiteSpace: 'nowrap' }}>
                {line.map((w, j) => (
                  <span key={j} style={{ marginRight: size * SPACE, color: w.lit ? '#fbbf24' : '#f4f6fa' }}>
                    {w.text}
                  </span>
                ))}
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', maxWidth: 500, fontSize: 27, color: '#b9c1d0' }}>{theirs ? `For ${story.preparedFor || client}` : `For ${client}`}</div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: 'Space Grotesk', data: font('space-grotesk-600.ttf'), weight: 600, style: 'normal' },
        { name: 'Inter', data: font('inter-500.ttf'), weight: 500, style: 'normal' },
      ],
    },
  )
}
