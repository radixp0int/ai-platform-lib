import { useEffect, useState } from 'react'
import { TopBarButton } from '../../components/top-bar'
import { StarIcon, XIcon } from '../../primitives/icons'
import { Link } from '../../primitives/link'
import { Popover } from '../../primitives/popover'

type Favorite = { href: string; label: string }
const LIMIT = 2

function readFavorites(key: string, base: string): Favorite[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (!Array.isArray(stored)) return []
    return stored
      .filter(
        (item): item is Favorite =>
          item &&
          typeof item.href === 'string' &&
          typeof item.label === 'string' &&
          (item.href.startsWith(`${base}/`) || item.href === '/tenants'),
      )
      .filter((item, index, all) => all.findIndex((other) => other.href === item.href) === index)
      .slice(0, LIMIT)
  } catch {
    return []
  }
}

/** Keyed by tenant in the shell so loading a tenant never writes another tenant's favorites. */
export function FavoritePages({ tenantId, current }: { tenantId: string; current: Favorite }) {
  const storageKey = `ai-platform:favorite-pages:${tenantId}`
  const [favorites, setFavorites] = useState(() => readFavorites(storageKey, `/t/${tenantId}`))
  const [open, setOpen] = useState(false)
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const saved = favorites.some((page) => page.href === current.href)
  const full = favorites.length === LIMIT && !saved
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(favorites))
    } catch {
      // Favorites still work for this session if storage is unavailable.
    }
  }, [favorites, storageKey])
  useEffect(() => setOpen(false), [current.href])
  const remove = (href: string) =>
    setFavorites((items) => items.filter((item) => item.href !== href))

  return (
    <div className="flex min-w-0 shrink-0 items-center self-stretch">
      {favorites.length > 0 && (
        <nav
          aria-label="Favorite pages"
          className="hidden min-w-0 items-stretch self-stretch lg:flex"
        >
          {favorites.map((page) => (
            <Link
              key={page.href}
              variant="plain"
              href={page.href}
              title={page.label}
              aria-current={page.href === current.href ? 'page' : undefined}
              className={`flex min-w-0 max-w-36 items-center gap-2 px-3 text-sm font-semibold transition hover:bg-white/10 ${
                page.href === current.href
                  ? 'text-white shadow-[inset_0_-3px_0_currentColor]'
                  : 'text-brand-200'
              }`}
            >
              <StarIcon width={13} height={13} fill="currentColor" className="shrink-0" />
              <span className="truncate">{page.label}</span>
            </Link>
          ))}
        </nav>
      )}
      <TopBarButton
        ref={setAnchor}
        aria-label="Favorite pages"
        title="Favorite pages (up to two)"
        aria-haspopup="dialog"
        aria-expanded={open}
        active={open}
        onClick={() => setOpen((value) => !value)}
      >
        <StarIcon width={20} height={20} fill={saved ? 'currentColor' : 'none'} />
      </TopBarButton>
      <Popover
        anchor={anchor}
        open={open}
        onClose={() => setOpen(false)}
        label="Favorite pages"
        width={340}
        className="max-w-[calc(100vw-1rem)]"
      >
        <div className="px-3 pt-2 pb-3">
          <h2 className="text-sm font-bold text-ink-strong">
            Favorite pages{' '}
            <span className="font-normal text-ink-soft">
              {favorites.length} / {LIMIT}
            </span>
          </h2>
          <p className="mt-1 text-xs text-ink-soft">
            Add up to two pages to switch between them quickly.
          </p>
        </div>
        <button
          type="button"
          disabled={full}
          aria-pressed={saved}
          onClick={() =>
            saved
              ? remove(current.href)
              : setFavorites((items) => [...items, current].slice(0, LIMIT))
          }
          className="flex min-h-11 items-center gap-2 rounded-control bg-tint/5 px-3 text-left text-sm font-semibold text-ink-strong hover:bg-tint/8 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <StarIcon
            width={16}
            height={16}
            fill={saved ? 'currentColor' : 'none'}
            className="shrink-0"
          />
          <span className="truncate">
            {saved ? 'Remove' : 'Add'} {current.label}
          </span>
        </button>
        {full && (
          <p className="px-3 pt-2 text-xs text-ink-soft">
            Both slots are full. Remove a favorite to add this page.
          </p>
        )}
        {favorites.length > 0 ? (
          <ul className="mt-2 border-t border-line pt-2">
            {favorites.map((page) => (
              <li key={page.href} className="flex items-center rounded-control hover:bg-tint/5">
                <Link
                  variant="plain"
                  href={page.href}
                  onClick={() => setOpen(false)}
                  aria-current={page.href === current.href ? 'page' : undefined}
                  className="flex min-h-11 min-w-0 flex-1 items-center gap-2 px-3 text-sm font-semibold text-ink-strong"
                >
                  <StarIcon
                    width={14}
                    height={14}
                    fill="currentColor"
                    className="shrink-0 text-accent-fg"
                  />
                  <span className="truncate">{page.label}</span>
                </Link>
                <button
                  type="button"
                  aria-label={`Remove ${page.label} from favorites`}
                  onClick={() => remove(page.href)}
                  className="grid size-11 shrink-0 place-items-center rounded-control text-ink-soft hover:bg-tint/8"
                >
                  <XIcon width={16} height={16} />
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-3 py-4 text-sm text-ink-soft">No favorites yet.</p>
        )}
      </Popover>
    </div>
  )
}
