/**
 * The fill of a band wearing `<GlassDots />`. Its top matches the top bar and
 * the gradient gently lifts toward the bottom. The light and dark lift amounts
 * are theme tokens (`--glass-band-lift-light` and `--glass-band-lift-dark`).
 *
 * Put it on the band with `relative`, and `<GlassDots />` as its first child.
 */
export const glassBand =
  'isolate bg-[linear-gradient(to_bottom,var(--brand-900)_0%,var(--brand-900)_8%,color-mix(in_srgb,var(--brand-600)_calc(var(--glass-band-lift-light,18%)*0.5),var(--brand-900))_65%,color-mix(in_srgb,var(--brand-600)_var(--glass-band-lift-light,18%),var(--brand-900))_100%)] dark:bg-[linear-gradient(to_bottom,var(--panel-solid)_0%,var(--panel-solid)_8%,color-mix(in_srgb,var(--brand-500)_calc(var(--glass-band-lift-dark,4%)*0.5),var(--panel-solid))_65%,color-mix(in_srgb,var(--brand-500)_var(--glass-band-lift-dark,4%),var(--panel-solid))_100%)]'
