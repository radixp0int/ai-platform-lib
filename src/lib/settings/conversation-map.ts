import { STORAGE_PREFIX } from './storage-prefix'

/**
 * How the conversation map is drawn, once someone has turned it on.
 *
 *  - `outline`: the questions as a list in a panel beside the chat.
 *  - `corner`: a handle at the top right; pointing at it opens the chat in
 *    miniature, and a click keeps it open.
 */
export type ConversationMapStyle = 'outline' | 'corner'

/** The conversation map styles with their labels and hints, for a picker. */
export const CONVERSATION_MAP_STYLES: {
  value: ConversationMapStyle
  label: string
  hint: string
}[] = [
  {
    value: 'outline',
    label: 'Outline',
    hint: 'Your questions as a list in a panel on the right.',
  },
  {
    value: 'corner',
    label: 'Hover corner',
    hint: 'Point at the top right to see it. Click to keep it open.',
  },
]

/** Where the style is kept. Scope it per viewer in a real app. */
export const CONVERSATION_MAP_STYLE_KEY = `${STORAGE_PREFIX}-conversation-map-style`
