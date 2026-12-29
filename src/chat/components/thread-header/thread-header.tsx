import { navyFill, onNavy } from '../../../lib/navy'
import type { ThreadHeaderProps } from './types'

/** The slim navy band over a chat's thread: its title, a line about it, and its actions. */
export function ThreadHeader({ className = '', title, meta, actions }: ThreadHeaderProps) {
  return (
    // Not a banner: the app's top bar is that, and a page has one.
    <header
      role="none"
      className={`flex shrink-0 items-center justify-between gap-4 ${navyFill} py-2.5 pr-6 pl-7 ${onNavy} dark:border-b max-md:px-4 ${className}`}
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        <h2 className="truncate text-lg leading-snug font-semibold">{title}</h2>
        {meta != null && <span className="truncate text-ui-xs text-brand-100">{meta}</span>}
      </div>
      {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
    </header>
  )
}
