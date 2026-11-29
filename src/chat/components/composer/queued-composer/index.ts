// Shared by Conversation and the widget's panel. The composer's own index does
// not re-export it, so it is not part of the package's public surface.
export { QueuedComposer } from './queued-composer'
export { useFollowedThread } from './use-followed-thread'
export type { QueueControls, QueuedComposerProps } from './types'
