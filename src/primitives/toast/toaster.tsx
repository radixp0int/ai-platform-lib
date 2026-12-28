import { Toaster as SonnerToaster, type ToasterProps as SonnerToasterProps } from 'sonner'

/** A notification region for `toast` calls. Mount once inside the themed app. */
export type ToasterProps = SonnerToasterProps & {
  /**
   * Padding and text size of the notifications. Defaults to `comfortable`.
   */
  density?: 'comfortable' | 'compact'
  /** Place the icon at the top of the content or center it vertically. */
  iconAlign?: 'start' | 'center'
}

/** The region `toast` calls appear in. Mount it once, inside the themed app. */
export function Toaster({
  density = 'comfortable',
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
