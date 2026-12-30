'use client'

import { useEffect, useRef } from 'react'
import { BRAND } from '@/brand'
import { Face } from '../ui/base'

/** A short video walkthrough of this plan. Only drawn when the model carries a link. */
export function Walkthrough({ url, minutes }: { url: string; minutes: number }) {
  const box = useRef<HTMLDialogElement>(null)
  const loom = url.match(/loom\.com\/(?:share|embed)\/([a-f0-9]+)/i)
  const frame = useRef<HTMLIFrameElement>(null)
  useEffect(() => {
    const node = box.current
    const stop = () => {
      if (frame.current) frame.current.src = 'about:blank'
    }
    node?.addEventListener('close', stop)
    return () => node?.removeEventListener('close', stop)
  }, [])
  const open = () => {
    if (!loom) {
      window.open(url, '_blank', 'noopener')
      return
    }
    if (frame.current) frame.current.src = `https://www.loom.com/embed/${loom[1]}?autoplay=1&hide_owner=true&hide_share=true&hide_title=true`
    box.current?.showModal()
  }
  return (
    <>
      <button type="button" className="pv-walk" onClick={open}>
        <span className="pv-walk-face">
          <Face person={{ name: BRAND.senderName, photo: BRAND.senderPhoto || undefined }} size={44} />
          <svg viewBox="0 0 12 12" aria-hidden>
            <path d="M3 1.6v8.8L10.4 6z" />
          </svg>
        </span>
        <span>
          Watch me walk through it
          <small>{minutes} minutes</small>
        </span>
      </button>
      <dialog ref={box} className="pv-video-box" onClick={(e) => e.target === box.current && box.current?.close()}>
        <iframe ref={frame} title="Walkthrough of this plan" allow="autoplay; fullscreen" />
        <button type="button" onClick={() => box.current?.close()} aria-label="Close video">
          Close
        </button>
      </dialog>
    </>
  )
}
