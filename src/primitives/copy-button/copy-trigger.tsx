import { CheckIcon, CopyIcon } from '../icons'
import { IconButton } from '../icon-button'
import type { IconButtonProps } from '../icon-button'

type CopyTriggerProps = Omit<IconButtonProps, 'children'> & {
  copied: boolean
  label: string
  copiedLabel: string
  iconSize: number
}

/**
 * The button `CopyButton` and `CopyMenuButton` share. The glyph swap is
 * invisible to a screen reader, so the confirmation is spoken as well as drawn.
 */
export function CopyTrigger({ copied, label, copiedLabel, iconSize, ...rest }: CopyTriggerProps) {
  return (
    <>
      <IconButton
        {...rest}
        aria-label={copied ? copiedLabel : label}
        title={copied ? copiedLabel : label}
      >
        {copied ? (
          <CheckIcon width={iconSize} height={iconSize} className="text-success-fg" />
        ) : (
          <CopyIcon width={iconSize} height={iconSize} />
        )}
      </IconButton>
      {/* The whole confirmation, for anyone not watching the glyph. */}
      <span role="status" aria-live="polite" className="sr-only">
        {copied ? copiedLabel : ''}
      </span>
    </>
  )
}
