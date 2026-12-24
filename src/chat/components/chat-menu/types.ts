import type { AccountMenuProps } from '../../../components/account-menu'
import type { FacetFiltersProps } from '../../../components/facet-filters'
import type { ListPaging } from '../../../components/load-more'

export type ChatMenuProps = {
  className?: string
  /** Where to remember the width the menu was dragged to. */
  widthStorageKey?: string
  /** The product's name, at the top. */
  appName: string
  /** Past chats, newest first. */
  recentChats: { id: string; title: string; when: string }[]
  /**
   * Loading and load-more for Recent, in one prop: pass what `useInfinitePages`
   * returns as `paging`. Paging is on once `onLoadMore` is given.
   *
   * Left out, Recent shows the first six chats and nothing else. With it, Recent
   * lists every chat loaded so far in a box that scrolls, asks for the next page
   * as the reader reaches the end, and shows placeholders while the first page
   * is on its way. Its count reads "10+" while more is waiting.
   */
  recentPaging?: ListPaging
  /** Passed to the `FacetFilters` in the menu. */
  facets: Omit<FacetFiltersProps, 'railCollapsed' | 'onExpandRail'>
  /** Passed to the `AccountMenu` at the foot. */
  account: Pick<AccountMenuProps, 'user' | 'items' | 'caption' | 'footer'>
  /** Called with the id of the picked chat. */
  onSelectChat?: (id: string) => void
  /** Whether the slide-over is showing, below `lg`. */
  open: boolean
  /** Desktop-only slim icon-rail state (ignored below the `lg` breakpoint). */
  collapsed: boolean
  /** Switches between the menu and the icon rail. */
  onToggleCollapse: () => void
  /** Called with `false` to dismiss the slide-over. */
  onOpenChange?: (open: boolean) => void
  /**
   * The old name of `onOpenChange`.
   * @deprecated Renamed to `onOpenChange`. Goes after one release.
   */
  onClose?: () => void
  /** Starts a new chat. */
  onNewChat: () => void
}
