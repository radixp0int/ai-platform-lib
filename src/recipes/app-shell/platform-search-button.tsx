import { useEffect, useState } from 'react'
import { Omnibox } from '../../components/omnibox'
import { TopBarButton } from '../../components/top-bar'
import type { Tenant } from '../../fixtures/platform/tenants'
import { SearchIcon } from '../../primitives/icons'
import { Popover } from '../../primitives/popover'
import { buildPlatformSearchGroups } from './platform-search'

export function PlatformSearchButton({
  tenant,
  base,
  go,
}: {
  tenant: Tenant
  base: string
  go: (href: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const close = () => {
    setOpen(false)
    setQuery('')
  }
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setOpen(true)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
  const groups = buildPlatformSearchGroups({
    tenant,
    base,
    query,
    suggestOnEmpty: true,
    go: (href) => {
      close()
      go(href)
    },
  })
  return (
    <>
      <TopBarButton
        ref={setAnchor}
        aria-label="Search pages"
        title="Search pages (⌘K / Ctrl+K)"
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
        onClose={close}
        label="Search pages"
        width={560}
        align="end"
        className="max-w-[calc(100vw-1rem)]"
      >
        <Omnibox
          autoFocus
          label="Search pages and actions"
          placeholder="Find a page or action…"
          value={query}
          onValueChange={setQuery}
          groups={groups}
          menuPlacement="inline"
          hints={null}
        />
        {groups.length === 0 && (
          <p className="px-3 py-6 text-sm text-ink-soft">
            No pages or actions match “{query.trim()}”.
          </p>
        )}
        <p className="px-3 pt-2 pb-1 text-xs text-ink-soft">
          ↑↓ to move · Enter to open · Esc to close
        </p>
      </Popover>
    </>
  )
}
