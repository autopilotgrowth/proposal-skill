import type { PartArt } from '../types'

/** One small picture for each thing we build, on a 24-unit square: a solid shape, the lines cut into it, and any lines
 *  drawn beside it. The cover lays them on their keys, and the parts and price screens stand them up beside the names,
 *  so a buyer meets the same pictures everywhere. */
const SHAPES: Record<PartArt, { d?: string; cut?: [d: string, wide: number]; line?: [d: string, wide: number] }> = {
  list: { d: 'M9 4.9h11.4v2.6H9zM9 10.7h11.4v2.6H9zM9 16.5h11.4v2.6H9z', line: ['M4.4 6.2h.01M4.4 12h.01M4.4 17.8h.01', 4] },
  map: { d: 'M12 21.6c4.6-4.8 7-8.3 7-11.5a7 7 0 1 0-14 0c0 3.2 2.4 6.7 7 11.5zM12 13a2.9 2.9 0 1 0 0-5.8 2.9 2.9 0 0 0 0 5.8z' },
  person: { d: 'M12 11.6a4.3 4.3 0 1 0 0-8.6 4.3 4.3 0 0 0 0 8.6zM3.4 21c.4-5 3.8-7.4 8.6-7.4s8.2 2.4 8.6 7.4z' },
  mail: { d: 'M4.4 4.8h15.2a1.7 1.7 0 0 1 1.7 1.7v11a1.7 1.7 0 0 1-1.7 1.7H4.4a1.7 1.7 0 0 1-1.7-1.7v-11a1.7 1.7 0 0 1 1.7-1.7z', cut: ['M4 7.4l8 6.2 8-6.2', 2] },
  ad: { d: 'M3 9.2v5.6h3.6l9.4 4.8V4.4L6.6 9.2zM6.8 15.4h3.9l1.2 5.4H8z', line: ['M19.4 9a4.4 4.4 0 0 1 0 6', 2.3] },
  phone: { d: 'M6.6 3.4h3l1.9 4.7-2.4 1.9a11.4 11.4 0 0 0 4.9 4.9l1.9-2.4 4.7 1.9v3a3.2 3.2 0 0 1-3.4 3.2A15.9 15.9 0 0 1 3.4 6.8a3.2 3.2 0 0 1 3.2-3.4z' },
  chat: { d: 'M5.4 3.8h13.2A2.4 2.4 0 0 1 21 6.2V14a2.4 2.4 0 0 1-2.4 2.4h-5.8L7.2 21v-4.6H5.4A2.4 2.4 0 0 1 3 14V6.2a2.4 2.4 0 0 1 2.4-2.4z', cut: ['M8 10.1h.01M12 10.1h.01M16 10.1h.01', 2.7] },
  check: { d: 'M12 2.6l8 3v5.9c0 4.9-3.4 8.4-8 10-4.6-1.6-8-5.1-8-10V5.6z', cut: ['M8.2 12l2.8 2.8 5-5.3', 2.4] },
  handoff: { line: ['M3.6 12h12M11 7l5 5-5 5M20.4 4.6v14.8', 2.9] },
  calendar: { d: 'M5.6 5h12.8a2 2 0 0 1 2 2v11.4a2 2 0 0 1-2 2H5.6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', cut: ['M4.6 10h14.8', 1.8], line: ['M8 3.2v3M16 3.2v3', 2.2] },
  report: { d: 'M3 13.4h4.6v7H3zM9.7 8.6h4.6v11.8H9.7zM16.4 3.6H21v16.8h-4.6z' },
  star: { d: 'M12 2.8l2.8 5.8 6.4.9-4.7 4.4 1.2 6.4-5.7-3.1-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.9z' },
  page: { d: 'M5.2 4h13.6a1.9 1.9 0 0 1 1.9 1.9v12.2a1.9 1.9 0 0 1-1.9 1.9H5.2a1.9 1.9 0 0 1-1.9-1.9V5.9A1.9 1.9 0 0 1 5.2 4z', cut: ['M4.4 9h15.2M7.4 13h6.4M7.4 16.2H11', 1.7] },
  notes: { d: 'M7 2.8h10a2.1 2.1 0 0 1 2.1 2.1v14.2a2.1 2.1 0 0 1-2.1 2.1H7a2.1 2.1 0 0 1-2.1-2.1V4.9A2.1 2.1 0 0 1 7 2.8z', cut: ['M8.6 8h6.8M8.6 12h6.8M8.6 16h3.6', 1.8] },
}

/** `under` is the colour the picture lies on, which is what shows through its cuts. */
export function Shape({ art, under }: { art: PartArt; under: string }) {
  const { d, cut, line } = SHAPES[art]
  const round = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const
  return (
    <>
      {d && <path d={d} fill="currentColor" fillRule="evenodd" stroke="currentColor" strokeWidth={0.8} strokeLinejoin="round" />}
      {cut && <path {...round} d={cut[0]} stroke={under} strokeWidth={cut[1]} />}
      {line && <path {...round} d={line[0]} stroke="currentColor" strokeWidth={line[1]} />}
    </>
  )
}

export const Glyph = ({ art, under = 'var(--s1)', className }: { art: PartArt; under?: string; className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden>
    <Shape art={art} under={under} />
  </svg>
)
