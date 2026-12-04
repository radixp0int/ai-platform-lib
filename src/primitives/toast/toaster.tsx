import { Toaster as SonnerToaster, type ToasterProps as SonnerToasterProps } from 'sonner'

/** A notification region for `toast` calls. Mount once inside the themed app. */
export type ToasterProps = SonnerToasterProps & {
  density?: 'normal' | 'compact'
}

export function Toaster({ density = 'normal', className, ...props }: ToasterProps) {
  return (
    <SonnerToaster
      {...props}
      className={['ui-toaster', `ui-toaster--${density}`, className].filter(Boolean).join(' ')}
    />
  )
}
