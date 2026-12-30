'use client'

import { useEffect, useState } from 'react'

/** The option the reader last picked, anywhere on the page. The price cards, the calculator, the refund and the email on the
 *  last screen always talk about the same one. */
const CHANGED = 'pv:option'

export const chooseOption = (name: string) => window.dispatchEvent(new CustomEvent(CHANGED, { detail: name }))

/** Which of `names` is picked. A screen that doesn't have the picked option keeps the one it had. */
export function useOption(names: string[], first: number): [number, (i: number) => void] {
  const [at, setAt] = useState(first)
  const key = names.join('\n')
  useEffect(() => {
    const hear = (e: Event) => {
      const i = key.split('\n').indexOf((e as CustomEvent<string>).detail)
      if (i >= 0) setAt(i)
    }
    window.addEventListener(CHANGED, hear)
    return () => window.removeEventListener(CHANGED, hear)
  }, [key])
  return [at, (i) => chooseOption(names[i])]
}
