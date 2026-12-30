/** Every gradient the drawings use, once per page. A gradient inside a hidden drawing paints nothing, so none of them
 *  may live in the drawing itself: the first building on the page is often the one a phone shows and a laptop hides. */
export function Paints() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      <defs>
        <Gradients />
      </defs>
    </svg>
  )
}

/** `pvb` paints the buildings, `pvl` the slabs and keys of the cover. */
export const Gradients = () => (
  <>
    <linearGradient id="pvb-l" x1="0" y1="0" x2="0" y2="1">
      <stop stopColor="#333b54" />
      <stop offset="1" stopColor="#171c2a" />
    </linearGradient>
    <linearGradient id="pvb-r" x1="0" y1="0" x2="0" y2="1">
      <stop stopColor="#20263a" />
      <stop offset="1" stopColor="#0d111b" />
    </linearGradient>
    <linearGradient id="pvb-w" x1="0" y1="0" x2="0" y2="1">
      <stop stopColor="#fff0c2" />
      <stop offset="1" stopColor="#f7a928" />
    </linearGradient>
    <radialGradient id="pvb-g">
      <stop stopColor="#f5a524" stopOpacity=".34" />
      <stop offset="1" stopColor="#f5a524" stopOpacity="0" />
    </radialGradient>
    {/* Dark at the back, where the slab above stands over it. */}
    <linearGradient id="pvl-t" x1="0" y1="0" x2="0" y2="1">
      <stop offset=".3" stopColor="#0a0d17" />
      <stop offset="1" stopColor="#2a3350" />
    </linearGradient>
    <linearGradient id="pvl-s" x1="0" y1="0" x2="1" y2="0">
      <stop stopColor="#1b2236" />
      <stop offset=".47" stopColor="#232b42" />
      <stop offset=".53" stopColor="#0f1422" />
      <stop offset="1" stopColor="#090c15" />
    </linearGradient>
    <linearGradient id="pvl-e" x1="0" y1="0" x2="0" y2="1">
      <stop offset=".35" stopColor="#8fa0cc" stopOpacity=".12" />
      <stop offset="1" stopColor="#ffc04d" />
    </linearGradient>
    {/* The light that climbs the slabs. */}
    <linearGradient id="pvl-r" x1="0" y1="0" x2="0" y2="1">
      <stop offset=".3" stopColor="#ffca63" stopOpacity="0" />
      <stop offset="1" stopColor="#fff0c8" />
    </linearGradient>
    <linearGradient id="pvl-k" x1="0" y1="0" x2="0" y2="1">
      <stop stopColor="#ffdc92" />
      <stop offset=".55" stopColor="#f9b13a" />
      <stop offset="1" stopColor="#ea920f" />
    </linearGradient>
    <linearGradient id="pvl-ks" x1="0" y1="0" x2="1" y2="0">
      <stop stopColor="#c67c14" />
      <stop offset=".48" stopColor="#d88b1c" />
      <stop offset=".54" stopColor="#8f560a" />
      <stop offset="1" stopColor="#6d4006" />
    </linearGradient>
    <radialGradient id="pvl-g">
      <stop stopColor="#ffb02e" stopOpacity=".5" />
      <stop offset="1" stopColor="#ffb02e" stopOpacity="0" />
    </radialGradient>
  </>
)
