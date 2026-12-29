import {
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
  Breadcrumbs,
} from '../../../primitives/breadcrumbs'
import { SegmentedControl } from '../../../primitives/segmented-control'
import { GlassDots, glassBand } from '../../../primitives/glass-dots'
import { StageProgress } from '../stage-progress'
import type { RunBandProps } from './types'

// danger-600, not danger-solid: that turns pink in dark mode and washes out the text on it.
const PILL = {
  needs: 'bg-notify/25 text-band-attention',
  failed: 'bg-(--danger-600)/25 text-band-danger',
  running: 'bg-brand-300/20 text-brand-100',
  done: 'bg-white/12 text-brand-100',
}

const COUNTER = {
  needs: 'bg-notify/25 text-band-attention hover:bg-notify/35',
  failed: 'bg-(--danger-600)/25 text-band-danger hover:bg-(--danger-600)/35',
}

/**
 * The slim navy band over one run: the trail, a view toggle and the run's
 * actions, then its title and status, a line of facts, and the stage bar with
 * counters for what needs a look.
 */
export function RunBand({
  className = '',
  crumbs,
  view,
  views,
  onViewChange,
  actions,
  title,
  status,
  facts,
  progress,
  counters = [],
}: RunBandProps) {
  return (
    // Not a banner: the app's top bar is that, and a page has one.
    <header
      role="none"
      className={`relative shrink-0 px-7 pt-3 pb-3.5 text-white max-md:px-4 dark:border-b dark:border-line ${glassBand} ${className}`}
    >
      <GlassDots reveal="waves" />
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 max-md:grid-cols-[1fr_auto]">
        {/* Every step is a link: the page you are on is the run, named by the heading. */}
        <Breadcrumbs tone="inverse" className="min-w-0">
          <BreadcrumbList className="flex-nowrap">
            {crumbs.map((crumb, i) => {
              const last = i === crumbs.length - 1
              return [
                i > 0 && <BreadcrumbSeparator key={`before-${crumb.href}`} />,
                <BreadcrumbItem key={crumb.href} className={last ? undefined : 'shrink-0'}>
                  <BreadcrumbLink href={crumb.href} className={last ? 'truncate' : undefined}>
                    {crumb.label}
                  </BreadcrumbLink>
                </BreadcrumbItem>,
              ]
            })}
          </BreadcrumbList>
        </Breadcrumbs>
        <SegmentedControl
          label="View"
          tone="inverse"
          value={view}
          onValueChange={onViewChange}
          options={views}
          className="justify-self-center max-md:col-start-2 max-md:row-start-1"
        />
        <div className="flex items-center justify-end gap-2 max-md:col-span-2">{actions}</div>
      </div>
      <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <h1 className="m-0 min-w-0 truncate text-display-xs leading-tight font-light tracking-tight max-md:text-lg">
          {title}
        </h1>
        {status && (
          <span
            className={`inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-extrabold ${PILL[status.tone]}`}
          >
            <i aria-hidden className="size-[7px] rounded-full bg-current" />
            {status.label}
          </span>
        )}
      </div>
      {facts != null && <p className="mt-1 text-ui-xs text-brand-100">{facts}</p>}
      {progress && (
        <div className="mt-3 flex flex-wrap items-end gap-x-4 gap-y-2">
          <StageProgress
            label={progress.label}
            tone="inverse"
            names={progress.names}
            segments={progress.segments}
            failed={progress.failed}
            current={progress.current}
            className={
              progress.names
                ? 'w-[min(100%,32rem)] max-lg:w-[min(100%,26rem)]'
                : 'w-[min(100%,24rem)] self-center'
            }
          />
          {progress.caption && (
            <span className="text-ui-xs font-bold text-white">{progress.caption}</span>
          )}
          <span className="flex-1" />
          {counters.map((counter) => (
            <button
              key={counter.label}
              type="button"
              onClick={counter.onClick}
              className={`inline-flex h-6 items-center rounded-full px-2.5 text-xs font-extrabold ${COUNTER[counter.tone]}`}
            >
              {counter.label}
            </button>
          ))}
        </div>
      )}
    </header>
  )
}
