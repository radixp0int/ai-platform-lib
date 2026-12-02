import { useEffect, useRef, type CSSProperties } from 'react'
import { useAfterDelay } from '../../hooks/useAfterDelay'
import { PageBand } from '../page-header'
import type { PageLoadingProps } from './types'

function Bar({ width, height, round = false, className = '' }: Size & { className?: string }) {
  return (
    <span
      className={`block shrink-0 bg-tint/10 dark:bg-white/7 ${round ? 'rounded-full' : 'rounded-md'} ${className}`}
      style={{ width, height }}
    />
  )
}
type Size = { width: CSSProperties['width']; height: number; round?: boolean }

function Card({
  height,
  className = '',
  children,
}: React.PropsWithChildren<{ height: number; className?: string }>) {
  return (
    <div
      style={{ height }}
      className={`flex min-w-0 flex-col rounded-[14px] border border-line bg-panel-solid p-5 ${className}`}
    >
      {children}
    </div>
  )
}

const STATS = [
  ['44%', '58%', '34%'],
  ['52%', '48%', '40%'],
  ['38%', '62%', '30%'],
  ['48%', '54%', '36%'],
]
const LIST = ['68%', '54%', '72%', '46%', '60%']

/** The page's own layout, drawn quietly: still, with no shimmer, and hidden from assistive tech. */
function Skeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(220px,100%),1fr))] gap-4">
        {STATS.map(([label, value, note], i) => (
          <Card key={i} height={116}>
            <Bar width={label} height={12} />
            <Bar width={value} height={28} className="mt-4" />
            <Bar width={note} height={10} className="mt-3.5" />
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(320px,100%),1fr))] gap-4">
        <Card height={236}>
          <Bar width="30%" height={14} />
          <Bar width="100%" height={132} className="mt-5" />
          <Bar width="60%" height={10} className="mt-4" />
        </Card>
        <Card height={236}>
          <Bar width="42%" height={14} />
          {LIST.map((width, i) => (
            <div key={i} className="mt-3.5 flex items-center gap-3">
              <Bar width={12} height={12} round />
              <Bar width={width} height={10} />
            </div>
          ))}
        </Card>
      </div>
      <Card height={120}>
        <Bar width="24%" height={14} />
        <Bar width="100%" height={10} className="mt-[22px]" />
        <Bar width="82%" height={10} className="mt-3" />
      </Card>
    </div>
  )
}

/**
 * What to show while a page, a route or a section loads lazily: the fallback of
 * a `Suspense`. The shell around it is already there, so nothing about it
 * changes; this is the page's own band, still carrying its trail and its title,
 * with a status line ("Loading Insights…") and the glass at work. The pool of
 * light sweeps across the band every 3.2 s and the dots pulse twice as fast as
 * on a settled page, so there is no spinner. Under the band, quiet skeleton
 * cards in the page's own layout.
 *
 * It waits `delay` ms (200 by default) before it draws anything, and marks
 * itself and the nearest `main` landmark `aria-busy`. Under
 * `prefers-reduced-motion` the pool and the dots stand still and the words are
 * the same.
 */
export function PageLoading({
  title,
  breadcrumbs,
  label = `Loading ${title}…`,
  delay = 200,
  bandHeight = 265,
  withActions = true,
  children,
  className = '',
}: PageLoadingProps) {
  const shown = useAfterDelay(delay)
  const root = useRef<HTMLDivElement>(null)

  // The page is busy from the moment it suspends, not from when this draws.
  useEffect(() => {
    const main = root.current?.closest('main, [role="main"]')
    if (!main || main.hasAttribute('aria-busy')) return
    main.setAttribute('aria-busy', 'true')
    return () => main.removeAttribute('aria-busy')
  }, [])

  return (
    <div ref={root} aria-busy="true" className={`@container min-h-full bg-canvas ${className}`}>
      {shown && (
        <PageBand
          glass="loading"
          style={{ minHeight: bandHeight }}
          title={title}
          breadcrumbs={breadcrumbs}
          description={<span role="status">{label}</span>}
          actions={
            withActions ? (
              <span
                aria-hidden="true"
                className="block h-9 w-24 rounded-control border border-white/14 bg-white/8"
              />
            ) : undefined
          }
        >
          {children ?? <Skeleton />}
        </PageBand>
      )}
    </div>
  )
}
