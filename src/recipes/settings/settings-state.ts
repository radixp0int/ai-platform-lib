import { useExportSettings, type TenantExportSettings } from './export-settings'
import { createContext, useContext } from 'react'
import { resolveReplySendOptions } from '../../chat/engine/reply-send-options'
import type { ReplySendAction } from '../../chat/engine/types'
import {
  SHIPPED_HIGHLIGHTS,
  SHIPPED_PALETTES,
  usePaletteClass,
} from '../../lib/settings/appearance'
import {
  CONTENT_WIDTH_KEY,
  useContentWidth,
  type ContentWidth,
} from '../../lib/settings/content-width'
import { QUEUE_STYLES, QUEUE_STYLE_KEY, type QueueStyle } from '../../lib/settings/queue-style'
import {
  CONVERSATION_MAP_STYLES,
  CONVERSATION_MAP_STYLE_KEY,
  type ConversationMapStyle,
} from '../../lib/settings/conversation-map'
import { STORAGE_PREFIX } from '../../lib/settings/storage-prefix'
import { useThemeMode, type ThemeMode } from '../../lib/settings/theme-mode'
import { type FeatureCatalogue } from '../../lib/settings/types'
import { useFeatureFlags, type FeatureFlagsValue } from '../../lib/settings/useFeatureFlags'
import { useStoredChoice } from '../../lib/settings/useStoredChoice'
import { THEME_MODE_KEY } from '../../primitives/theme-toggle'

/**
 * The demo's settings surface, built on the library's generic machinery
 * (`lib/settings`) rather than its own.
 *
 * It is written the way a real tenant configuration would be: the catalogue is data, the
 * optional sections are booleans, and every string is content. Swapping in a
 * different product means editing the two objects below and nothing else —
 * see the "User-toggleable features" recipe in the README.
 */
export type DemoFeatureId =
  | 'suggestions'
  | 'queue'
  | 'thinking'
  | 'tools'
  | 'sources'
  | 'followups'
  | 'actions'
  | 'trace'
  | 'map'

/** The catalogue's groups, as `DEMO_CATALOGUE` names them. */
export type DemoGroupId = 'long' | 'composer' | 'before' | 'during' | 'after'

/**
 * What this viewer may switch, grouped by where the feature lands in a
 * streamed turn — the order a presenter narrates it, which is also the order
 * someone reading an answer meets it.
 *
 * A real deployment builds this per viewer: start from the full list, drop
 * what the tenant has not bought and what the viewer's role does not allow,
 * and hand the remainder to useFeatureFlags. Anything absent here cannot be
 * switched on from storage, so entitlement is decided once, here.
 */
export const DEMO_CATALOGUE: FeatureCatalogue<DemoFeatureId> = [
  {
    id: 'long',
    title: 'In a long chat',
    description: 'How to find your way back through a long conversation.',
    features: [
      {
        id: 'map',
        label: 'Conversation map',
        hint: 'Jump back to an earlier question. It appears once a chat runs past two screens.',
        // Off until someone asks for it: most chats are short.
        defaultOn: false,
      },
    ],
  },
  {
    id: 'composer',
    title: 'While you write',
    description: 'What the message box offers.',
    features: [
      {
        id: 'suggestions',
        label: 'Suggested questions',
        hint: 'Ideas for what to ask, from the sparkle button and as you type.',
      },
      {
        id: 'queue',
        label: 'Write while it answers',
        hint: 'Type your next message before the reply finishes. It waits or goes straight in. Turn on to choose how waiting messages appear.',
      },
    ],
  },
  {
    id: 'before',
    title: 'While it works',
    description: 'What the assistant shows while it is still working.',
    features: [
      {
        id: 'thinking',
        label: 'Reasoning',
        hint: 'The collapsible “Thought for Ns” block above the answer.',
      },
      {
        id: 'tools',
        label: 'Steps the assistant took',
        hint: 'Shows each lookup or action it ran, with what it sent and got back.',
      },
    ],
  },
  {
    id: 'during',
    title: 'In the answer',
    description: 'What the answer itself carries.',
    features: [
      {
        id: 'sources',
        label: 'Sources and citations',
        hint: 'Inline [n] markers, the source strip, and the reference panel.',
      },
    ],
  },
  {
    id: 'after',
    title: 'After the answer',
    description: 'What you get once the answer has finished.',
    features: [
      {
        id: 'followups',
        label: 'Suggested next questions',
        hint: 'Ideas for what to ask next, under the latest answer.',
      },
      {
        id: 'actions',
        label: 'Message actions',
        hint: 'Copy, regenerate, and the thumbs-up / thumbs-down vote.',
      },
      {
        id: 'trace',
        label: 'Answer details',
        hint: 'How long it took, and a step-by-step timeline.',
      },
    ],
  },
]

