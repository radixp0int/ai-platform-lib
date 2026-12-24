import { useMemo } from 'react'
import { useStickToBottom } from '../../../hooks/useStickToBottom'
import type { ChainControls, ChatInputOptions } from '../../engine/types'
import type { QueueControls } from './types'

/**
 * A thread that follows its bottom edge, and the controls to hand
 * `QueuedComposer`: the ones given, with everything that puts a question on
 * screen also bringing it into view.
 *
 * Usage:
 *   const { containerRef, contentRef, atBottom, scrollToBottom, controls } = useFollowedThread(given)
 *   <div ref={containerRef} className="overflow-y-auto">
 *     <div ref={contentRef}>{...the messages...}</div>
 *   </div>
 *   <QueuedComposer {...controls} />
 */
export function useFollowedThread<Controls extends QueueControls>(
  given: Controls,
  /** `follow: false` while there is no thread yet: see `useStickToBottom`. */
  options: { follow?: boolean } = {},
) {
  const { containerRef, contentRef, atBottom, scrollToBottom } = useStickToBottom(options)
  const { onSubmit, onSendNow, chain } = given

  // Running a chain puts its first question on screen, so bring it into view.
  const followedChain = useMemo<ChainControls | undefined>(
    () =>
      chain && {
        ...chain,
        run: () => {
          chain.run()
          scrollToBottom()
        },
      },
    [chain, scrollToBottom],
  )

  // A message the reader sends themselves always comes into view, even if
  // they'd scrolled up to reread earlier turns — streamed replies then keep
  // following automatically because this also re-arms `atBottom`.
  const controls: Controls = {
    ...given,
    onSubmit: (text: string, options?: ChatInputOptions) => {
      if (options) onSubmit(text, options)
      else onSubmit(text)
      scrollToBottom()
    },
    // Left out when there is no queue to jump.
    onSendNow:
      onSendNow &&
      ((text: string, options?: ChatInputOptions) => {
        if (options) onSendNow(text, options)
        else onSendNow(text)
        scrollToBottom()
      }),
    chain: followedChain,
  }

  return { containerRef, contentRef, atBottom, scrollToBottom, controls }
}
