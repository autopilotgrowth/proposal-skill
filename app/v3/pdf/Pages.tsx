'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { BRAND } from '@/brand'
import type { TableStory } from '../types'
import { cx, Mark } from '../ui/base'
import { address, PTable } from './Table'

export interface Block {
  id: string
  /** The cover and the summary stand alone. `back` is the appendix: it starts on a fresh page and may split. */
  as?: 'cover' | 'summary' | 'back'
  /** Stands on its own, so it may print earlier or later than on the live page when that saves paper. */
  floats?: boolean
  /** The block this one leads up to. A floating block never prints after it. */
  before?: string
  /** The block this one builds on. A floating block never prints ahead of it. */
  after?: string
  node?: ReactNode
  table?: { title: string; lede?: string; data: TableStory }
}

interface Piece {
  id: string
  from?: number
  to?: number
  /** All of it is on this page. */
  whole?: boolean
}

interface Sheet {
  as?: Block['as']
  pieces: Piece[]
  /** Too tall as measured, so `squeeze` finds the largest size at which it fits. `fill` handles the others. */
  tight?: boolean
}

/* A Letter page at 96 dots an inch, less its margins. */
const ROOM = 946
const GAP = 46
/** A page may run over by this much and be made smaller to fit. A block taller than a page may shrink to `SMALLEST`. */
const SQUEEZE = 0.1
const SMALLEST = 0.72
/** The summary is read alone, so it never goes below this: at 0.97 most of its words are still just over 9 points. */
const READABLE = 0.97
/** `export_web_pdf.py` refuses a page over 300 words. Blocks share a page only up to `WORDS`, which leaves room for its foot,
 *  and a page over `MOST` gives up what it can spare: the summary its small print, and a long walkthrough what each step asks
 *  of them (the plan at the front lists it), then the rules after the third (the guarantee page lists those). */
const WORDS = 285
const MOST = 288
export const SMALL_PRINT = ['.pp-phases p', '.pp-reach small', '.is-spare', '.is-later', '.is-then', '.pp-after dt small', '.pp-fact .is-rule', '.is-less']
const SAID_ELSEWHERE = ['.pp-step-copy p', '.pp-rules li:nth-child(n + 4):not(.is-out)']
/** A page with room to spare gets larger exhibits first, then a little air. */
const LARGEST = 1.26
const AIR = 0.2

interface Size {
  id: string
  h: number
  words: number
  floats?: boolean
  before?: string
  after?: string
}

/** Every order worth trying: each floating block in each place between the opening block and the price. The live page's own
 *  order is what is left when none of them fits the rules. */
function orders(sizes: Size[]): Size[][] {
  const end = sizes.findIndex((b) => b.id === 'offer')
  const open = end < 0 ? sizes : sizes.slice(0, end)
  const fixed = open.filter((b) => !b.floats)
  if (!fixed.length) return [sizes]
  /* A block that opens the page stays first. When that block floats itself, anything may go ahead of the rest. */
  const first = open[0].floats ? 0 : 1
  const at = (run: Size[], id?: string) => run.findIndex((b) => b.id === id)
  const runs = open
    .filter((b) => b.floats)
    .reduce<Size[][]>((all, b) => all.flatMap((run) => Array.from({ length: run.length + 1 - first }, (_, i) => [...run.slice(0, i + first), b, ...run.slice(i + first)])), [fixed])
    .filter((run) => run.every((b, i) => (at(run, b.before) < 0 || i < at(run, b.before)) && at(run, b.after) < i))
    .map((run) => [...run, ...sizes.slice(open.length)])
  return runs.length ? runs : [sizes]
}

/** The order and the page breaks that leave the least empty paper. Leaving the live page's order costs a little. */
function pack(sizes: Size[]): Sheet[] {
  const moved = (run: Size[]) => run.reduce((sum, b, i) => sum + Math.abs(i - sizes.indexOf(b)), 0)
  const tries = orders(sizes).map((run) => {
    const { cost, sheets } = cut(run)
    return { cost: cost + moved(run) * 0.004, sheets }
  })
  return tries.reduce((best, t) => (t.cost < best.cost ? t : best)).sheets
}

