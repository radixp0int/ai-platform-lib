import { Button, ButtonLink } from '../../primitives/button'
import { ExternalLinkIcon } from '../../primitives/icons'
import type { NavigateHandler } from '../../primitives/link'
import type { PlatformBannerAction } from './types'

type BannerActionProps = {
  action: PlatformBannerAction
  externalLabel?: string
  onNavigate?: NavigateHandler
}

/**
 * The banner's one action: white on the fill, as the band's main action is, and
 * pushed to the end of the line. A link that opens a new tab says so in a mark
 * and in words, and `Link` does not hand it to the host's router.
 */
export function BannerAction({
  action,
  externalLabel = 'opens in a new tab',
  onNavigate,
}: Readonly<BannerActionProps>) {
  const common = { variant: 'inverse-solid', size: 'xs', className: 'ml-auto' } as const

  if (action.href === undefined) {
    return (
      <Button {...common} onClick={action.onClick}>
        {action.label}
      </Button>
    )
  }

  const { external } = action
  return (
    <ButtonLink
      {...common}
      href={action.href}
      onNavigate={onNavigate}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      trailingIcon={external ? <ExternalLinkIcon width={11} height={11} /> : undefined}
    >
      {action.label}
      {external && (
        <>
          {/* The space is outside the span: a name is built from each child trimmed, so
              inside it the label and the note would run together. */}{' '}
          <span className="sr-only">({externalLabel})</span>
        </>
      )}
    </ButtonLink>
  )
}
