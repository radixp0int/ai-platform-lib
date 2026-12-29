/** What Tab can stop on. A `tabindex` below 0 is filtered out by `tabbables`. */
export const TABBABLE =
  'a[href], button:not(:disabled), input:not(:disabled):not([type="hidden"]), select:not(:disabled), textarea:not(:disabled), [tabindex]'

/**
 * The controls Tab stops on inside `root`, in order. `checkVisibility` drops
 * any that CSS hides; jsdom has no such method, so there every one counts.
 */
export function tabbables(root: HTMLElement): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>(TABBABLE)].filter(
    (el) => el.tabIndex >= 0 && (el.checkVisibility?.({ checkVisibilityCSS: true }) ?? true),
  )
}

/** What has focus in `el`'s own tree. Inside a shadow root (the chat widget)
 *  the page only knows that the host has it. */
export const focused = (el: Node) => (el.getRootNode() as Document | ShadowRoot).activeElement