/** Every way to cut one run into pages is tried; a short last page costs less. */
function cut(sizes: Size[]): { cost: number; sheets: Sheet[] } {
  const n = sizes.length
  const cost: number[] = Array(n + 1).fill(Infinity)
  const next: number[] = Array(n + 1).fill(n)
  const tall: number[] = Array(n + 1).fill(0)
  cost[n] = 0
  for (let i = n - 1; i >= 0; i--) {
    let h = -GAP
    let words = 0
    for (let j = i; j < n; j++) {
      h += sizes[j].h + GAP
      words += sizes[j].words
      const over = h / ROOM - 1
      if (j > i && (over > SQUEEZE || words > WORDS)) break
      const c = cost[j + 1] + (over > 0 ? (over * 4) ** 2 : over ** 2 * (j === n - 1 ? 0.5 : 1)) + 0.01
      if (c < cost[i]) {
        cost[i] = c
        next[i] = j + 1
        tall[i] = h
      }
    }
  }
  const sheets: Sheet[] = []
  for (let i = 0; i < n; i = next[i]) sheets.push({ tight: tall[i] > ROOM, pieces: sizes.slice(i, next[i]).map((b) => ({ id: b.id })) })
  return { cost: cost[0], sheets }
}

interface Rows {
  id: string
  head: number
  columns: number
  rows: number[]
  foot: number
}

/** The appendix runs on like a book: a list breaks between rows and prints its column names again. */
function flow(blocks: Array<{ id: string; h: number } | Rows>): Sheet[] {
  const sheets: Sheet[] = []
  let used = Infinity
  const put = (piece: Piece, h: number) => {
    if (used + h > ROOM) {
      sheets.push({ as: 'back', pieces: [] })
      used = 0
    }
    sheets[sheets.length - 1].pieces.push(piece)
    used += h + GAP
  }
  for (const b of blocks) {
    if ('h' in b) {
      put({ id: b.id, whole: true }, b.h)
      continue
    }
    let from = 0
    while (from < b.rows.length) {
      const top = (from ? 0 : b.head) + b.columns
      const need = (to: number) => top + b.rows.slice(from, to).reduce((x, y) => x + y, 0) + (to === b.rows.length ? b.foot : 0)
      const space = () => ROOM - (used >= ROOM ? 0 : used)
      /* Fewer than four rows under a heading look like a mistake, so the list moves to the next page instead. */
      if (need(Math.min(b.rows.length, from + 4)) > space()) used = Infinity
      let to = b.rows.length
      while (to > from + 1 && need(to) > space()) to--
      put({ id: b.id, from, to, whole: !from && to === b.rows.length }, need(to))
      from = to
    }
  }
  return sheets
}

