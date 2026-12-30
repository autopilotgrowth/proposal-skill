'use client'

import { useState, type MouseEvent } from 'react'
import type { PassedOn } from '../lib/summary'
import { useOption } from './choice'

/** One tap for the reader who has to bring somebody else in. A phone opens its own share sheet. Anywhere else the note and
 *  the link are copied, because a mail link does nothing for people who read their mail in a browser tab. It is a real link
 *  to the plan, so copying its address works too, and the open tracker names it without counting it as a yes. */
export function Share({ names, first, notes, className }: PassedOn & { className?: string }) {
  const [pick] = useOption(names, first)
  const note = notes[pick]
  const [copied, setCopied] = useState(false)
  const share = async (e: MouseEvent) => {
    e.preventDefault()
    /* The address they opened may say who they are. The one they pass on never does. */
    const url = `${location.origin}${location.pathname.replace(/\/(?:call\/?)?$/, '')}#plan`
    if (navigator.share && matchMedia('(pointer: coarse)').matches) return void navigator.share({ text: note, url }).catch(() => {})
    try {
      await navigator.clipboard.writeText(`${note}\n\n${url}`)
      setCopied(true)
      setTimeout(() => setCopied(false), 3000)
    } catch {
      location.href = `mailto:?body=${encodeURIComponent(`${note}\n\n${url}`)}`
    }
  }
  return (
    <a href="#plan" className={className} onClick={share} aria-live="polite">
      {copied ? 'Copied, ready to paste' : 'Share this plan'}
    </a>
  )
}
