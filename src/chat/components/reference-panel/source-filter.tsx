import { useCallback, useState } from 'react'
import { FunnelIcon } from '../../../primitives/icons'
import { IconButton } from '../../../primitives/icon-button'
import { Menu, MenuItem } from '../../../primitives/menu'
import { Popover } from '../../../primitives/popover'
import type { Filter } from './filter'

const LABEL = 'Filter references'

type SourceFilterProps = {
  value: Filter
  used: number
  total: number
  onChange: (value: Filter) => void
}

/**
 * The button at the end of the number rail that lists all the sources, the
 * cited ones, or the ones only read. It is tinted while it is hiding some.
 */
export function SourceFilter({ value, used, total, onChange }: SourceFilterProps) {
  const [open, setOpen] = useState(false)
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const close = useCallback(() => setOpen(false), [])

  const choices: { value: Filter; label: string; hint?: string }[] = [
    { value: 'all', label: `All · ${total}` },
    { value: 'used', label: `Used · ${used}`, hint: 'Cited in the answer' },
    { value: 'unused', label: `Not used · ${total - used}`, hint: 'Read, not cited (dashed)' },
  ]
  const narrowed = value !== 'all'

  return (
    <>
      <IconButton
        ref={setAnchor}
        size="sm"
        shape="rounded"
        active={narrowed}
        className={narrowed ? 'bg-chip' : ''}
        aria-label={LABEL}
        title={narrowed ? `Showing ${value === 'used' ? 'used' : 'not used'} only` : LABEL}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((shown) => !shown)}
      >
        <FunnelIcon width={15} height={15} />
      </IconButton>
      <Popover
        anchor={anchor}
        open={open}
        onOpenChange={setOpen}
        label={LABEL}
        width={220}
        align="end"
      >
        <Menu aria-label={LABEL}>
          {choices.map((choice) => (
            <MenuItem
              key={choice.value}
              label={choice.label}
              hint={choice.hint}
              checked={choice.value === value}
              onSelect={() => {
                close()
                onChange(choice.value)
              }}
            />
          ))}
        </Menu>
      </Popover>
    </>
  )
}
