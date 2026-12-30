'use client'

import { useRef, useState } from 'react'
import type { Layered } from '../types'
import { cx } from '../ui/base'
import { LayerNames, Layers } from '../ui/Layers'
import { useLean } from '../ui/motion'

/** The cover's picture: the place they want to win, standing on everything we build for it. Point at a layer, or at its
 *  words, and it stands out from the rest, which is how it gets talked through on a call. */
export function Foundation({ data }: { data: Layered }) {
  const scene = useRef<HTMLDivElement>(null)
  const [on, setOn] = useState<number>()
  useLean(scene)
  return (
    <div className={cx('pv-found', on !== undefined && 'is-picking')} ref={scene} onPointerLeave={() => setOn(undefined)}>
      <Layers data={data} on={on} pick={setOn} />
      <LayerNames data={data} on={on} pick={setOn} />
    </div>
  )
}
