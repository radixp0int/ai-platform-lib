export type GlassDotsScale = 'band' | 'small'

export type GlassDotsReveal = 'pool' | 'corner' | 'waves'

export type GlassDotsPace = 'calm' | 'busy'

export type GlassDotsProps = {
  /**
   * The size of the lattice. `band` is for a wide surface such as a page's
   * title band: tiles of 30 by 60 px. `small` is for a button or a tab, and
   * halves the tile to 15 by 30 px; the dots stay the same size.
   */
  scale?: GlassDotsScale
  /**
   * Where the dots show. They are masked, so they are invisible elsewhere.
   *
   * - `waves`: slow waves from both bottom corners, leaving the center quiet.
   * - `pool`: a soft ellipse of light, 24% as wide as the surface and as tall
   *   as it is, centred on `--glass-x` and `--glass-y` (percentages; a
   *   `PageBand` with `glass="pool"` moves them with the pointer, and
   *   without them the pool rests right of centre). Each layer pulses over
   *   about 8, 11 and 16 s.
   * - `corner`: fixed to the bottom-right corner, fading toward the top left
   *   where it is flat. Each layer pulses over about 5, 7 and 10 s. This is the
   *   default, and what a small rectangle uses: it has no pointer to follow.
   */
  reveal?: GlassDotsReveal
  /**
   * How fast the corner and pool layers pulse. `busy` doubles the default
   * `calm` pace. Waves ignore this setting.
   */
  pace?: GlassDotsPace
  className?: string
}
