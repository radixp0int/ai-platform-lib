import type { ReactNode } from 'react'
import type { ListPaging } from '../../../components/load-more'
import type { RecentChat } from '../../engine/types'

export type RecentChatsPanelProps = {
  className?: string
  /** Past chats, newest first. */
  chats: RecentChat[]
  /** The chat that is open. */
  activeId: string
  /** Called with the picked chat's id. */
  onSelect: (id: string) => void
  /**
   * Loading and load-more, in one prop: pass what `useInfinitePages` returns
   * as `paging`, or fill in the same names yourself. Paging is on once
   * `onLoadMore` is given.
   *
   * - **No chats yet, `loading`:** placeholder rows, announced as loading.
   * - **Chats, `hasMore`:** a tail after the last row asks for the next page as
   *   it scrolls into view — in this panel, or the page it sits in — and has a
   *   button for a reader who would rather press it.
   * - **`error`:** the tail says so and offers Retry; scrolling stops asking.
   */
  paging?: ListPaging
  /**
   * Shown when there are no chats and nothing is on the way. Defaults to "No recent chats yet."
   * An empty string shows nothing, as the panel did before it said anything.
   */
  empty?: ReactNode
  /**
   * The old name of `empty`.
   * @deprecated Renamed to `empty`. Goes after one release.
   */
  emptyLabel?: string
}
