import { EmptyState } from '../../../primitives/empty-state'
import { Orb } from '../../../primitives/orb'
import type { StepInspectorProps } from './types'
// Right panel: the selected step in full, and — for a step that is waiting on a
// person — the decision itself. Compact nodes plus this panel is the trade the
// "Normal view" makes: the canvas stays scannable, the detail lives here.
//
// The step arrives as a prop rather than being looked up by id, so this panel
// works for any run, hard-coded or streamed.
//
// The blocks it stacks are shared with StepDetail — see stepParts.tsx. This file
// is the narrow arrangement of them; that one is the wide arrangement.
import { Panel } from '../../../components/panel'
import { IconButton } from '../../../primitives/icon-button'
import { ExpandDiagonalIcon } from '../../../primitives/icons'
import { DecisionForm } from '../decision-form'
import { HowItGotHere } from '../how-it-got-here'
import { PolicyException } from '../policy-exception'
import { Recommendation } from '../recommendation'
import { StepBadges } from '../step-badges'
import { StepDetails } from '../step-details'
import { StepInputsOutputs } from '../step-inputs-outputs'
import { useScrollRegion } from '../../../hooks/useScrollRegion'

/** A side panel for the selected step, with the decision if it waits on a person. */
export function StepInspector({
  className = '',
  step,
  status,
  io,
  decisions,
  busy,
  onClose,
  onExpand,
  onDecide,
  noteRequiredFor,
}: StepInspectorProps) {
  const body = useScrollRegion({ 'aria-label': step?.title })
  if (!step) {
    return (
      <Panel className={className} title="Step details" onClose={onClose}>
        <EmptyState className="flex flex-1 flex-col items-center justify-center gap-2 px-8 text-center">
          <Orb className="ui-orb block size-8 rounded-full opacity-40" aria-hidden />
          <p className="text-ui-sm leading-5 text-ink-soft">
            Select a step on the canvas to see what it produced and what it is waiting on.
          </p>
        </EmptyState>
      </Panel>
    )
  }

  const { detail } = step
  const canDecide = status === 'waiting' && decisions.length > 0

  return (
    <Panel
      className={className}
      title="Step details"
      onClose={onClose}
      /* Expanding is navigation, not a decision, so it belongs up here with the
         other navigation control rather than in the footer — where a fourth
         button beside Approve would read as a fourth answer. The header does not
         scroll either, so it stays reachable in a long step. */
      actions={
        <IconButton onClick={onExpand} aria-label="Open full view" title="Open full view">
          <ExpandDiagonalIcon width={14} height={14} />
        </IconButton>
      }
    >
      <div
        {...body}
        className="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-6 py-5 focus-visible:-outline-offset-2"
      >
        <div className="flex flex-col gap-2.5">
          <StepBadges step={step} status={status} />
          <h2 className="text-section-heading leading-[26px] font-bold tracking-tight text-ink-strong">
            {step.title}
          </h2>
          <p className="text-ui-sm leading-[21px] text-pretty text-ink-soft">{detail.summary}</p>
        </div>

        {/* Before the details: what a step works from is the first thing to
            check its result against. */}
        {io && <StepInputsOutputs io={io} />}
        <StepDetails step={step} />
        {detail.recommendation && <Recommendation rec={detail.recommendation} />}
        {detail.exception && <PolicyException exc={detail.exception} />}
        {detail.trace && <HowItGotHere trace={detail.trace} />}
      </div>

      {canDecide && (
        <div className="border-t border-line px-6 pt-4.5 pb-5">
          <DecisionForm
            key={step.id}
            id="wf-note-panel"
            decisions={decisions}
            busy={busy}
            onDecide={onDecide}
            noteRequiredFor={noteRequiredFor}
          />
        </div>
      )}
    </Panel>
  )
}
