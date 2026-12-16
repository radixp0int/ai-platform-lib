import { Button } from '../../primitives/button'
import { useCopyConfirmation } from '../../primitives/copy-button/use-copy-confirmation'
import { CheckIcon, ChevronRightIcon, CopyIcon } from '../../primitives/icons'
import type { ErrorDetailsLabels } from './types'

const LABELS: ErrorDetailsLabels = {
  details: 'Error details',
  copy: 'Copy details',
  copied: 'Copied',
}

/** The raw error, folded away: most readers never need it, and whoever they ask does. */
export function ErrorDetails({
  text,
  labels,
}: {
  text: string
  labels?: Partial<ErrorDetailsLabels>
}) {
  const words = { ...LABELS, ...labels }
  const { copied, copy } = useCopyConfirmation(1500)
  const Glyph = copied ? CheckIcon : CopyIcon

  return (
    <details className="group w-full border-t border-line pt-3 text-left">
      <summary className="inline-flex min-h-8 cursor-pointer list-none items-center gap-1.5 text-ui-small font-bold text-ink-soft [&::-webkit-details-marker]:hidden">
        <ChevronRightIcon
          width={14}
          height={14}
          className="transition-transform group-open:rotate-90 motion-reduce:transition-none"
        />
        {words.details}
      </summary>
      <pre className="mt-2 rounded-control bg-tint/6 px-3.5 py-3 font-mono text-ui-compact leading-relaxed break-words whitespace-pre-wrap text-ink">
        {text}
      </pre>
      <Button
        size="sm"
        className="mt-2.5"
        icon={<Glyph width={14} height={14} />}
        onClick={() => copy(text)}
      >
        {copied ? words.copied : words.copy}
      </Button>
      <span role="status" className="sr-only">
        {copied ? words.copied : ''}
      </span>
    </details>
  )
}
