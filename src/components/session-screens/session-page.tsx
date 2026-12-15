import type { ReactNode } from 'react'
import { Link } from '../../primitives/link'
import { TopBar } from '../top-bar'

/** The page every session screen is: a top bar, and one thing to say under it. */
export function SessionPage({
  bar,
  className = '',
  children,
}: {
  bar: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <div className={`flex min-h-svh flex-col bg-canvas text-ink ${className}`}>
      {bar}
      <main className="flex flex-1 flex-col">{children}</main>
    </div>
  )
}

/** The bar of a visitor who is not signed in: the logo, and the way in. */
export function SignedOutBar({
  appName,
  signInHref,
  signInLabel = 'Sign in',
}: {
  appName: string
  signInHref: string
  signInLabel?: string
}) {
  return (
    <TopBar
      appName={appName}
      homeHref={signInHref}
      leading={null}
      trailing={
        <Link
          variant="plain"
          href={signInHref}
          className="inline-flex h-9 shrink-0 items-center rounded-control border border-white/40 px-4 text-ui-small font-bold transition hover:bg-white/10"
        >
          {signInLabel}
        </Link>
      }
    />
  )
}
