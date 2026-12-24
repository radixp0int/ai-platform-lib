import { Alert } from '../../../primitives/alert'
import { ButtonLink } from '../../../primitives/button'
import { ArrowRightIcon } from '../../../primitives/icons'
import { StageProgress } from '../stage-progress'
import type { LiveRunStripProps } from './types'

/** The run a workflow has going, as a status strip: where it stands and the ways into it. */
export function LiveRunStrip({
  className = '',
  subject,
  line,
  segments,
  stageLabel,
  needsYou = false,
  reviewHref,
  detailsHref,
  liveHref,
}: LiveRunStripProps) {
  return (
    <Alert
      className={className}
      variant="bar"
      tone={needsYou ? 'warning' : 'info'}
      icon={false}
      role="region"
      aria-label="Live run"
      title={`Live run · ${subject}`}
    >
      <span className="mt-1.5 flex flex-wrap items-center gap-x-5 gap-y-2.5">
        <span className="flex min-w-[14rem] flex-1 flex-col gap-1.5">
          <StageProgress
            label={stageLabel}
            segments={segments}
            current={needsYou ? 'waiting' : 'running'}
            className="w-44"
          />
          <span className="text-ui-xs">{line}</span>
        </span>
        {needsYou && reviewHref && (
          <ButtonLink variant="primary" size="sm" href={reviewHref}>
            Review
          </ButtonLink>
        )}
        <ButtonLink variant="secondary" size="sm" href={detailsHref}>
          Run details
        </ButtonLink>
        <ButtonLink variant="ghost" size="sm" href={liveHref}>
          Open live run
          <ArrowRightIcon width={13} height={13} />
        </ButtonLink>
      </span>
    </Alert>
  )
}
