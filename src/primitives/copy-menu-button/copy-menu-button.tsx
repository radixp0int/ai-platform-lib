import { useCallback, useState } from 'react'
import { CopyTrigger } from '../copy-button/copy-trigger'
import { useCopyConfirmation } from '../copy-button/use-copy-confirmation'
import { Menu, MenuItem } from '../menu'
import { Popover } from '../popover'
import type { CopyMenuButtonProps } from './types'

/**
 * A copy button for when there is more than one thing to copy: it opens a menu
 * of them, and confirms the same way `CopyButton` does.
 */
export function CopyMenuButton({
  choices,
  label = 'Copy',
  copiedLabel = 'Copied',
  holdMs = 1500,
  iconSize = 15,
  size = 'md',
  shape = 'rounded',
  menuAlign = 'start',
  menuWidth = 220,
  onCopied,
  ...rest
}: CopyMenuButtonProps) {
  const { copied, copy } = useCopyConfirmation(holdMs)
  const [open, setOpen] = useState(false)
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const close = useCallback(() => setOpen(false), [])

  return (
    <>
      <CopyTrigger
        {...rest}
        ref={setAnchor}
        size={size}
        shape={shape}
        copied={copied}
        label={label}
        copiedLabel={copiedLabel}
        iconSize={iconSize}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      />
      <Popover
        anchor={anchor}
        open={open}
        onOpenChange={close}
        label={label}
        width={menuWidth}
        align={menuAlign}
      >
        <Menu aria-label={label}>
          {choices.map((choice) => (
            <MenuItem
              key={choice.label}
              label={choice.label}
              hint={choice.hint}
              onSelect={() => {
                close()
                copy(choice.text)
                onCopied?.(choice.text, choice)
              }}
            />
          ))}
        </Menu>
      </Popover>
    </>
  )
}
