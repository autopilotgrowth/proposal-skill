import type { TableStory } from '../types'
import { cx, tones, TwoTone, Value, Whole } from '../ui/base'

/** An address on paper has to be read as well as pressed. */
export const address = (url: string) => url.replace(/^https?:\/\//, '')

/** A lede of a few lines sits beside the title. A very short one reads better under it, and a long one needs the width. So does
 *  a title of two sentences that each fit on a line. */
export function Head({ title, lede }: { title: string; lede?: string }) {
  const words = lede?.split(/\s+/).length ?? 0
  const parts = tones(title)
  const lines = parts.length > 1 && parts.every((t) => t.text.length <= 42)
  const side = !lines && words > 8 && words <= 30
  return (
    <header className={cx('pp-head', side && 'has-side', lines && 'is-lines')}>
      <h2>
        <TwoTone text={title} lines={lines} />
      </h2>
      {lede && <p><Whole text={lede} /></p>}
    </header>
  )
}

/** A long list, cut to the rows that fit. `Pages` decides where. */
export function PTable({ title, lede, table, from = 0, to = table.rows.length, first = true }: { title: string; lede?: string; table: TableStory; from?: number; to?: number; first?: boolean }) {
  return (
    <>
      {first && <Head title={title} lede={lede} />}
      <table className={cx('pp-table', table.marks.some(Boolean) && 'is-rules')} data-most={1.14}>
        <thead>
          <tr>
            {table.columns.map((c) => (
              <th scope="col" key={c}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.slice(from, to).map((r, i) => (
            <tr key={from + i}>
              {r.map((c, j) => (
                <td key={j}>
                  <Value {...c} mark={table.marks[j]} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {to >= table.rows.length && table.footnote && <p className="pp-note">{table.footnote}</p>}
    </>
  )
}