const height = (el?: Element | null) => (el ? el.getBoundingClientRect().height : 0)
/** Counted the way the exporter counts them. The blocks are measured out of sight, where `innerText` is empty. */
function wordsIn(el: HTMLElement) {
  const texts = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  let n = 0
  while (texts.nextNode()) if (!texts.currentNode.parentElement!.closest('[hidden]')) n += texts.currentNode.nodeValue!.match(/[A-Za-z0-9']+/g)?.length ?? 0
  return n
}

/** Smaller type also gives longer lines, so the right size is found by trying, not by dividing. */
function squeeze(el: HTMLElement) {
  let low = SMALLEST
  let high = 1
  for (let i = 0; i < 8; i++) {
    const zoom = (low + high) / 2
    el.style.zoom = String(zoom)
    if (height(el) <= ROOM) low = zoom
    else high = zoom
  }
  /* One word can still wrap differently at the size it settled on. */
  for (el.style.zoom = String(low); height(el) > ROOM && low > SMALLEST; el.style.zoom = String(low)) low -= 0.004
  el.style.minHeight = `${Math.floor(ROOM / low)}px`
}

/** Half-empty paper looks unfinished. An exhibit with a page to itself takes its roomier form (`data-alone` in pdf.css),
 *  every exhibit is drawn larger, and what is left becomes air inside the blocks, so the page ends near its foot. The same
 *  goes for a page at the back, unless a list runs on from it or into it. */
function fill(el: HTMLElement) {
  const blocks = Array.from(el.querySelectorAll<HTMLElement>('.pp-block'))
  const exhibits = Array.from(el.querySelectorAll<HTMLElement>('.pp-ex, .pp-table'))
  if (blocks.length === 1) {
    el.dataset.alone = 'on'
    if (height(el) > ROOM) delete el.dataset.alone
  }
  /* A larger drawing has less room for its widest line, so one that no longer fits across counts as too tall. */
  const spill = (x: HTMLElement) => x.scrollWidth - x.clientWidth
  const before = exhibits.map(spill)
  const draw = (share: number) => {
    for (const x of exhibits) x.style.zoom = String(1 + share * (Number(x.dataset.most ?? LARGEST) - 1) * (blocks.length > 1 ? 0.5 : 1))
    return exhibits.some((x, i) => spill(x) > before[i] + 1) || spill(el) > 1 ? Infinity : height(el)
  }
  let low = 0
  let high = 1
  if (draw(1) <= ROOM) low = 1
  else
    for (let i = 0; i < 7; i++) {
      const mid = (low + high) / 2
      if (draw(mid) <= ROOM) low = mid
      else high = mid
    }
  while (low > 0 && draw(low) > ROOM) low = Math.max(0, low - 0.02)
  draw(low)
  const own = blocks.map(height)
  const grow = Math.min(blocks.length === 1 && exhibits[0]?.dataset.fills ? 1 : AIR, Math.max(0, ROOM - height(el)) / own.reduce((a, b) => a + b, 0))
  blocks.forEach((b, i) => {
    /* A list shares its air between its rows, above and below each one, so every value stays level with its row's name. */
    const list = b.querySelector<HTMLElement>('.pp-table')
    if (list) list.style.setProperty('--air', `${(own[i] * grow) / b.querySelectorAll('tbody tr').length / 2 / Number(list.style.zoom || 1)}px`)
    else b.style.minHeight = `${Math.floor(own[i] * (1 + grow))}px`
  })
}

/** Gives lists up in order until the page fits, then puts back each one that turns out to cost nothing, last given up first:
 *  a line in a card with room to spare never made the page any longer. Returns the lists that stay out. */
export function giveUp(lists: string[], show: (list: string, on: boolean) => void, size: () => { words: number; h: number }) {
  const gone: string[] = []
  for (const list of lists) {
    const { words, h } = size()
    if (words <= MOST && h <= ROOM) break
    show(list, false)
    gone.push(list)
  }
  const most = Math.max(ROOM, size().h)
  return gone.reverse().filter((list) => {
    show(list, true)
    const { words, h } = size()
    const costs = words > MOST || h > most + 0.5
    if (costs) show(list, false)
    return costs
  })
}

/** A page with too many words, or a summary too tall to stay readable, gives them up a whole list at a time, so none is left
 *  half told. A note with a number in it is a fact, and stays. Returns whether it gave anything up. */
function trim(page: HTMLElement, el: HTMLElement, lists: string[]) {
  const show = (list: string, on: boolean) =>
    page.querySelectorAll<HTMLElement>(list).forEach((note) => (note.hidden = !on && (list !== '.pp-reach small' || !/\d/.test(note.textContent ?? ''))))
  if (lists === SMALL_PRINT)
    giveUp(lists, show, () => {
      el.style.zoom = String(READABLE)
      const h = height(el)
      el.style.zoom = ''
      return { words: wordsIn(page), h }
    })
  else for (const list of lists) if (wordsIn(page) > MOST) show(list, false)
  return page.querySelector('[hidden]') !== null
}

/** The picture on the cover starts where the words end. Returns how far the words run past the room they have. */
function cover(el: HTMLElement) {
  const words = el.querySelector('.pp-cover-lede')!.getBoundingClientRect().bottom - el.getBoundingClientRect().top
  el.style.setProperty('--words', `${Math.round(words)}px`)
  return words - 500
}

/** Lays the blocks out on Letter pages. The exporter waits for `data-pages` and refuses a page marked `data-over`. */
export function Pages({ blocks, live }: { blocks: Block[]; live: string }) {
  const [sheets, setSheets] = useState<Sheet[] | null>(null)
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (sheets) return
    let gone = false
    const measure = async () => {
      await document.fonts.ready
      await Promise.all(Array.from(box.current!.querySelectorAll('img'), (i) => i.decode().catch(() => undefined)))
      if (gone) return
      const at = (id: string) => box.current!.querySelector<HTMLElement>(`[data-block="${id}"]`)!
      const main = blocks.filter((b) => !b.as).map((b) => ({ id: b.id, h: height(at(b.id)), words: wordsIn(at(b.id)), floats: b.floats, before: b.before, after: b.after }))
      const back = blocks
        .filter((b) => b.as === 'back')
        .map((b) => {
          const el = at(b.id)
          if (!b.table) return { id: b.id, h: height(el) }
          const table = el.querySelector('table')!
          const rows = Array.from(table.querySelectorAll('tbody tr'), height)
          return { id: b.id, head: table.getBoundingClientRect().top - el.getBoundingClientRect().top, columns: height(table.tHead), rows, foot: el.getBoundingClientRect().bottom - table.getBoundingClientRect().bottom }
        })
      const alone = blocks.filter((b) => b.as === 'cover' || b.as === 'summary').map((b) => ({ as: b.as, tight: b.as === 'summary' && height(at(b.id)) > ROOM, pieces: [{ id: b.id }] }))
      setSheets([...alone, ...pack(main), ...flow(back)])
    }
    measure()
    return () => {
      gone = true
    }
  }, [blocks, sheets])

  useEffect(() => {
    if (!sheets) return
    box.current!.querySelectorAll<HTMLElement>('.pp-page').forEach((page, i) => {
      const el = page.querySelector<HTMLElement>('.pp-fit')!
      const body = page.querySelector('.pp-body')!
      if (sheets[i].as === 'cover') {
        const over = cover(page.querySelector<HTMLElement>('.pp-cover')!)
        if (over > 0) page.dataset.over = String(Math.round(over))
        return
      }
      let tight = sheets[i].tight
      if (sheets[i].as === 'summary') trim(page, el, SMALL_PRINT)
      else if (!sheets[i].as && trim(page, el, SAID_ELSEWHERE)) tight = height(el) > ROOM
      if (tight) squeeze(el)
      else if (!sheets[i].as || sheets[i].pieces.every((p) => p.whole)) fill(el)
      const down = body.scrollHeight - body.clientHeight
      const across = body.scrollWidth - body.clientWidth
      if (down > 1 || across > 1) page.dataset.over = String(Math.max(down, across))
    })
    document.documentElement.dataset.pages = String(sheets.length)
  }, [sheets])

  const byId = new Map(blocks.map((b) => [b.id, b]))
  if (!sheets)
    return (
      <div className="pp-measure" ref={box}>
        {blocks.map((b) => (
          <section key={b.id} data-block={b.id} className="pp-block">
            {b.table ? <PTable title={b.table.title} lede={b.table.lede} table={b.table.data} /> : b.node}
          </section>
        ))}
      </div>
    )
  return (
    <div className="pp-stack" ref={box}>
      {sheets.map((s, n) => (
        <div key={n} className={cx('pp-page', s.as && `is-${s.as}`)} data-appendix={s.as === 'back' ? 'true' : undefined}>
          <div className="pp-body">
            <div className="pp-fit" data-tight={s.tight || undefined}>
              {s.pieces.map((p) => {
                const b = byId.get(p.id)!
                return (
                  <section key={`${p.id}-${p.from ?? 0}`} className="pp-block">
                    {b.table ? <PTable title={b.table.title} lede={b.table.lede} table={b.table.data} from={p.from} to={p.to} first={!p.from} /> : b.node}
                  </section>
                )
              })}
            </div>
          </div>
          {s.as !== 'cover' && (
            <footer className="pp-foot">
              <span>
                {/* The summary has our name at its top. */}
                <Mark /> {s.as !== 'summary' && BRAND.name}
              </span>
              <a href={live}>{address(live)}</a>
              <span className="pp-num">{n + 1}</span>
            </footer>
          )}
        </div>
      ))}
    </div>
  )
}
