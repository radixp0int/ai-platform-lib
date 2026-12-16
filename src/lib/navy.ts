/*
 * The navy a page's bars and bands wear, so the rule is written once: navy in
 * light mode, the panel colour in dark mode, with white text. The top bar, the
 * page band, the chat's thread header and the footer share it.
 */

/** The flat fill. A band with glass puts `glassBand` here instead. */
export const navyFill = 'bg-brand-900 dark:bg-panel-solid'

/** White text on it, with the on-brand token to match, and the hairline colour
 *  for the border dark mode adds: put `dark:border-t` or `dark:border-b` beside it. */
export const onNavy = 'text-white [--on-brand-solid:#ffffff] dark:border-line'
