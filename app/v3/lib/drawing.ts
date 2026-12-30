import type { Layered, PartArt } from '../types'
import { Shape } from '../ui/Glyph'
import { frame, Layers } from '../ui/Layers'
import { Gradients } from '../ui/Paints'
import { svgText } from './svg'

/** The page's drawings as SVG files, for places that take no components: the link card, and decks and one-pagers
 *  (scripts/design/collateral.py). */

/** The cover's drawing. It leaves the page, so it carries its own colours. A picture file cuts off what runs past its edges:
 *  `glow` is the room it keeps at the sides and below for the light around the drawing. */
export function layersSvg(data: Layered, glow = 0) {
  const f = frame(data)
  const [w, h] = [f.w + glow * 2, f.h + glow]
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f.x - glow} ${f.y} ${w} ${h}" width="${(w * 50).toFixed()}" height="${(h * 50).toFixed()}"><defs>${svgText(Gradients())}</defs>${svgText(Layers({ data }).props.children)}</svg>`
}

/** The picture on a part's key, in the colour of the words around it. `under` is what shows through its cuts. */
export const glyphSvg = (art: PartArt, under: string) => `<svg viewBox="0 0 24 24">${svgText(Shape({ art, under }))}</svg>`
