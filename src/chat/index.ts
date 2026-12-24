// ai-platform-lib/chat — the chat area: engine, chat components and the
// embeddable widget. The generic tiers it builds on are the package root,
// imported from there rather than re-exported here.

// Engine and the streaming contract
export * from './engine/chatEngine'
export * from './engine/wsProtocol'
export * from './engine/wsResponder'

// Hooks
export * from './engine/useChat'
export * from './engine/useHighlights'

// The data-driven feature gate (the catalogue and persistence are generic)
export * from './engine/featureGate'

// Context and shared types
export * from './engine/branding'
export * from './engine/citations'
export * from './engine/conversation-map'
export * from './engine/highlights'
export * from './engine/types'

// Components — one folder per component
export * from './components/asked-over'
export * from './components/assistant-avatar'
export * from './components/chat-menu'
export * from './components/chat-message'
export * from './components/chat-widget'
export * from './components/citation-chip'
export * from './components/composer'
export * from './components/conversation'
export * from './components/conversation-export'
export * from './components/conversation-map'
export * from './components/conversation-panel'
export * from './components/conversation-preview'
export * from './components/followup-chips'
export * from './components/greeting'
export * from './components/markdown'
export * from './components/message-actions'
export * from './components/pending-line'
export * from './components/persona-menu'
export * from './components/persona-panel'
export * from './components/queue-dock'
export * from './components/queued-composer'
export * from './components/recent-chats-panel'
export * from './components/reference-panel'
export * from './components/resume-list'
export * from './components/source-picker'
export * from './components/source-strip'
export * from './components/suggestions'
export * from './components/thinking-block'
export * from './components/thread-header'
export * from './components/tool-call-chip'
export * from './components/turn-trace'

// Retiring. The library's own parts share these, and an app has no use for them.
// They work for one more release, then leave the package.
export {
  /** @deprecated Internal to the library. Goes after one release. */
  GHOST_TIMING,
} from './components/composer'
export {
  /** @deprecated Internal to the library. Goes after one release. */
  MAP_MIN_SCREENS,
} from './components/conversation-map'
export {
  /** @deprecated Internal to the library. Goes after one release. */
  answerKind,
  /** @deprecated Internal to the library. Goes after one release. */
  shapesOf,
} from './engine/conversation-map'
