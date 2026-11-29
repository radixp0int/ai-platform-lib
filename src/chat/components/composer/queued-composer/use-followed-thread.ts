import { useMemo } from 'react'
import { useStickToBottom } from '../../../../hooks/useStickToBottom'
import type { ChainControls } from '../../../engine/types'
import type { QueueControls } from './types'

/**
 * A thread that follows its bottom edge, and `followed`: the same controls,
 * with everything that puts a question on screen also bringing it into view.
 */
export function useFollowedThread<Controls extends QueueControls>(controls: Controls) {
  const { containerRef, contentRef, atBottom, scrollToBottom } = useStickToBottom()
  const { onSubmit, onSendNow, chain } = controls

  // Running a chain puts its first question on screen, so bring it into view.
  const followedChain = useMemo<ChainControls>(
    () => ({
      ...chain,
      run: () => {
        chain.run()
        scrollToBottom()
      },
    }),
    [chain, scrollToBottom],
  )

  // A message the reader sends themselves always comes into view, even if
  // they'd scrolled up to reread earlier turns — streamed replies then keep
  // following automatically because this also re-arms `atBottom`.
  const followed: Controls = {
    ...controls,
    onSubmit: (text: string) => {
      onSubmit(text)
      scrollToBottom()
    },
    onSendNow: (text: string) => {
      onSendNow(text)
      scrollToBottom()
    },
    chain: followedChain,
  }

  return { containerRef, contentRef, atBottom, scrollToBottom, followed }
}