/**
 * New words for the catalogue, keyed by id. A field left out keeps the text in
 * `DEMO_CATALOGUE`; which switches exist and their defaults are not copy and
 * stay where they are.
 */
export type DemoCatalogueCopy = {
  groups?: Partial<Record<DemoGroupId, { title?: string; description?: string }>>
  features?: Partial<Record<DemoFeatureId, { label?: string; hint?: string }>>
}

/** `DEMO_CATALOGUE` with `copy` laid over its words. */
export function withCatalogueCopy(
  catalogue: FeatureCatalogue<DemoFeatureId>,
  copy: DemoCatalogueCopy | undefined,
): FeatureCatalogue<DemoFeatureId> {
  if (!copy) return catalogue
  return catalogue.map((group) => ({
    ...group,
    title: copy.groups?.[group.id as DemoGroupId]?.title ?? group.title,
    description: copy.groups?.[group.id as DemoGroupId]?.description ?? group.description,
    features: group.features.map((feature) => ({
      ...feature,
      label: copy.features?.[feature.id]?.label ?? feature.label,
      hint: copy.features?.[feature.id]?.hint ?? feature.hint,
    })),
  }))
}

/**
 * The appearance sections, which are optional per surface.
 *
 * Booleans rather than a fixed layout because they are not universally
 * appropriate: an internal tool wants both, a white-labelled deployment wants
 * neither (the tenant's palette is not the end user's to change), and a
 * product that ships one brand but cites heavily wants only the highlight.
 *
 * `title` and `description` are part of the shape so a tenant can retitle a
 * section without forking the component. The demo leaves them unset, which is
 * the normal case — PalettePicker and HighlightPicker carry their own copy,
 * and repeating it here would be two places to edit and one to forget.
 */
export const DEMO_APPEARANCE: Record<
  'palette' | 'highlight',
  { show: boolean; title?: string; description?: string }
> = {
  palette: { show: true },
  highlight: { show: true },
}

/**
 * Storage keys are per surface. A real app scopes them per viewer too —
 * `demo-features:${tenantId}:${userId}` — so two accounts on one machine do
 * not inherit each other's settings.
 */
const FEATURES_KEY = 'demo-features'
/** Read before first paint by brand/head.html under the same name. */
export const PALETTE_KEY = `${STORAGE_PREFIX}-brand-theme`
const HIGHLIGHT_KEY = 'demo-highlight'
const REPLY_SEND_ACTION_KEY = `${STORAGE_PREFIX}-reply-send-action`

/** Named once: these are both the hydration fallback and what "Reset
 *  appearance" restores, and the two drifting apart is a silent bug. */
const DEFAULT_PALETTE = 'navy'
const DEFAULT_HIGHLIGHT = 'orange'
const DEFAULT_MAP_STYLE: ConversationMapStyle = 'corner'
const DEFAULT_REPLY_SEND_ACTION: ReplySendAction = 'queue'

const REPLY_SEND_ACTIONS = [
  {
    id: 'queue',
    label: 'Wait for the reply',
    hint: 'Your message is sent when the current reply finishes.',
  },
  { id: 'steer', label: 'Add to the reply', hint: 'Guide the answer while it is still writing.' },
  {
    id: 'stop-and-send',
    label: 'Stop and send',
    hint: 'Stop the current reply and send this message now.',
  },
] as const

/** Advanced for everyone; a host with a basic role starts that role on Simple
 *  by passing `defaultQueueStyle` to `useDemoFeatureState`. */
const DEFAULT_QUEUE_STYLE: QueueStyle = 'advanced'

export type DemoFeaturesValue = FeatureFlagsValue<DemoFeatureId> & {
  conversationExport: ReturnType<typeof useExportSettings>
  highlight: string
  setHighlight: (id: string) => void
  palette: string
  setPalette: (id: string) => void
  /** Light, dark or match system. Shares the head script's key, so the top
   *  bar's theme button and the Settings dialog are one setting. */
  themeMode: ThemeMode
  setThemeMode: (mode: ThemeMode) => void
  /** The mode as it resolves now — what the top bar's button shows. */
  dark: boolean
  /** Standard or Wide, for every page. The chat's button and the Settings
   *  dialog are one setting. */
  contentWidth: ContentWidth
  setContentWidth: (width: ContentWidth) => void
  /** Appearance only: theme, palette, highlight and content width. The feature
   *  flags have their own `reset`, because the Settings dialog resets one section
   *  at a time and a reset in one must not silently undo the other. */
  resetAppearance: () => void
  /** How the conversation map is drawn once its switch is on. */
  mapStyle: ConversationMapStyle
  setMapStyle: (style: ConversationMapStyle) => void
  replySendActions: readonly ((typeof REPLY_SEND_ACTIONS)[number] & { disabled: boolean })[]
  replySendAction?: ReplySendAction
  disabledReplySendActions?: readonly ReplySendAction[]
  setReplySendAction: (action: ReplySendAction) => void
  /** The queue's look once the queue switch is on: full dock or strip. */
  queueStyle: QueueStyle
  setQueueStyle: (style: QueueStyle) => void
}

