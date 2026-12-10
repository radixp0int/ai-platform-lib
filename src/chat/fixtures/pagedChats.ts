// A history of chats that arrives in pages, for the stories of the lists that
// grow. A `?page=` endpoint with no server behind it: deterministic, cancellable,
// and able to fail on cue.
import type { FetchPage } from '../../components/load-more'
import type { RecentChat } from '../engine/types'
import { recentChats } from './recentChats'

/** How old a chat is by its place in the history, newest first: [chats up to, label]. */
const AGES: [number, string][] = [
  [2, 'Today'],
  [5, 'Yesterday'],
  [9, '2 days ago'],
  [14, '3 days ago'],
  [22, 'Last week'],
  [34, '2 weeks ago'],
]

const whenOf = (index: number) => AGES.find(([upTo]) => index < upTo)?.[1] ?? '3 weeks ago'

/** `total` chats, newest first, cycling the demo history's topics under a number. */
export function chatsFor(total: number): RecentChat[] {
  return Array.from({ length: total }, (_, index) => {
    const seed = recentChats[index % recentChats.length]
    return {
      id: `chat-${index + 1}`,
      title: index < recentChats.length ? seed.title : `${seed.title} (${index + 1})`,
      snippet: seed.snippet,
      when: whenOf(index),
    }
  })
}

export type ChatPagesOptions = {
  /** Chats in the whole history. Defaults to 47: four full pages of ten and a short one. */
  total?: number
  /** How long a page takes. Defaults to 600. */
  delayMs?: number
  /** This page (1-based) fails the first time it is asked for, then succeeds. */
  failOnce?: number
  /** Every request fails. */
  alwaysFail?: boolean
}

/** A `Page<RecentChat>` endpoint over `chatsFor(total)`. Keep its identity between renders. */
export function createChatPages({
  total = 47,
  delayMs = 600,
  failOnce,
  alwaysFail = false,
}: ChatPagesOptions = {}): FetchPage<RecentChat> {
  const every = chatsFor(total)
  let failed = false
  return ({ page, size, sort }, signal) =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (alwaysFail || (page === failOnce && !failed)) {
          failed = true
          return reject(new Error('The history service did not answer.'))
        }
        const content = every.slice((page - 1) * size, page * size)
        const totalPages = Math.max(1, Math.ceil(every.length / size))
        resolve({
          content,
          page,
          size,
          elements: content.length,
          offset: (page - 1) * size + 1,
          first: page === 1,
          last: page >= totalPages,
          totalElements: every.length,
          totalPages,
          sort,
        })
      }, delayMs)
      signal.addEventListener('abort', () => clearTimeout(timer), { once: true })
    })
}
