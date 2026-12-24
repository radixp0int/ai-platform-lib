import { useState, type ReactNode } from 'react'
import { useMediaQuery } from '../../hooks/useMediaQuery'
import { pageContainer } from '../../lib/columns'
import { navyFill, onNavy } from '../../lib/navy'
import { ExternalLinkIcon } from '../../primitives/icons'
import { GlassDots, glassBand } from '../../primitives/glass-dots'
import { Link } from '../../primitives/link'
import { Modal } from '../../primitives/modal'
import { Orb } from '../../primitives/orb'
import type { FooterProps } from './types'

const TONES = {
  // Navy in both modes, as the top bar is.
  brand: {
    root: `relative ${onNavy} dark:border-t`,
    name: 'text-white',
    muted: 'text-brand-200',
    text: 'text-brand-100',
    hover: 'hover:text-white focus-visible:outline-white',
    rule: 'border-white/14',
  },
  quiet: {
    root: 'border-t border-line bg-canvas',
    name: 'text-ink-strong',
    muted: 'text-ink-soft',
    text: 'text-ink-soft',
    hover: 'hover:text-ink-strong',
    rule: 'border-line',
  },
}

// A link is a text target with room around it, so a thumb can find it. The
// compact row is 24px, the least WCAG 2.2 allows; the full footer has 28px.
const TARGET =
  '-mx-1.5 inline-flex items-center gap-1 rounded-sm px-1.5 transition-colors cursor-pointer'

/**
 * The foot of a platform page: the small print with its rights line, three or
 * four help and policy links, and the UI's and the API's builds.
 *
 * It is layout and nothing else, like the top bar above it. It holds no copy
 * of its own and no clock: the year, the links and the builds all come from
 * the host, and so does who may see which link. A link can open a dialog in
 * place, so `Support` can open its FAQs without leaving the page.
 *
 * Full, it is two rows: the name and small print with the links, and under a
 * hairline the builds. On a smaller laptop or a tablet it is compact, one row
 * that keeps the mark and leaves the name to the top bar, and keeps the height
 * of the page for the page.
 *
 * The look is the host's: `tone` and `glass` for the surface, `density` for the
 * size, `mark` for the logo, `align` for where the lines sit, `columnClassName`
 * for how wide they run, and `linkUnderline` and `showDivider` for the detail.
 * On `brand` it is the top bar's navy with the page band's glass, so a long
 * page is closed by the colour that opened it. The light stands still under
 * `prefers-reduced-motion`. Dark mode drops to the panel colour with a
 * hairline, as the top bar does.
 */
