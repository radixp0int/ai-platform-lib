/**
 * The fill of a small blue rectangle that wears `<GlassDots scale="small" />`: a
 * primary button, a selected tab, the send button. A gradient on brand-600 from
 * brand-700 at the top left to a lighter blue at the bottom right, with the
 * middle exactly brand-600, so it still reads as the brand's blue.
 *
 * Put it on the rectangle with `relative` (unless the rectangle is already
 * positioned) and `<GlassDots scale="small" className="dark:hidden" />` as its
 * first child. In dark mode the brand's solid fills are not blue — a primary is
 * near white and the send button is ember (brand.css §2) — so the gradient drops
 * away there and the dots are hidden.
 */
export const glassBlue =
  'isolate bg-[linear-gradient(118deg,var(--brand-700),var(--brand-600)_55%,color-mix(in_srgb,var(--brand-600)_82%,var(--brand-400)))] dark:bg-none'
