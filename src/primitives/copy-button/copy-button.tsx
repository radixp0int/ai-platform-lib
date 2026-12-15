import { CopyTrigger } from './copy-trigger'
import { useCopyConfirmation } from './use-copy-confirmation'
import type { CopyButtonProps } from './types'

/**
 * Copy-to-clipboard with its own confirmation.
 *
 * Extracted because three surfaces wanted it and two had drifted. To offer a
 * choice of what to copy, use `CopyMenuButton`.
 */
export function CopyButton({
  text,
  label = 'Copy',
  copiedLabel = 'Copied',
  holdMs = 1500,
  iconSize = 15,
  size = 'md',
  shape = 'rounded',
  onCopied,
  ...rest
}: CopyButtonProps) {
  const { copied, copy } = useCopyConfirmation(holdMs)

  return (
    <CopyTrigger
      {...rest}
      size={size}
      shape={shape}
      copied={copied}
      label={label}
      copiedLabel={copiedLabel}
      iconSize={iconSize}
      onClick={() => {
        copy(text)
        onCopied?.(text)
      }}
    />
  )
}
