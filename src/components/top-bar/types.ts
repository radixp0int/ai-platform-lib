import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react'
import type { OmniboxGroup } from '../omnibox'
import type { PinnedPagesProps } from '../pinned-pages'
import type { NavigateHandler } from '../../primitives/link'

/**
 * Where this build is running. `prod` is the one that draws nothing: the bar
 * names the places a person could mistake for the real thing, and stays quiet
 * in the real thing.
 */
export type TopBarEnvironment = 'local' | 'rnd' | 'uat' | 'qa' | 'prod'

export type TopBarSearchProps = {
  /** The query, controlled by the host so it can also build `groups` from it. */
  query: string
  onQueryChange: (query: string) => void
  /**
   * What matches `query`. Empty means nothing does, and the panel says so.
   * Picking an item closes the panel before its `onSelect` runs.
   */
  groups: OmniboxGroup[]
  /** Called when the panel closes, after Escape, a pick, or a press outside it. */
  onClose?: () => void
  /** Names the button and the panel. */
  label?: string
  placeholder?: string
  /** The panel's line when `groups` is empty and something is typed. */
  empty?: (query: string) => string
  /**
   * Opens the panel from anywhere on the page. `mod+k` is ⌘K on a Mac and Ctrl+K
   * elsewhere; pass `null` for no shortcut. See `Omnibox.shortcut`.
   */
  shortcut?: string | null
}

export type TopBarProps = {
  className?: string
  /** The product's name, beside the logo. */
  appName: string
  /** Where the logo goes. */
  homeHref: string
  /** Overrides the handler from `NavigateProvider`. */
  onNavigate?: NavigateHandler
  /**
   * The environment this build is running in. A small label sits beside the
   * logo for `local`, `rnd`, `uat` and `qa`, and stays beside the mark when
   * the name folds away. `prod` and omitted draw nothing.
   */
  environment?: TopBarEnvironment
  /** Far left: the side-menu toggle, or a focused flow's close button. */
  leading: ReactNode
  /**
   * The user's favorite pages, as tabs after the logo, with the manager that
   * pins and unpins them. Omit on a focused flow, which fills `children` with a
   * title instead.
   */
  favorites?: PinnedPagesProps
  /** After the favorites, behind the same hairline: anything else that belongs in the middle. */
  children?: ReactNode
  /** A search button at the start of the right-hand cluster. Omit for no search. */
  search?: TopBarSearchProps
  /** Right-hand cluster: tenant switcher, notifications, account. */
  trailing: ReactNode
}

export type TopBarButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Required: every control in the bar is icon-only. */
  'aria-label': string
  /** Drawn pressed — the menu it opens is showing. */
  active?: boolean
  ref?: Ref<HTMLButtonElement>
}
