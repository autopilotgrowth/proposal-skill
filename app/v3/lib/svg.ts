import { Fragment, isValidElement, type ReactNode } from 'react'

const AS_IS = /^(viewBox|preserveAspectRatio|gradientUnits|gradientTransform)$/
const safe = (v: unknown) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

/** A drawing as the text of an SVG file, for places that take a file and not components (see drawing.ts). It works for
 *  drawings without state. Classes and styles are left out, so what the drawing needs must be an attribute. */
export function svgText(node: ReactNode): string {
  if (Array.isArray(node)) return node.map(svgText).join('')
  if (!isValidElement<Record<string, unknown>>(node)) return typeof node === 'string' || typeof node === 'number' ? safe(node) : ''
  const { children, className: _, style: __, ...rest } = node.props
  if (node.type === Fragment) return svgText(children as ReactNode)
  if (typeof node.type === 'function') return svgText((node.type as (p: unknown) => ReactNode)(node.props) as ReactNode)
  const attributes = Object.entries(rest)
    .filter(([, v]) => typeof v === 'string' || typeof v === 'number')
    .map(([k, v]) => ` ${AS_IS.test(k) ? k : k.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}="${safe(v)}"`)
  return `<${node.type}${attributes.join('')}>${svgText(children as ReactNode)}</${node.type}>`
}
