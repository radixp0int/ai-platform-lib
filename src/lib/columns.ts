/*
 * The centred columns pages are laid out in, and every measure the content width
 * "Wide" changes in them, so there is one file to tune. The `wide:` variant is in
 * brand/tokens.css; `useContentWidth` turns it on for the whole document.
 */

/** Add to any centred column: under Wide it loses its cap and keeps 24px margins
 *  (16px on a phone). */
export const wideColumn = 'wide:max-w-none wide:px-6 wide:max-md:px-4'

/** What a page's column starts from: centred, 16px sides on a phone, and ready
 *  for Wide. Add the column's own cap and padding. */
export const centredColumn = `mx-auto w-full max-md:px-4 ${wideColumn}`

/** The column of a page with a title band: PageBand and PageSection share it. */
export const pageContainer = `${centredColumn} max-w-[1180px] px-8`

/** The compact column of a page with a title band, for a short form or flow. It
 *  stays compact under Wide: a line of fields that long is already comfortable. */
export const pageContainerCompact = 'mx-auto w-full max-w-4xl px-8 max-md:px-4'

/** The chat's column, for the thread and the composer docked under it. */
export const threadColumn =
  'mx-auto w-full max-w-3xl px-5 wide:max-w-[1760px] wide:px-7 wide:max-md:px-6'

/** A box to type a question into, before there is anything to read: it grows a
 *  little under Wide, but a line that long stops being comfortable. */
export const wideAsk = 'wide:max-w-[924px]'

/** A chat answer under Wide takes the whole column, for its tables and charts,
 *  while its sentences still stop at a line that can be read. */
export const wideAnswer = 'wide:max-w-none wide:[&_:is(p,li,blockquote,h1,h2,h3,h4)]:max-w-[880px]'

/** A question's bubble under Wide. */
export const wideBubble = 'wide:max-w-[min(78%,720px)]'
