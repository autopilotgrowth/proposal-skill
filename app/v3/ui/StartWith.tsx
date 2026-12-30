'use client'

import { Arrow, cx } from './base'
import { chooseOption } from './choice'

/** Goes to the last screen with this option already picked there. */
export function StartWith({ name, quiet }: { name: string; quiet: boolean }) {
  return (
    <a className={cx('pv-btn no-print', quiet && 'is-quiet')} href="#close" onClick={() => chooseOption(name)}>
      Start with {name} <Arrow />
    </a>
  )
}