export function Footer({
  appName,
  homeHref,
  copyright,
  rights = 'All rights reserved.',
  links,
  linksLabel = 'Help and legal',
  externalLabel = 'opens in a new tab',
  builds,
  unavailableLabel = 'unavailable',
  onNavigate,
  tone = 'brand',
  glass = 'corner',
  density = 'auto',
  compactMaxWidth = 1366,
  mark,
  markSize,
  align = 'start',
  columnClassName = pageContainer,
  linkUnderline = 'hover',
  showDivider = true,
  className = '',
  ...rest
}: FooterProps) {
  const t = TONES[tone]
  const narrow = useMediaQuery(`(max-width: ${compactMaxWidth}px)`)
  const compact = density === 'compact' || (density === 'auto' && narrow)
  const flat = tone === 'quiet' || glass === false
  const centred = align === 'center'
  // Wrapped lines centre as well as the line they wrap from.
  const mid = centred ? 'justify-center' : ''

  // The dialog that is, or was last, open, by its link's label, so a link that
  // comes or goes around it does not change which dialog it is. It stays
  // mounted once opened, so the browser has a dialog to close and a trigger to
  // hand focus back to.
  const [active, setActive] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const activeLink = active === null ? undefined : links?.find((link) => link.label === active)
  const modal = activeLink?.modal

  const target = `${TARGET} ${compact ? 'min-h-6' : 'min-h-7'}`
  const underline =
    linkUnderline === 'always'
      ? 'underline underline-offset-3'
      : 'hover:underline hover:underline-offset-3'
  const linkClass = `${target} ${compact ? 'text-xs' : 'text-ui-xs'} ${underline} ${t.text} ${t.hover}`

  const print = (
    <span className={`text-xs ${t.muted}`}>
      {copyright}
      {rights ? ` ${rights}` : null}
    </span>
  )

  const buildList = builds && builds.length > 0 && (
    <dl className={`m-0 flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs ${t.muted} ${mid}`}>
      {builds.map((build) => (
        <div key={build.label} className="flex gap-1.5">
          <dt>{build.label}</dt>
          <dd className={`m-0 font-semibold tabular-nums select-all ${t.name}`}>
            {build.value || (
              <>
                <span aria-hidden="true">—</span>
                <span className="sr-only">{unavailableLabel}</span>
              </>
            )}
          </dd>
        </div>
      ))}
    </dl>
  )

  const nav = links && links.length > 0 && (
    <nav aria-label={linksLabel}>
      <ul className={`m-0 flex list-none flex-wrap gap-x-5 p-0 ${mid}`}>
        {links.map((link) => (
          <li key={link.label}>
            {link.modal ? (
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => {
                  setActive(link.label)
                  setOpen(true)
                }}
                className={linkClass}
              >
                {link.label}
              </button>
            ) : (
              <Link
                variant="plain"
                href={link.href}
                onNavigate={onNavigate}
                target={link.external ? '_blank' : undefined}
                rel={link.external ? 'noopener noreferrer' : undefined}
                className={linkClass}
              >
                {link.label}
                {link.external && (
                  <>
                    {/* The space keeps the spoken name apart: "Docs (opens in a new tab)". */}{' '}
                    <ExternalLinkIcon width={11} height={11} />
                    <span className="sr-only">({externalLabel})</span>
                  </>
                )}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  )

  // The mark's box is square and the same for any logo: a host's svg or img is
  // fitted to it, and the orb fills it. 20px alone in the 24px compact row,
  // where it is the logo; 16px beside the name. `null` draws none.
  const box = markSize ?? (compact ? 20 : 16)
  const logo =
    mark === null ? null : (
      <span
        className="block shrink-0 [&_img]:object-contain [&>*]:size-full"
        style={{ width: box, height: box }}
      >
        {mark ?? <Orb className="block" />}
      </span>
    )
  const name = (
    <>
      {logo}
      <span className={`text-ui font-bold tracking-tight ${t.name}`}>{appName}</span>
    </>
  )
  // The mark, with or without the name, goes home when it is told where home is.
  // Alone it has no words, so the link carries the name for a screen reader.
  const home = (children: ReactNode, gap = '') =>
    homeHref ? (
      <Link
        variant="plain"
        href={homeHref}
        onNavigate={onNavigate}
        aria-label={`${appName}, go to Home`}
        className={`${target} ${gap}`}
      >
        {children}
      </Link>
    ) : (
      <span className={`inline-flex items-center ${gap}`}>{children}</span>
    )

  return (
    <>
      <footer
        data-footer=""
        data-tone={tone}
        data-density={compact ? 'compact' : 'comfortable'}
        data-align={align}
        className={`isolate shrink-0 ${t.root} ${
          tone === 'brand' ? (flat ? navyFill : glassBand) : ''
        } ${className}`}
        {...rest}
      >
        {tone === 'brand' && !flat && <GlassDots reveal={glass} />}
        {compact ? (
          <div
            className={`${columnClassName} flex flex-wrap items-center gap-x-6 gap-y-1 py-2.5 ${
              centred ? 'justify-center text-center' : 'justify-between'
            }`}
          >
            <div className={`flex flex-wrap items-center gap-x-5 gap-y-1 ${mid}`}>
              <span className="flex items-center gap-2.5">
                {logo && home(logo)}
                {print}
              </span>
              {buildList}
            </div>
            {nav}
          </div>
        ) : (
          <div
            className={`${columnClassName} flex flex-col gap-3.5 py-6 ${
              centred ? 'items-center text-center' : ''
            }`}
          >
            <div
              className={`flex flex-wrap items-center gap-x-8 gap-y-3 ${
                centred ? 'flex-col' : 'justify-between'
              }`}
            >
              <div className={`flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 ${mid}`}>
                {home(name, 'gap-2')}
                {print}
              </div>
              {nav}
            </div>
            {buildList && (
              <div
                data-footer-build=""
                className={`flex flex-wrap items-center gap-x-8 gap-y-2 ${
                  showDivider ? `border-t pt-3.5 ${t.rule}` : ''
                } ${centred ? 'w-full justify-center' : ''}`}
              >
                {buildList}
              </div>
            )}
          </div>
        )}
      </footer>
      {/* Beside the footer, not in it: the dialog takes its colours from the page, not from the navy. */}
      {modal && (
        <Modal
          open={open}
          onOpenChange={setOpen}
          title={modal.title ?? activeLink?.label}
          description={modal.description}
          size={modal.size}
          closeLabel={modal.closeLabel}
        >
          {modal.content}
        </Modal>
      )}
    </>
  )
}
