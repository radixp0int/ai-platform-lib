import { withDefaults } from '../../lib/withDefaults'
import { useId, useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from '../../primitives/icons'
import { Button } from '../../primitives/button'
import { Select } from '../../primitives/select'
import { pageWindow } from './pageWindow'
import type { PaginationLabels, PaginationProps } from './types'

const DEFAULT_LABELS: PaginationLabels = {
  label: 'Pagination',
  rows: 'Rows',
  previous: 'Previous',
  next: 'Next',
  range: (from, to, total) =>
    `${from.toLocaleString()}–${to.toLocaleString()} of ${total.toLocaleString()}`,
  page: (n) => `Page ${n.toLocaleString()}`,
}

const DEFAULT_SIZES = [10, 25, 50]

/**
 * The table footer: rows-per-page, a plain-language range readout, and the
 * numbered rail.
 *
 * Controlled and inert — it fetches nothing and holds no page of its own. It
 * is deliberately usable without a `Page` object, taking the four numbers it
 * needs directly, so a caller with a different envelope is not forced through
 * an adapter first.
 *
 * The readout is not decoration. "Next" alone leaves someone with no idea
 * whether they are near the end of ten rows or ten thousand, and it is the
 * part people actually read before deciding to filter instead of page.
 *
 * Two groups that wrap as wholes — rows + readout, and the controls — so a
 * narrow footer never strands "Next" on a line of its own. The footer is its
 * own size container: below 28rem, too narrow for the rail and both buttons
 * on one line, the numbered rail steps aside (what `compact` does on
 * purpose), since the readout and Prev/Next still carry the meaning.
 *
 * A Previous or Next that has focus when its press reaches the end stays focusable, marked
 * `aria-disabled`, until focus leaves: `disabled` would drop focus to the page.
 *
 * `busy` dims rather than unmounts. Replacing the footer with a spinner while
 * a page loads makes the control you just clicked vanish from under the
 * pointer, and the layout jump costs more than the stale numbers do.
 */
export function Pagination({
  page,
  size,
  totalElements,
  totalPages,
  offset,
  elements,
  sizeOptions = DEFAULT_SIZES,
  onPageChange,
  onSizeChange,
  compact = false,
  busy = false,
  boundaryCount,
  siblingCount,
  labels,
  className = '',
  ...rest
}: PaginationProps) {
  const t = withDefaults(DEFAULT_LABELS, labels)
  const sizeId = useId()
  const [held, setHeld] = useState<'previous' | 'next'>()

  const from = offset ?? (page - 1) * size + 1
  const onThisPage = elements ?? Math.min(size, Math.max(0, totalElements - from + 1))
  const to = Math.max(from - 1, from + onThisPage - 1)

  const slots = compact ? [] : pageWindow(page, totalPages, { boundaryCount, siblingCount })
  const atStart = page <= 1
  const atEnd = page >= totalPages

  const end = (side: 'previous' | 'next', off: boolean, to: number) => ({
    disabled: off && held !== side,
    'aria-disabled': (off && held === side) || undefined,
    onFocus: () => setHeld(side),
    onBlur: () => setHeld(undefined),
    onClick: off ? undefined : () => onPageChange(to),
    className: 'aria-disabled:pointer-events-none aria-disabled:opacity-40',
  })

  return (
    <nav
      aria-label={t.label}
      className={[
        '@container border-t border-line px-4 py-2.5 transition-opacity',
        busy ? 'pointer-events-none opacity-60' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-2">
          {onSizeChange && (
            <span className="inline-flex items-center gap-2">
              <label htmlFor={sizeId} className="text-ui-xs whitespace-nowrap text-ink-soft">
                {t.rows}
              </label>
              <Select
                id={sizeId}
                size="sm"
                value={size}
                onValueChange={(next) => onSizeChange(Number(next))}
                // A size in use but not offered is listed too, so the control is never blank.
                options={(sizeOptions.includes(size)
                  ? sizeOptions
                  : [...sizeOptions, size].sort((a, b) => a - b)
                ).map((n) => ({ value: n, label: String(n) }))}
              />
            </span>
          )}

          <span className="text-ui-xs whitespace-nowrap text-ink-soft tabular-nums">
            {totalElements > 0 && from <= totalElements ? t.range(from, to, totalElements) : ''}
          </span>
        </div>

        <div className="ml-auto flex items-center gap-2">
          <Button
            size="sm"
            icon={<ChevronLeftIcon width={13} height={13} />}
            {...end('previous', atStart, page - 1)}
          >
            {t.previous}
          </Button>

          {slots.length > 0 && (
            <div className="flex items-center gap-0.5 @max-[28rem]:hidden">
              {slots.map((slot, i) =>
                slot === 'gap' ? (
                  <span
                    key={`gap-${i}`}
                    aria-hidden="true"
                    className="min-w-5 text-center text-ui-sm text-ink-soft"
                  >
                    …
                  </span>
                ) : (
                  <button
                    key={slot}
                    type="button"
                    aria-label={t.page(slot)}
                    aria-current={slot === page ? 'page' : undefined}
                    onClick={() => onPageChange(slot)}
                    className={[
                      'h-8 min-w-8 rounded-control px-2 text-ui-sm transition tabular-nums',
                      slot === page
                        ? 'bg-brand-solid font-extrabold text-on-brand-solid'
                        : 'font-bold text-ink hover:bg-tint/8',
                    ].join(' ')}
                  >
                    {slot.toLocaleString()}
                  </button>
                ),
              )}
            </div>
          )}

          <Button
            size="sm"
            trailingIcon={<ChevronRightIcon width={13} height={13} />}
            {...end('next', atEnd, page + 1)}
          >
            {t.next}
          </Button>
        </div>
      </div>
    </nav>
  )
}