/** Owns the settings state and its persistence. Called once, by the app shell
 *  — which needs the flags in its own render as well as providing them below. */
export function useDemoFeatureState(
  exports: TenantExportSettings,
  tenantId: string,
  {
    canSteer,
    disabledReplySendActions,
    defaultQueueStyle = DEFAULT_QUEUE_STYLE,
  }: {
    canSteer?: boolean
    disabledReplySendActions?: readonly ReplySendAction[]
    /** What the queue style is until the viewer picks one. */
    defaultQueueStyle?: QueueStyle
  } = {},
): DemoFeaturesValue {
  const conversationExport = useExportSettings(exports, tenantId)
  const features = useFeatureFlags<DemoFeatureId>({
    catalogue: DEMO_CATALOGUE,
    storageKey: FEATURES_KEY,
  })
  const [palette, setPalette] = useStoredChoice({
    options: SHIPPED_PALETTES,
    fallback: DEFAULT_PALETTE,
    storageKey: PALETTE_KEY,
  })
  const [highlight, setHighlight] = useStoredChoice({
    options: SHIPPED_HIGHLIGHTS,
    fallback: DEFAULT_HIGHLIGHT,
    storageKey: HIGHLIGHT_KEY,
  })

  const [mapStyle, setMapStyle] = useStoredChoice<ConversationMapStyle>({
    options: CONVERSATION_MAP_STYLES.map(({ value }) => ({ id: value })),
    fallback: DEFAULT_MAP_STYLE,
    storageKey: CONVERSATION_MAP_STYLE_KEY,
  })

  const [preferredReplyAction, setReplySendAction] = useStoredChoice<ReplySendAction>({
    options: REPLY_SEND_ACTIONS,
    fallback: DEFAULT_REPLY_SEND_ACTION,
    storageKey: REPLY_SEND_ACTION_KEY,
  })

  const { options: replyOptions, action: replySendAction } = resolveReplySendOptions(
    preferredReplyAction,
    disabledReplySendActions,
    canSteer,
  )
  const replySendActions = REPLY_SEND_ACTIONS.flatMap((action) => {
    const option = replyOptions.find(({ id }) => id === action.id)
    return option ? [{ ...action, disabled: option.disabled }] : []
  })

  const [queueStyle, setQueueStyle] = useStoredChoice<QueueStyle>({
    options: QUEUE_STYLES.map(({ value }) => ({ id: value })),
    fallback: defaultQueueStyle,
    storageKey: QUEUE_STYLE_KEY,
  })

  // On <html>, next to dark/light: `body` paints var(--canvas), which resolves
  // at :root. index.html applies the same stored value before first paint so
  // a reload does not flash the default palette.
  usePaletteClass(palette)

  const theme = useThemeMode({ storageKey: THEME_MODE_KEY })
  const { width: contentWidth, setWidth: setContentWidth } = useContentWidth({
    storageKey: CONTENT_WIDTH_KEY,
  })

  return {
    ...features,
    conversationExport,
    // The map's style is a feature setting too, so it goes back with the rest.
    reset: () => {
      features.reset()
      setMapStyle(DEFAULT_MAP_STYLE)
      setReplySendAction(DEFAULT_REPLY_SEND_ACTION)
      setQueueStyle(defaultQueueStyle)
    },
    mapStyle,
    setMapStyle,
    replySendActions,
    replySendAction,
    disabledReplySendActions,
    setReplySendAction,
    queueStyle,
    setQueueStyle,
    palette,
    setPalette,
    highlight,
    setHighlight,
    themeMode: theme.mode,
    setThemeMode: theme.setMode,
    dark: theme.dark,
    contentWidth,
    setContentWidth,
    resetAppearance: () => {
      theme.setMode('system')
      setPalette(DEFAULT_PALETTE)
      setHighlight(DEFAULT_HIGHLIGHT)
      setContentWidth('standard')
    },
  }
}

/**
 * The composer's switches, read on their own — for the embedded widget, which
 * mounts outside the app shell's provider. Same catalogue and key, so the
 * choices made in the full app carry over.
 */
const DemoFeaturesContext = createContext<DemoFeaturesValue | null>(null)

export const DemoFeaturesProvider = DemoFeaturesContext.Provider

export function useDemoFeatures(): DemoFeaturesValue {
  const value = useContext(DemoFeaturesContext)
  if (!value) throw new Error('useDemoFeatures must be used inside DemoFeaturesProvider')
  return value
}
