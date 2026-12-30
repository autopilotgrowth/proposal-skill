'use client'

import { useRef, type KeyboardEvent, type ReactNode } from 'react'
import { numeral } from '../lib/measure'
import { canCall } from '../lib/summary'
import type { Person, Screen } from '../types'
import { cx, vars, Whole } from '../ui/base'
import { Count } from '../ui/motion'

type Props = Extract<Screen, { kind: 'voices' }>

/** What changed for each of them, their face and their own words. Under them, everyone who will take a call. */
export function Voices({ people, call, more, intro }: Props) {
  return (
    <>
      <div className={cx('pv-told', `is-${people.length}`)}>
        {people.map((p, i) => (
          <Told key={p.id} p={p} d={i}>
            {p.video && <Clip person={p} />}
          </Told>
        ))}
      </div>
      {call.length > 0 && (
        <div className="pv-told-call" data-rise style={vars({ '--d': 4 })}>
          <p>
            <b>{canCall(people, call)}</b> {more}
          </p>
          <a className="pv-btn is-quiet" href={intro}>
            Email me and I’ll connect you
          </a>
        </div>
      )}
    </>
  )
}

/** One client. The portrait melts into the card, so photos from three different cameras still look like one set. */
export function Told({ p, d = 0, children }: { p: Person; d?: number; children?: ReactNode }) {
  return (
    <figure className={cx('pv-told-one', !p.portrait && 'is-faceless', !p.figure && 'is-plain')} data-rise style={vars({ '--d': d, '--em': numeral(p.figure?.big ?? '0').toFixed(2) })}>
      {p.portrait && (
        <span className="pv-told-face">
          <span>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p.portrait} alt={p.name} width={640} height={680} decoding="async" />
          </span>
        </span>
      )}
      {p.figure && (
        <p className="pv-told-big">
          <Count value={p.figure.big} />
          <span>
            <Whole text={p.figure.label} />
          </span>
        </p>
      )}
      <blockquote>{p.quote}</blockquote>
      <figcaption>
        <span>
          <b>{p.name}</b>
          {[p.role, p.was].filter(Boolean).join('; ')}
          {!p.figure && p.about && <small>{p.about}</small>}
        </span>
        {children}
      </figcaption>
    </figure>
  )
}

export const Hear = () => (
  <>
    <svg viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="12" />
      <path d="M9.4 7.1v9.8l7.6-4.9z" />
    </svg>
    Hear it
  </>
)

/** The recording, opened at the second they say it. */
function Clip({ person }: { person: Person }) {
  const box = useRef<HTMLDialogElement>(null)
  const node = useRef<HTMLVideoElement>(null)
  const v = person.video!
  const open = () => {
    box.current?.showModal()
    if (node.current) {
      /* No source until it is asked for: these are long recordings. */
      node.current.src = `${v.src}#t=${v.start}`
      node.current.play().catch(() => {})
    }
  }
  const close = () => {
    node.current?.pause()
    box.current?.close()
  }
  /** Chrome pauses with the space bar by itself. Safari doesn't, so this steps in only when nothing happened. */
  const space = (e: KeyboardEvent<HTMLVideoElement>) => {
    if (e.key !== ' ' || e.repeat) return
    const video = e.currentTarget
    const was = video.paused
    setTimeout(() => {
      if (video.paused !== was) return
      if (was) video.play().catch(() => {})
      else video.pause()
    })
  }
  return (
    <>
      <button type="button" className="pv-hear no-print" onClick={open} aria-label={`Hear ${person.name} say it`} data-video={person.id}>
        <Hear />
      </button>
      <dialog ref={box} className="pv-video-box" onClose={() => node.current?.pause()} onClick={(e) => e.target === box.current && close()}>
        <video ref={node} poster={v.poster} controls playsInline preload="none" onKeyDown={space} />
        <button type="button" onClick={close} aria-label="Close video">
          Close
        </button>
      </dialog>
    </>
  )
}
