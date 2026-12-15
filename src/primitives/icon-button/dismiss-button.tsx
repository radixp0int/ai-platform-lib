import { XIcon } from '../icons'
import { IconButton } from './icon-button'
import type { IconButtonProps } from './types'

export type DismissButtonProps = Omit<
  IconButtonProps,
  'children' | 'aria-label' | 'title' | 'size'
> & {
  /** The spoken name of the button, and its tooltip: `Dismiss`, `Dismiss saved notice`. */
  label: string
}

/**
 * The × that closes a notice. One place for what `Alert`, `Notice` and
 * `PlatformBanner` each had: a 32px ghost button whose name is also its
 * tooltip, so a pointer user and a screen reader get the same word.
 */
export function DismissButton({ label, ...rest }: DismissButtonProps) {
  return (
    <IconButton size="sm" aria-label={label} title={label} {...rest}>
      <XIcon width={13} height={13} />
    </IconButton>
  )
}
