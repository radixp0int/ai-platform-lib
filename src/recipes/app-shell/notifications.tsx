import { useState } from 'react'
import { PageHeader, pageColumn } from '../../components/page-header'
import { TopBarButton } from '../../components/top-bar'
import { BellIcon, CheckIcon, ChevronRightIcon } from '../../primitives/icons'
import { Popover } from '../../primitives/popover'
import { SegmentedControl } from '../../primitives/segmented-control'
import type { PlatformNotification } from './notifications-data'

type NotificationActions = {
  items: PlatformNotification[]
  onRead: (ids: string[]) => void
  go: (href: string) => void
}
const PAGE_SIZE = 4

function NotificationRows({ items, onRead, go }: NotificationActions) {
  return (
    <ul className="flex flex-col gap-1">
      {items.map((item) => (
        <li
          key={item.id}
          className={`flex items-center rounded-control ${item.unread ? 'bg-tint/5' : ''} hover:bg-tint/8`}
        >
          <button
            type="button"
            onClick={() => {
              onRead([item.id])
              go(item.href)
            }}
            className="flex min-h-18 min-w-0 flex-1 items-start gap-3 rounded-control px-3 py-3 text-left"
          >
            <span
              aria-hidden
              className={`mt-1.5 size-2 shrink-0 rounded-full ${item.unread ? 'bg-accent' : 'bg-transparent'}`}
            />
            <span className="min-w-0">
              <span
                className={`block text-sm text-ink-strong ${item.unread ? 'font-bold' : 'font-medium'}`}
              >
                {item.title}
              </span>
              <span className="mt-1 block text-xs text-ink-soft">{item.detail}</span>
              {item.unread && <span className="sr-only">Unread</span>}
            </span>
          </button>
          {item.unread && (
            <button
              type="button"
              aria-label={`Mark ${item.title} as read`}
              title="Mark as read"
              onClick={() => onRead([item.id])}
              className="mr-1 grid size-11 shrink-0 place-items-center rounded-control text-ink-soft hover:bg-tint/8 hover:text-ink-strong"
            >
              <CheckIcon width={16} height={16} />
            </button>
          )}
        </li>
      ))}
    </ul>
  )
}

function MarkAllRead({ items, onRead }: Pick<NotificationActions, 'items' | 'onRead'>) {
  const ids = items.filter((item) => item.unread).map((item) => item.id)
  return (
    <button
      type="button"
      disabled={!ids.length}
      onClick={() => onRead(ids)}
      className="min-h-11 shrink-0 px-2 text-xs font-semibold text-accent-fg hover:underline disabled:opacity-40"
    >
      Mark all as read
    </button>
  )
}

export function NotificationsButton({
  items,
  onRead,
  go,
  allHref,
}: NotificationActions & { allHref: string }) {
  const [open, setOpen] = useState(false)
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const [loaded, setLoaded] = useState(PAGE_SIZE)
  const unread = items.filter((item) => item.unread).length
  const remaining = Math.max(0, items.length - loaded)
  const close = () => {
    setOpen(false)
    setLoaded(PAGE_SIZE)
  }
  const navigate = (href: string) => {
    close()
    go(href)
  }
  return (
    <>
      <TopBarButton
        ref={setAnchor}
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        title="Notifications"
        aria-haspopup="dialog"
        aria-expanded={open}
        active={open}
        onClick={() => (open ? close() : setOpen(true))}
        className="relative"
      >
        <BellIcon width={20} height={20} />
        {unread > 0 && (
          <span
            aria-hidden
            className="absolute top-1 right-1 grid min-w-4 place-items-center rounded-full bg-notify px-1 text-2xs font-bold text-on-notify"
          >
            {unread}
          </span>
        )}
      </TopBarButton>
      <Popover
        anchor={anchor}
        open={open}
        onOpenChange={close}
        label="Notifications"
        width={420}
        align="end"
        className="max-w-[calc(100vw-1rem)]"
      >
        <div className="flex shrink-0 items-center justify-between gap-2 px-3">
          <h2 className="text-sm font-bold text-ink-strong">
            Notifications <span className="font-normal text-ink-soft">{unread} unread</span>
          </h2>
          <MarkAllRead items={items} onRead={onRead} />
        </div>
        <NotificationRows items={items.slice(0, loaded)} onRead={onRead} go={navigate} />
        {items.length === 0 && (
          <p className="px-3 py-6 text-sm text-ink-soft">You’re all caught up.</p>
        )}
        {remaining > 0 && (
          <div className="flex shrink-0 flex-col gap-1.5 px-3 pt-2 pb-1">
            <button
              type="button"
              onClick={() => setLoaded((count) => count + PAGE_SIZE)}
              className="h-11 rounded-control border border-line text-sm font-bold text-ink-strong hover:bg-tint/8"
            >
              Load {Math.min(PAGE_SIZE, remaining)} more
            </button>
            <span role="status" className="text-xs text-ink-soft">
              {Math.min(loaded, items.length)} of {items.length} notifications
            </span>
          </div>
        )}
        <div className="mt-2 shrink-0 border-t border-line px-3 pt-1">
          <button
            type="button"
            onClick={() => navigate(allHref)}
            className="flex h-11 items-center gap-1 text-sm font-bold text-accent-fg hover:underline"
          >
            View all notifications <ChevronRightIcon width={16} height={16} />
          </button>
        </div>
      </Popover>
    </>
  )
}

export function NotificationsPage({ items, onRead, go }: NotificationActions) {
  const [filter, setFilter] = useState('all')
  const shown = filter === 'unread' ? items.filter((item) => item.unread) : items
  return (
    <div className={`${pageColumn} max-w-4xl gap-5`}>
      <PageHeader
        title="Notifications"
        description="Updates and things that need your attention in this tenant."
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          label="Notification filter"
          value={filter}
          onValueChange={setFilter}
          options={[
            { value: 'all', label: 'All' },
            { value: 'unread', label: `Unread (${items.filter((item) => item.unread).length})` },
          ]}
        />
        <MarkAllRead items={items} onRead={onRead} />
      </div>
      <div className="rounded-xl border border-line bg-panel-solid p-2">
        <NotificationRows items={shown} onRead={onRead} go={go} />
        {shown.length === 0 && (
          <p className="px-3 py-8 text-sm text-ink-soft">
            {filter === 'unread'
              ? 'You’re all caught up. No unread notifications.'
              : 'No notifications yet.'}
          </p>
        )}
      </div>
    </div>
  )
}
