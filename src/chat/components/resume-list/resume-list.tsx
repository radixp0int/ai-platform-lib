import { useId } from 'react'
import { Link } from '../../../primitives/link'
import { SectionLabel } from '../../../primitives/section-label'
import { AssistantAvatar } from '../assistant-avatar'
import type { ResumeListProps } from './types'

/** The latest chats under a heading, each a link that opens it again. */
export function ResumeList({
  items,
  heading = 'Pick up where you left off',
  icon = () => <AssistantAvatar size={28} />,
}: ResumeListProps) {
  const id = useId()
  return (
    <section aria-labelledby={id}>
      <SectionLabel id={id} as="h2" size="sm" className="mb-1">
        {heading}
      </SectionLabel>
      <ul>
        {items.map((item) => (
          <li key={item.id}>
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
