import type { ThreadHeaderProps } from './types'

/** The slim navy band over a chat's thread: its title, a line about it, and its actions. */
export function ThreadHeader({ title, meta, actions }: ThreadHeaderProps) {
  return (
    <header className="flex shrink-0 items-center justify-between gap-4 bg-brand-900 py-2.5 pr-6 pl-7 text-white [--on-brand-solid:#ffffff] dark:border-b dark:border-line dark:bg-panel-solid max-md:px-4">
      <div className="flex min-w-0 flex-col gap-0.5">
        <h2 className="truncate text-lg leading-snug font-semibold">{title}</h2>
        {meta != null && <span className="truncate text-[12.5px] text-brand-100">{meta}</span>}
      </div>
      {actions && <div className="flex shrink-0 gap-2">{actions}</div>}
    </header>
  )
}
