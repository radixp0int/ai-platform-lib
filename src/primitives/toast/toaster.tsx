import { Toaster as SonnerToaster, type ToasterProps as SonnerToasterProps } from 'sonner'

/** A notification region for `toast` calls. Mount once inside the themed app. */
export type ToasterProps = SonnerToasterProps & {
  /**
   * Padding and text size of the notifications. Defaults to `comfortable`.
   * `normal` is the old word for it and goes after one release.
   * @oldValues normal
   */
  density?: 'comfortable' | 'compact' | 'normal'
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
        // The old class stays beside the new one for a release, for a host's own CSS.
        density === 'compact'
          ? 'ui-toaster--compact'
          : 'ui-toaster--comfortable ui-toaster--normal',
        `ui-toaster--icon-${iconAlign}`,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    />
  )
}
