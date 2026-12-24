import { navyFill } from '../../lib/navy'
import { Link } from '../../primitives/link'
import { Orb } from '../../primitives/orb'
import { PinnedPages } from '../pinned-pages'
import { EnvironmentBadge } from './environment-badge'
import { TopBarSearch } from './top-bar-search'
import type { TopBarProps } from './types'

/**
 * The bar across the top of every platform page.
 *
 * Mostly layout: a logo that goes home, and slots. What fills them — the tenant
 * switcher, the notifications, the account menu — are separate components that
 * know nothing about the bar, so a focused flow can swap the tabs for a title
 * and the switcher for a fixed label without the bar having a mode for it.
 *
 * Three things are built in, each off until it is given something:
 * - `environment` names a non-production build beside the logo.
 * - `favorites` draws the user's pinned pages as tabs and the manager for them.
 * - `search` adds a search button and its shortcut.
 *
 * Below `md` the logo folds to its mark. The name goes, the link keeps it as its
 * accessible name, and the environment label stays where it is: a small screen
 * is exactly where someone forgets which build they are in.
 *
 * Solid brand navy in light mode. Dark mode drops to the panel colour with a
 * hairline, because a navy band on a navy canvas reads as a rendering fault.
 */
export function TopBar({
  appName,
  homeHref,
  onNavigate,
  environment,
  leading,
  favorites,
  children,
  search,
  trailing,
  className = '',
}: TopBarProps) {
  return (
    <header
      className={`flex h-15 shrink-0 items-center border-b border-white/10 ${navyFill} pr-3 pl-2.5 text-white max-md:pr-2 max-md:pl-1.5 ${className}`}
    >
      {leading}
      <Link
        variant="plain"
        href={homeHref}
        aria-label={`${appName}, go to Home`}
        onNavigate={onNavigate}
        className="ml-2.5 flex h-11 shrink-0 items-center gap-2.5 rounded-control px-2 transition hover:bg-white/10 max-md:ml-1 max-md:px-2.5"
      >
        <Orb aria-hidden className="ui-orb block size-6 rounded-full" />
        <span className="text-section-heading font-bold tracking-tight max-md:hidden">
          {appName}
        </span>
      </Link>
      {environment && <EnvironmentBadge environment={environment} />}
      {(favorites || children) && (
        <>
          <span aria-hidden className="mx-3 h-6 w-px shrink-0 bg-white/20 max-md:mx-2" />
          {favorites && <PinnedPages {...favorites} />}
          {children}
        </>
      )}
      <span className="min-w-2 flex-1" />
      {search && <TopBarSearch {...search} />}
      {trailing}
    </header>
  )
}
