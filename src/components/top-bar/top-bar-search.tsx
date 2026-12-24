import { useEffect, useMemo, useState } from 'react'
import { matchesShortcut, parseShortcut, shortcutAria, shortcutLabel } from '../../lib/keyLabels'
import { SearchIcon } from '../../primitives/icons'
import { Popover } from '../../primitives/popover'
import { Omnibox } from '../omnibox'
import { TopBarButton } from './top-bar-button'
import type { TopBarSearchProps } from './types'

/**
 * The bar's search: an icon button that opens a panel with one search field and
 * its suggestions, and a shortcut that opens it from anywhere.
 *
 * The host owns the query and the results — what is searchable is the product's
 * business, not the bar's — so this is the button, the panel and the keys.
 */
export function TopBarSearch({
  query,
  onQueryChange,
  groups,
  onClose,
  label = 'Search pages',
  placeholder = 'Find a page or action…',
  empty = (typed) => `No pages or actions match “${typed}”.`,
  shortcut = 'mod+k',
}: TopBarSearchProps) {
  const [open, setOpen] = useState(false)
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const keys = useMemo(() => (shortcut ? parseShortcut(shortcut) : null), [shortcut])
  const close = () => {
    setOpen(false)
    onQueryChange('')
    onClose?.()
  }
  // A pick closes the panel first, so the host's handler moves on from a closed one.
  const picking = groups.map((group) => ({
    ...group,
    items: group.items.map((item) => ({
      ...item,
      onSelect: () => {
        close()
        item.onSelect()
      },
    })),
  }))
  useEffect(() => {
    if (!keys) return
    const onKey = (event: KeyboardEvent) => {
      if (!matchesShortcut(event, keys)) return
      event.preventDefault()
      setOpen(true)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [keys])

  return (
    <>
      <TopBarButton
        ref={setAnchor}
        aria-label={label}
        aria-keyshortcuts={shortcut ? shortcutAria(shortcut) : undefined}
        title={shortcut ? `${label} (${shortcutLabel(shortcut)})` : label}
        aria-haspopup="dialog"
        aria-expanded={open}
        active={open}
        onClick={() => (open ? close() : setOpen(true))}
      >
        <SearchIcon width={20} height={20} />
      </TopBarButton>
      <Popover
        anchor={anchor}
        open={open}
        onOpenChange={close}
        label={label}
        width={560}
        align="end"
        className="max-w-[calc(100vw-1rem)]"
      >
        <Omnibox
          autoFocus
          label={`${label} and actions`}
          placeholder={placeholder}
          value={query}
          onValueChange={onQueryChange}
          groups={picking}
          menuPlacement="inline"
          hints={null}
        />
        {groups.length === 0 && (
          <p className="px-3 py-6 text-sm text-ink-soft">{empty(query.trim())}</p>
        )}
        <p className="px-3 pt-2 pb-1 text-xs text-ink-soft">
          ↑↓ to move · Enter to open · Esc to close
        </p>
      </Popover>
    </>
  )
}
