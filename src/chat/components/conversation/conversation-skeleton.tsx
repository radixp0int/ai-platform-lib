import { useUiSize } from '../../../lib/uiSize'
import { Skeleton } from '../../../primitives/skeleton'

/** A question, then an answer, then another pair: the shape of the thread. */
const TURNS = [
  { ask: '46%', lines: ['92%', '84%', '58%'] },
  { ask: '32%', lines: ['88%', '70%'] },
] as const

export type ConversationSkeletonProps = {
  /** What a screen reader hears. Defaults to "Loading the conversation…". */
  label?: string
  className?: string
}

/**
 * Placeholders for a thread on its way: a question bubble on the right, an
 * answer with its avatar on the left, twice over. Sized like the real
 * messages, so the thread does not jump when they arrive.
 *
 * `Conversation` draws it for you while `loading`. It is exported for a host
 * that lays out its own thread.
 */
export function ConversationSkeleton({
  label = 'Loading the conversation…',
  className = '',
}: ConversationSkeletonProps) {
  const compact = useUiSize() === 'compact'
  return (
    // aria-busy is for assistive tech that reads the region as a whole; the
    // sr-only line is what a live region reliably announces.
    <div role="status" aria-busy="true" className={`flex flex-col gap-7 ${className}`}>
      <span className="sr-only">{label}</span>
      {TURNS.map((turn, index) => (
        <div key={index} aria-hidden className="flex flex-col gap-7">
          <div className="flex justify-end">
            <Skeleton
              className={compact ? 'h-9 rounded-control' : 'h-12 rounded-surface'}
              style={{ width: turn.ask }}
            />
          </div>
          <div className={`flex ${compact ? 'gap-2.5' : 'gap-3.5'}`}>
            <Skeleton className={`mt-1 shrink-0 rounded-full ${compact ? 'size-6' : 'size-7'}`} />
            <div className="flex min-w-0 flex-1 flex-col gap-2.5 pt-2">
              {turn.lines.map((width, line) => (
                <Skeleton key={line} className="h-3.5" style={{ width }} />
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
