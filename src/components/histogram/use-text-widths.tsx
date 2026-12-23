import { useLayoutEffect, useRef, useState } from 'react'

/**
 * How wide each of `texts` draws, in pixels, and the hidden element that
 * measures them, which the chart must render. 0 until measured, and in jsdom,
 * which lays nothing out. The words are generated content, so they are never
 * text on the page.
 */
export function useTextWidths(texts: readonly string[], className: string) {
  const ref = useRef<HTMLSpanElement>(null)
  const [widths, setWidths] = useState<number[]>([])
  // No dependency list: the words, the type and the fonts can all change the widths.
  // It settles at once, as it sets only widths that differ.
  // oxlint-disable-next-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const next = Array.from(ref.current?.children ?? [], (el) => el.getBoundingClientRect().width)
    if (next.join() !== widths.join()) setWidths(next)
  })
  const probe = (
    <span ref={ref} aria-hidden="true" className="invisible absolute size-0 overflow-hidden">
      {texts.map((text, i) => (
        <span
          key={i}
          data-label={text}
          className={`absolute whitespace-nowrap after:content-[attr(data-label)] ${className}`}
        />
      ))}
    </span>
  )
  return [(i: number) => Math.ceil(widths[i] ?? 0), probe] as const
}
