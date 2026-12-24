import { Button } from '../../../primitives/button'
import { NarrowIcon, WidenIcon } from '../../../primitives/icons'
import { Tooltip } from '../../../primitives/tooltip'
import type { ContentWidthToggleProps } from '../types'

/**
 * The content width as one icon button, for a page where the room matters while
 * you read, such as a chat. It flips the same setting as `ContentWidthPicker`.
 * Below 1024px it is not drawn: there is hardly a margin to give back.
 */
export function ContentWidthToggle({
  value,
  onValueChange,
  onChange,
  widenLabel = 'Wide content · every page',
  narrowLabel = 'Standard width · every page',
  variant = 'ghost',
  size = 'sm',
  className = '',
  onClick,
  ...rest
}: ContentWidthToggleProps) {
  const wide = value === 'wide'
  const label = wide ? narrowLabel : widenLabel

  return (
    <span className="inline-flex max-lg:hidden">
      <Tooltip content={label} placement="bottom">
        <Button
          variant={variant}
          size={size}
          aria-label={label}
          className={`w-8 !px-0 ${className}`}
          icon={wide ? <NarrowIcon width={16} height={16} /> : <WidenIcon width={16} height={16} />}
          onClick={(event) => {
            onClick?.(event)
            if (!event.defaultPrevented) (onValueChange ?? onChange)?.(wide ? 'standard' : 'wide')
          }}
          {...rest}
        />
      </Tooltip>
    </span>
  )
}
