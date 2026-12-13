/*
 * The centred columns pages are laid out in, and what the content width "Wide"
 * does to them. The `wide:` variant is in brand/tokens.css; `useContentWidth`
 * turns it on for the whole document.
 */

/** Add to any centred column: under Wide it loses its cap and keeps 12px margins. */
export const wideColumn = 'wide:max-w-none wide:px-3'

/** The column of a page with a title band: PageBand and PageSection share it. */
export const pageContainer = `mx-auto w-full max-w-[1180px] px-8 max-md:px-4 ${wideColumn}`

/** The chat's column, for the thread and the composer docked under it. */
export const threadColumn = 'mx-auto w-full max-w-3xl px-5 wide:max-w-[1760px]'

/** A box to type a question into, before there is anything to read: it grows a
 *  little under Wide, but a line that long stops being comfortable. */
export const wideAsk = 'wide:max-w-[924px]'
