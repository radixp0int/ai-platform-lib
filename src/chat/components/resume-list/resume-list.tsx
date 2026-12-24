import { useId, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { Link } from '../../../primitives/link'
import { SectionLabel } from '../../../primitives/section-label'
import { AssistantAvatar } from '../assistant-avatar'
import type { ResumeListProps } from './types'

/** How many of the list's rows fit whole in the box. All of them unless `on`. */
function useWholeRows(box: RefObject<HTMLElement | null>, on: boolean, count: number) {
  const [rows, setRows] = useState(count)
  useLayoutEffect(() => {
    const el = box.current
    if (!on || !el) return
    const measure = () => {
      const items = [...el.querySelectorAll<HTMLElement>(':scope > ul > li')]
      const cut = items.findIndex((li) => li.offsetTop + li.offsetHeight > el.clientHeight)
      setRows(cut < 0 ? items.length : cut)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return
    // The box changes with the window, the list with its words and its font.
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    const list = el.querySelector(':scope > ul')
    if (list) observer.observe(list)
    return () => observer.disconnect()
  }, [box, on, count])
  return on ? Math.min(rows, count) : count
}

/** The latest chats under a heading, each a link that opens it again. */
export function ResumeList({
  className = '',
  items,
  heading = 'Pick up where you left off',
  icon = () => <AssistantAvatar size={28} />,
  fit = false,
}: ResumeListProps) {
  const id = useId()
  const box = useRef<HTMLElement>(null)
  const shown = useWholeRows(box, fit, items.length)
  return (
    <section
      ref={box}
      aria-labelledby={id}
      // Rows that don't fit keep their place, so they can be measured, and are
      // invisible: out of sight, out of the tab order and unread.
      // Clipped top and bottom only: the avatars' glow reaches past the sides.
      className={`${
        fit
          ? `relative flex min-h-0 flex-1 basis-0 flex-col overflow-y-clip ${shown === 0 ? 'invisible' : ''}`
          : undefined
      } ${className}`}
    >
      <SectionLabel
        id={id}
        as="h2"
        size="sm"
        className={fit ? 'mb-1 shrink-0 pt-7 [@media(max-height:760px)]:pt-4' : 'mb-1'}
      >
        {heading}
      </SectionLabel>
      <ul className={fit ? 'shrink-0' : undefined}>
        {items.map((item, i) => (
          <li key={item.id} className={i < shown ? undefined : 'invisible'}>
            <Link
              variant="plain"
              href={item.href}
              className="flex min-h-14 items-center gap-3.5 border-b border-line px-1 py-2.5 text-ink transition hover:bg-tint/5"
            >
              {icon(item)}
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <b className="truncate text-sm font-bold text-ink-strong">{item.title}</b>
                {item.sub && <small className="truncate text-xs text-ink-soft">{item.sub}</small>}
              </span>
              {item.when && (
                <span className="text-xs whitespace-nowrap text-ink-soft">{item.when}</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
