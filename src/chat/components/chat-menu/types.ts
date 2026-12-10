import type { AccountMenuProps } from '../../../components/account-menu'
import type { FacetFiltersProps } from '../../../components/facet-filters'
import type { ListPaging } from '../../../components/load-more'

export type ChatMenuProps = {
  widthStorageKey?: string
  appName: string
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
  facets: Omit<FacetFiltersProps, 'railCollapsed' | 'onExpandRail'>
  account: Pick<AccountMenuProps, 'user' | 'items' | 'caption' | 'footer'>
  onSelectChat?: (id: string) => void
  open: boolean
  /** Desktop-only slim icon-rail state (ignored below the `lg` breakpoint). */
  collapsed: boolean
  onToggleCollapse: () => void
  onClose: () => void
  onNewChat: () => void
}
