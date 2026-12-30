import '../v3.css'
import './pdf.css'
import localFont from 'next/font/local'
import type { ReactNode } from 'react'
import type { Screen, Story } from '../types'
import { find } from '../lib/summary'
import { Paints } from '../ui/Paints'
import { Cover, PAsks, PBench, PFaq, PFunnel, PGap, PGuarantee, PHire, PIncluded, PJourney, PMarket, PNumbers, PPeople, PPrice, PProof, PStack, PStart, PSystem, PTargets, PVoices, PWork, Summary } from './Exhibits'
import { Pages, type Block } from './Pages'

/* The live page uses variable fonts, which Chrome can only store in a PDF as drawings of each letter. Fixed weights are
   stored as real fonts: smaller, sharper, and easy to search and copy. */
const inter = localFont({
  src: [
    { path: '../../library/fonts/inter-400.ttf', weight: '400' },
    { path: '../../library/fonts/inter-500.ttf', weight: '500' },
    { path: '../../library/fonts/inter-600.ttf', weight: '600' },
  ],
  variable: '--font-inter',
  display: 'block',
})
const display = localFont({
  src: [
    { path: '../../library/fonts/space-grotesk-500.ttf', weight: '500' },
    { path: '../../library/fonts/space-grotesk-600.ttf', weight: '600' },
  ],
  variable: '--font-display',
  display: 'block',
})

/** The same story on Letter pages, for `export_web_pdf.py`. `live` is the address the page's links go to. */
export function Print({ story, live }: { story: Story; live: string }) {
  const start = find(story, 'start')
  const targets = find(story, 'targets')
  /* What their own people would cost reads as well beside their numbers as after the parts. */
  const sums = find(story, 'numbers') ?? find(story, 'stack')
  const quoted = Boolean(find(story, 'voices'))
  const draw = (s: Screen): ReactNode => {
    switch (s.kind) {
      case 'asks':
        return <PAsks {...s} />
      case 'system':
        return <PSystem {...s} />
      case 'included':
        return <PIncluded {...s} />
      case 'stack':
        return <PStack {...s} />
      case 'hire':
        return <PHire {...s} />
      case 'market':
        return <PMarket {...s} />
      case 'targets':
        return <PTargets {...s} />
      case 'gap':
        return <PGap {...s} />
      case 'proof':
        return <PProof {...s} />
      case 'work':
        return <PWork {...s} />
      case 'voices':
        return <PVoices {...s} live={live} />
      case 'journey':
        return <PJourney {...s} />
      case 'bench':
        return <PBench {...s} />
      case 'funnel':
        return <PFunnel {...s} />
      case 'numbers':
        return <PNumbers {...s} live={live} />
      case 'price':
        return <PPrice {...s} start={start} />
      case 'guarantee':
        return <PGuarantee {...s} />
      case 'people':
        return <PPeople {...s} references={quoted ? [] : s.references} />
      case 'faq':
        return <PFaq {...s} />
      case 'start':
        return <PStart {...s} />
      /* The summary page is this screen on paper. */
      case 'glance':
      case 'table':
        return null
    }
  }
  const screens = story.chapters.flatMap((c) => c.screens).filter((s) => s.kind !== 'glance')
  const blocks: Block[] = [
    { id: 'cover', as: 'cover', node: <Cover story={story} live={live} /> },
    { id: 'summary', as: 'summary', node: <Summary story={story} live={live} /> },
    ...screens.map((s) => ({
      id: s.id,
      floats: s.kind === 'market' || s.kind === 'gap' || s.kind === 'funnel' || s.kind === 'hire',
      before: s.kind === 'market' ? targets?.id : undefined,
      after: s.kind === 'hire' ? sums?.id : undefined,
      node: draw(s),
    })),
    ...story.appendix.map((s): Block => (s.kind === 'table' ? { id: s.id, as: 'back', table: { title: s.title, lede: s.lede, data: s.table } } : { id: s.id, as: 'back', node: draw(s) })),
  ]
  return (
    <div className={`pv pp ${inter.variable} ${display.variable}`}>
      <Paints />
      <Pages blocks={blocks} live={live} />
    </div>
  )
}
