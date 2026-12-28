/**
 * Runs `measure` now, and again whenever one of `targets` changes size. Returns
 * what stops the watching, for an effect to return. Where `ResizeObserver` is
 * missing, as in a test's DOM, it measures once.
 */
export function observeSize(measure: () => void, ...targets: (Element | null | undefined)[]) {
  measure()
  if (typeof ResizeObserver === 'undefined') return
  const observer = new ResizeObserver(measure)
  for (const target of targets) if (target) observer.observe(target)
  return () => observer.disconnect()
}
