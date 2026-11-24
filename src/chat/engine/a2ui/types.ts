// A2UI v1.0 — the subset the chat reads and writes.
//
// This folder is the only code that knows the A2UI wire format. Everything
// else in the library sees `SurfaceState` and `SurfaceAction`, so a spec change
// (the Nov 2026 `@`-key rename, say) lands here and nowhere else.
//
// Spec: https://a2ui.org/specification/v1.0-a2ui/

/** The only spec version this renderer accepts. */
export const A2UI_VERSION = '1.0'

/** The v1.0 basic catalog. */
export const A2UI_BASIC_CATALOG = 'https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json'

/** A value read from the surface's data model rather than written inline. */
export type A2uiPath = { '@path': string }

/** Any property that may be a literal or a binding. */
export type A2uiDynamic<T> = T | A2uiPath

/** One component in the flat list. Its type-specific props sit beside `id`. */
export type A2uiComponent = {
  id: string
  /** The catalog name — "Text", "Card", "ChoicePicker". */
  component: string
  '@catalogId'?: string
  [prop: string]: unknown
}

/** What a button sends back. `context` values may be bindings. */
export type A2uiEventAction = {
  event: {
    name: string
    context?: Record<string, unknown>
    /** What the transcript shows for the press — "Submitted · Dispute a charge". */
    userMessage?: string
  }
}

export type CreateSurface = {
  surfaceId: string
  catalogId?: string
  components?: A2uiComponent[]
  dataModel?: Record<string, unknown>
  sendDataModel?: boolean
}
export type UpdateComponents = { surfaceId: string; components: A2uiComponent[] }
export type UpdateDataModel = { surfaceId: string; path?: string; value: unknown }
export type DeleteSurface = { surfaceId: string }

/** One agent → renderer message. Exactly one of the four keys is set. */
export type A2uiServerMessage = { version: string } & (
  | { createSurface: CreateSurface }
  | { updateComponents: UpdateComponents }
  | { updateDataModel: UpdateDataModel }
  | { deleteSurface: DeleteSurface }
)

/** The renderer → agent message a button press produces. */
export type A2uiAction = {
  name: string
  surfaceId: string
  sourceComponentId: string
  /** ISO 8601. */
  timestamp: string
  context: Record<string, unknown>
  userMessage?: string
}

/** What this chat can draw, sent with every request. A host that sends none
 *  gets text-only answers. */
export type A2uiRendererCapabilities = {
  [A2UI_VERSION]: { supportedCatalogIds: string[] }
}

/** Spec error codes the processor reports. */
export type A2uiErrorCode = 'VALIDATION_FAILED' | 'INTEGRITY_ERROR'

export type A2uiError = {
  code: A2uiErrorCode
  message: string
  surfaceId?: string
}

/** One surface as the chat sees it. */
export type SurfaceState = {
  id: string
  catalogId?: string
  /** By id. Order does not matter; `root` is where drawing starts. */
  components: Record<string, A2uiComponent>
  dataModel: Record<string, unknown>
  /** An action was sent and the agent has not answered it yet. */
  locked: boolean
  /** Bumped on every change, so a subscriber can tell a new snapshot. */
  revision: number
}
