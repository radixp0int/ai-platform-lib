import { Fragment, useState } from 'react'
import { Button, ButtonLink } from '../../primitives/button'
import { IconButton } from '../../primitives/icon-button'
import { DotsIcon } from '../../primitives/icons'
import { Link } from '../../primitives/link'
import { Menu, MenuItem, MenuSeparator } from '../../primitives/menu'
import { Popover } from '../../primitives/popover'
import { menuHeight, perRow, splitRowActions } from './row-action-model'
import type { DataTableLabels, RowAction } from './types'

const MENU_WIDTH = 232

type RowActionsProps<T> = {
  actions: RowAction<T>[]
  row: T
  /** The row's name for people, for the buttons' accessible names. */
  name: string
  showVisible: number
  labels: DataTableLabels
}

/**
 * One row's actions as `rowActions` given as a list draws them: the first
 * `showVisible` as buttons, the rest in the ⋯ menu.
 */
export function RowActions<T>({ actions, row, name, showVisible, labels: t }: RowActionsProps<T>) {
  const { buttons, menu } = splitRowActions(actions, row, showVisible)
  return (
    <>
      {buttons.map((action) => (
        <ActionButton key={action.id} action={action} row={row} name={name} labels={t} />
      ))}
      {menu.length > 0 && <RowMenu items={menu} row={row} name={name} labels={t} />}
    </>
  )
}

/** A link drawn as the small rounded `IconButton` it sits among. */
const ICON_LINK =
  'inline-grid size-8 shrink-0 place-items-center rounded-control text-ink-soft transition hover:bg-tint/8 hover:text-ink-strong'
/** Disabled but still focusable, so the tooltip that says why can be reached. */
const UNAVAILABLE = 'cursor-default opacity-40'

/** One action drawn as a button, or as a link when it has somewhere to go. */
function ActionButton<T>({
  action,
  row,
  name,
  labels: t,
}: {
  action: RowAction<T>
  row: T
  name: string
  labels: DataTableLabels
}) {
  const disabled = Boolean(perRow(action.disabled, row))
  const hint = perRow(action.hint, row)
  const reason = disabled && typeof hint === 'string' ? hint : undefined
  const href = disabled ? undefined : perRow(action.href, row)
  const label = t.rowAction(action.label, name)
  const press = reason ? undefined : () => action.onSelect(row)

  if (action.icon) {
    return href ? (
      <Link
        variant="plain"
        href={href}
        aria-label={label}
        title={action.label}
        className={ICON_LINK}
      >
        {action.icon}
      </Link>
    ) : (
      <IconButton
        size="sm"
        shape="rounded"
        aria-label={label}
        title={reason ?? action.label}
        disabled={disabled && !reason}
        aria-disabled={reason ? true : undefined}
        className={reason ? `${UNAVAILABLE} hover:!bg-transparent hover:!text-ink-soft` : ''}
        onClick={press}
      >
        {action.icon}
      </IconButton>
    )
  }

  const variant = action.variant ?? (action.tone === 'danger' ? 'danger' : 'ghost')
  return href ? (
    <ButtonLink size="sm" variant={variant} href={href} aria-label={label}>
      {action.label}
    </ButtonLink>
  ) : (
    <Button
      size="sm"
      variant={variant}
      aria-label={label}
      title={reason}
      disabled={disabled && !reason}
      aria-disabled={reason ? true : undefined}
      className={reason ? UNAVAILABLE : ''}
      onClick={press}
    >
      {action.label}
    </Button>
  )
}

/** The ⋯ button and the menu it opens. */
function RowMenu<T>({
  items,
  row,
  name,
  labels: t,
}: {
  items: RowAction<T>[]
  row: T
  name: string
  labels: DataTableLabels
}) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)
  const [open, setOpen] = useState(false)
  const [up, setUp] = useState(false)
  const label = t.rowAction(t.moreActions, name)

  const toggle = () => {
    if (!open && anchor) {
      // Down unless it would run off the screen and there is more room above.
      const rect = anchor.getBoundingClientRect()
      const below = window.innerHeight - rect.bottom
      setUp(below < menuHeight(items, row) && rect.top > below)
    }
    setOpen(!open)
  }
  const choose = (action: RowAction<T>) => {
    setOpen(false)
    // Focus goes back to the ⋯ first, so an action that opens something takes it from there.
    anchor?.focus()
    action.onSelect(row)
  }

  return (
    // The panel is portalled, but React still bubbles its clicks through here:
    // a click on its padding must not toggle an expandable row.
    <span className="contents" onClick={(event) => event.stopPropagation()}>
      <IconButton
        ref={setAnchor}
        size="sm"
        shape="rounded"
        active={open}
        aria-label={label}
        title={t.moreActions}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
      >
        <DotsIcon width={15} height={15} />
      </IconButton>
      <Popover
        anchor={anchor}
        open={open}
        onClose={() => setOpen(false)}
        label={label}
        width={MENU_WIDTH}
        align={up ? 'above-end' : 'end'}
      >
        <Menu aria-label={label}>
          {items.map((action, index) => (
            <Fragment key={action.id}>
              {action.separatorBefore && index > 0 && <MenuSeparator />}
              <MenuItem
                icon={action.icon}
                label={action.label}
                hint={perRow(action.hint, row)}
                tone={action.tone}
                disabled={Boolean(perRow(action.disabled, row))}
                onSelect={() => choose(action)}
              />
            </Fragment>
          ))}
        </Menu>
      </Popover>
    </span>
  )
}
