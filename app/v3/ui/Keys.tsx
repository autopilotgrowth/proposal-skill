import type { Part } from '../types'
import { cx, vars } from './base'
import { Glyph } from './Glyph'

/** The parts of the build as the small keys they are on the cover. A filled key stays with the buyer, an outlined one runs
 *  while we do, and an empty one is a part this option leaves out. */
export function Keys({ parts, has = () => true }: { parts: Part[]; has?: (p: Part) => boolean }) {
  return (
    <span className="pv-keys" aria-hidden>
      {parts.map((p, i) => (
        <i key={p.name} className={cx(!has(p) ? 'is-gone' : !p.keep && 'is-run')} style={vars({ '--i': i })}>
          <Glyph art={p.art} under="var(--under)" />
        </i>
      ))}
    </span>
  )
}
