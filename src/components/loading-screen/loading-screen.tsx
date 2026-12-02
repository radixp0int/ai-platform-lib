import { useEffect, useRef, type CSSProperties } from 'react'
import { useAfterDelay } from '../../hooks/useAfterDelay'
import { PageBand } from '../page-header'
import type { LoadingScreenProps } from './types'

function Bar({
  width,
  height,
  className = '',
}: {
  width: CSSProperties['width']
  height: number
  className?: string
}) {
  return (
    <span
      className={`block shrink-0 rounded-md bg-tint/10 dark:bg-white/7 ${className}`}
      style={{ width, height }}
    />
  )
}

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

const LINES = ['72%', '58%', '66%']

/** A plain page: two cards side by side and one wide. Still, with no shimmer, and hidden from assistive tech. */
function Skeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(320px,100%),1fr))] gap-4">
        {[0, 1].map((i) => (
          <Card key={i} height={168}>
            <Bar width="34%" height={14} />
            {LINES.map((width, line) => (
              <Bar key={line} width={width} height={10} className="mt-4" />
            ))}
          </Card>
        ))}
      </div>
      <Card height={200}>
        <Bar width="26%" height={14} />
        <Bar width="100%" height={96} className="mt-5" />
        <Bar width="56%" height={10} className="mt-4" />
      </Card>
    </div>
  )
}

/**
 * A generic loading screen, for anything that is still on its way into the
 * host's content area: a micro-frontend, a lazily loaded route or section. It
 * knows nothing about what it stands in for. The host's shell is already
 * there, so nothing around it changes; this is a glass band with a status line
 * ("Loading Insights…"), and a plain skeleton under it. The pool of light
 * sweeps across the band every 3.2 s and the dots pulse twice as fast as on a
 * settled page, so there is no spinner.
 *
 * Use it as the `fallback` of a `Suspense` around a `lazy` import, or of a
 * remote that the host loads at run time. It waits `delay` ms (300 by default)
 * before it draws anything, so a quick load never flashes it, and marks itself
 * and the nearest `main` landmark `aria-busy`. Under `prefers-reduced-motion`
 * the pool and the dots stand still and the words are the same.
 */
export function LoadingScreen({
  name,
  breadcrumbs,
  label = name ? `Loading ${name}…` : 'Getting things ready…',
  delay = 300,
  bandHeight,
  withActions = false,
  children,
  className = '',
}: LoadingScreenProps) {
  const shown = useAfterDelay(delay)
  const root = useRef<HTMLDivElement>(null)

  // The host is busy from the moment the content suspends, not from when this draws.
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
          title={name ?? 'Loading'}
          breadcrumbs={breadcrumbs}
          description={<span role="status">{label}</span>}
          style={bandHeight ? { minHeight: bandHeight } : undefined}
          actions={
            withActions ? (
              <span
                aria-hidden="true"
                className="block h-9 w-24 rounded-control border border-white/14 bg-white/8"
              />
            ) : undefined
          }
        >
          {children === undefined ? <Skeleton /> : children}
        </PageBand>
      )}
    </div>
  )
}
