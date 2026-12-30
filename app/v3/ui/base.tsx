import { Fragment, type CSSProperties, type ReactNode } from 'react'
import { BRAND } from '@/brand'
import type { Logo, Person } from '../types'

/** Primitives with no state. Safe on the server and in the PDF. */

export const cx = (...parts: Array<string | false | null | undefined>) => parts.filter(Boolean).join(' ')
export const vars = (v: Record<string, string | number>) => v as CSSProperties

/** "One sentence. The rest." is two parts, so each can take its own line. Stars dim everything outside them: in
 *  "We promised 5. *We signed 34.*" the second sentence is the claim. Two tones are for the few screens that carry one. */
export function tones(text: string): Array<{ text: string; dim?: boolean }> {
  const starred = text.match(/^(.*?)\*(.+?)\*(.*)$/)
  if (starred) return [{ text: starred[1], dim: true }, { text: starred[2] }, { text: starred[3], dim: true }].filter((t) => t.text)
  const cut = text.search(/[.?!]\s+\S/)
  if (cut < 0) return [{ text }]
  return [{ text: text.slice(0, cut + 1) }, { text: text.slice(cut + 1) }]
}

/** `lines` gives each part a line of its own when the title takes two, so it never breaks in the middle of a phrase. */
export function TwoTone({ text, lines }: { text: string; lines?: boolean }) {
  return (
    <>
      {tones(text).map((t, i) => {
        const tone = t.dim ? 'pv-dim' : undefined
        if (!lines) return t.dim ? <span key={i} className={tone}><Whole text={t.text} /></span> : <Whole key={i} text={t.text} />
        return (
          <Fragment key={i}>
            {i > 0 && ' '}
            <span className={cx('pv-tone', tone)}><Whole text={t.text.trim()} /></span>
          </Fragment>
        )
      })}
    </>
  )
}

/** Stars in a sentence mark the few words a skimmer should catch. */
export function Strong({ text }: { text: string }) {
  return <>{text.split(/\*(.+?)\*/).map((part, i) => (i % 2 ? <b key={i}><Whole text={part} /></b> : <Whole key={i} text={part} />))}</>
}

/** Keeps "240-room", "follow-up" and "3-4x" on one line. */
export function Whole({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\S+-\S+)/).map((s, i) => (i % 2 ? <span key={i} style={{ whiteSpace: 'nowrap' }}>{s}</span> : s))}
    </>
  )
}

export function Mark({ className }: { className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className={cx('pv-mark', className)} src={BRAND.logoPath} alt="" width={28} height={24} />
}

/** A tall logo set at the height of a wide one reads as a smudge, so a prospect's logo is sized by area: `height` is the
 *  height a 4:1 wordmark would get. */
const byArea = (logo: Logo, height: number) => Math.round(height * Math.min(1.7, Math.max(0.8, Math.sqrt(4 / (logo.w / logo.h)))))

/** Logos in the library are white on transparent. `dark` turns one black for an amber panel. */
export function LogoMark({ logo, name, dark, height = 26, fit }: { logo?: Logo; name: string; dark?: boolean; height?: number; fit?: 'area' }) {
  if (!logo) return <span className="pv-logo-word">{name}</span>
  return (
    <span className={cx('pv-logo', dark && 'is-dark')}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={logo.src} alt={logo.word ? '' : name} width={logo.w} height={logo.h} style={vars({ '--h': fit ? byArea(logo, height) : height })} />
      {logo.word && <span className="pv-logo-word">{logo.word}</span>}
    </span>
  )
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

export function Face({ person, size = 48 }: { person: Pick<Person, 'name' | 'photo'>; size?: number }) {
  return (
    <span className="pv-face" style={vars({ '--s': size })}>
      {person.photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={person.photo} alt={person.name} width={size} height={size} />
      ) : (
        <span aria-hidden>{initials(person.name)}</span>
      )}
    </span>
  )
}

export function Tick({ className }: { className?: string }) {
  return (
    <svg className={cx('pv-tick', className)} viewBox="0 0 20 20" aria-hidden>
      <circle cx="10" cy="10" r="10" />
      <path d="m5.8 10.4 2.8 2.8 5.6-6" />
    </svg>
  )
}

export function Cross({ className }: { className?: string }) {
  return (
    <svg className={cx('pv-tick is-no', className)} viewBox="0 0 20 20" aria-hidden>
      <circle cx="10" cy="10" r="10" />
      <path d="m7 7 6 6m0-6-6 6" />
    </svg>
  )
}

/** One value in a list, with the mark its column carries. */
export function Value({ primary, sub, mark }: { primary: string; sub?: string; mark?: 'yes' | 'no' }) {
  return (
    <span className={cx(mark && 'pv-marked')}>
      {mark === 'yes' && <Tick />}
      {mark === 'no' && <Cross />}
      <span>
        {primary}
        {sub && <small>{sub}</small>}
      </span>
    </span>
  )
}

export function Arrow({ down }: { down?: boolean }) {
  return (
    <svg className="pv-arrow" viewBox="0 0 16 16" aria-hidden>
      <path d={down ? 'M8 2.5v11M3.5 9 8 13.5 12.5 9' : 'M2.5 8h11M9 3.5 13.5 8 9 12.5'} />
    </svg>
  )
}

/** A field of lights: the first `lit` of `total` are on. One light is always one real thing. */
export function Lights({ total, lit, columns, className, dim }: { total: number; lit: number; columns?: number; className?: string; dim?: number }) {
  return (
    <span className={cx('pv-lights', className)} style={columns ? vars({ '--cols': columns }) : undefined} aria-hidden>
      {Array.from({ length: total }, (_, i) => (
        <i key={i} className={i < lit ? 'on' : dim !== undefined && i < dim ? 'mid' : undefined} style={vars({ '--i': i })} />
      ))}
    </span>
  )
}

export function Frame({ title, right, children, className }: { title: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cx('pv-frame', className)}>
      <div className="pv-frame-bar">
        <span className="pv-frame-title">{title}</span>
        {right && <span className="pv-frame-right">{right}</span>}
      </div>
      <div className="pv-frame-body">{children}</div>
    </div>
  )
}
