import type { ReactNode } from 'react'
import { SearchIcon } from '../../primitives/icons'
import { Link, type NavigateHandler } from '../../primitives/link'
import { SectionLabel } from '../../primitives/section-label'
import { StatusDot } from '../../primitives/status-dot'

// The few shapes every panel is made of, so the panels of different apps read
// as one menu: a search box, a small heading, and a row.

export type MenuPanelSearchProps = {
  className?: string
  /** Accessible name of the box. */
  label: string
  /** Shown while empty. Defaults to `label`. */
  placeholder?: string
  /** The typed text. */
  value?: string
  /** Called as the reader types. */
  onValueChange?: (value: string) => void
  /**
   * The old name of `onValueChange`.
   * @deprecated Renamed to `onValueChange`. Goes after one release.
   */
  onChange?: (value: string) => void
}

/** The search box at the top of a side menu panel. */
export function MenuPanelSearch({
  className = '',
  label,
  placeholder,
  value,
  onValueChange,
  onChange,
}: MenuPanelSearchProps) {
  return (
    <label
      className={`flex items-center gap-2 rounded-control bg-tint/5 px-2.5 py-2 text-ink-soft focus-within:ring-2 focus-within:ring-accent ${className}`}
    >
      <SearchIcon width={14} height={14} aria-hidden />
      <span className="sr-only">{label}</span>
      <input
        type="search"
        placeholder={placeholder ?? label}
        value={value}
        onChange={(event) => (onValueChange ?? onChange)?.(event.target.value)}
        className="w-full min-w-0 bg-transparent text-sm text-ink outline-none placeholder:text-ink-soft"
      />
    </label>
  )
}

/** A small heading over a group of rows. */
export function MenuPanelLabel({
  className = '',
  children,
}: {
  className?: string
  children: ReactNode
}) {
  return <SectionLabel className={`px-2 pt-4 pb-1.5 ${className}`}>{children}</SectionLabel>
}

export type MenuPanelRowProps = {
  className?: string
  /** The row's title. */
  name: ReactNode
  /** A second line under the name. */
  sub?: ReactNode
  /** The count at the end of the row. */
  count?: ReactNode
  /** The colour of the dot before the name, as a class: `bg-notify`. */
  dot?: string
  /** What goes before the name, in place of a dot: a checkbox, say. */
  leading?: ReactNode
  /** The row is the page you are on. */
  current?: boolean
  /** Where the row goes. */
  href?: string
  /** Called when the row is chosen, for a row that is not a link. */
  onSelect?: () => void
  /** Takes the click on `href`, so a client-side router can handle it. */
  onNavigate?: NavigateHandler
}

// Every row is the same 8px pill for hover, current and focus. The focus ring
// is drawn inside the row: a row spans its panel's scroll area, which would
// cut off a ring drawn outside it.
const row =
  'flex w-full min-w-0 items-center gap-2 rounded-[8px] px-2 py-1.5 text-left text-sm transition focus-visible:-outline-offset-2'
const on = 'bg-chip font-bold text-chip-fg'
const off = 'text-ink hover:bg-tint/5'

/** One row: a dot or a control, a name, and what is worth a glance beside it. */
export function MenuPanelRow({
  className = '',
  name,
  sub,
  count,
  dot,
  leading,
  current = false,
  href,
  onSelect,
  onNavigate,
}: MenuPanelRowProps) {
  const classes = `${row} ${sub ? 'min-h-11' : 'min-h-9'} ${current ? on : off} ${className}`
  const body = (
    <>
      {leading ?? (dot && <StatusDot className={`size-2 shrink-0 ${dot}`} />)}
      <span className="flex min-w-0 flex-1 flex-col leading-tight">
        <span className="truncate">{name}</span>
        {sub && <span className="truncate text-xs font-normal text-ink-soft">{sub}</span>}
      </span>
      {count !== undefined && (
        <span className={`shrink-0 text-xs tabular-nums ${current ? '' : 'text-ink-soft'}`}>
          {count}
        </span>
      )}
    </>
  )
  return href ? (
    <Link
      variant="plain"
      href={href}
      aria-current={current ? 'page' : undefined}
      onNavigate={onNavigate}
      onClick={onSelect}
      className={classes}
    >
      {body}
    </Link>
  ) : (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={current || undefined}
      className={classes}
    >
      {body}
    </button>
  )
}
