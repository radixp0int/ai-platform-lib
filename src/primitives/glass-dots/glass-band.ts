/**
 * The fill of a navy band that wears `<GlassDots />`: a gradient at 112° that
 * starts at exactly the top bar's colour (`brand-900`, or `panel-solid` in dark
 * mode) and lifts a little toward the brand blue. In the default palette that is
 * `#002a52` → `#002d57` at 46% → `#03336a` in light, and `#0a2440` → `#0b2744` →
 * `#0d3156` in dark. Built from the palette's own steps, so another palette gets
 * its own band, still starting at its own bar.
 *
 * Put it on the band with `relative`, and `<GlassDots />` as its first child.
 */
export const glassBand =
  'isolate bg-[linear-gradient(112deg,var(--brand-900),color-mix(in_srgb,var(--brand-900)_92%,var(--brand-600))_46%,color-mix(in_srgb,var(--brand-900)_70%,var(--brand-600)))] dark:bg-[linear-gradient(112deg,var(--panel-solid),color-mix(in_srgb,var(--panel-solid)_95%,var(--brand-500))_46%,color-mix(in_srgb,var(--panel-solid)_80%,var(--brand-500)))]'
