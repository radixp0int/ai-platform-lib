import { Toaster as SonnerToaster, type ToasterProps as SonnerToasterProps } from 'sonner'

/** A notification region for `toast` calls. Mount once inside the themed app. */
export type ToasterProps = SonnerToasterProps & {
  density?: 'normal' | 'compact'
  /** Place the icon at the top of the content or center it vertically. */
  iconAlign?: 'start' | 'center'
}

export function Toaster({
  density = 'normal',
  iconAlign = 'start',
  className,
  ...props
}: ToasterProps) {
  return (
    <SonnerToaster
      {...props}
      className={[
        'ui-toaster',
        `ui-toaster--${density}`,
        `ui-toaster--icon-${iconAlign}`,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    />
  )
}
