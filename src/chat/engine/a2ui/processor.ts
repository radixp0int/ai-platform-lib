// Applies A2UI messages to surfaces, and resolves bindings against them.
//
// Pure functions plus one small store. The store sits outside React state on
// purpose: an input writes to its surface's data model on every keystroke, and
// that must re-render the one surface, never the transcript around it.

import {
  A2UI_VERSION,
  type A2uiAction,
  type A2uiComponent,
  type A2uiError,
  type A2uiEventAction,
  type A2uiPath,
  type A2uiServerMessage,
  type SurfaceState,
} from './types'

// --- JSON Pointer ------------------------------------------------------------

function keys(pointer: string): string[] {
  if (!pointer || pointer === '/') return []
  return pointer
    .replace(/^\//, '')
    .split('/')
    .map((k) => k.replace(/~1/g, '/').replace(/~0/g, '~'))
}

/** Reads `pointer` from `model`. Missing segments read as undefined. */
export function readPath(model: unknown, pointer: string): unknown {
  let at: unknown = model
  for (const k of keys(pointer)) {
    if (at == null || typeof at !== 'object') return undefined
    at = (at as Record<string, unknown>)[k]
  }
  return at
}

/** Returns a copy of `model` with `value` at `pointer`. `null` deletes the key;
 *  the root pointer replaces the whole model. */
export function writePath(
  model: Record<string, unknown>,
  pointer: string,
  value: unknown,
): Record<string, unknown> {
  const ks = keys(pointer)
  if (ks.length === 0) return value && typeof value === 'object' ? { ...(value as object) } : {}
  const out: Record<string, unknown> = { ...model }
  let at = out
  for (const k of ks.slice(0, -1)) {
    const next = at[k]
    at[k] = next && typeof next === 'object' ? { ...(next as object) } : {}
    at = at[k] as Record<string, unknown>
  }
  const last = ks[ks.length - 1]
  if (value === null) delete at[last]
  else at[last] = value
  return out
}

export function isPath(value: unknown): value is A2uiPath {
  return !!value && typeof value === 'object' && typeof (value as A2uiPath)['@path'] === 'string'
}

/** A literal stays itself; a binding reads the model. */
export function resolve(surface: SurfaceState, value: unknown): unknown {
  return isPath(value) ? readPath(surface.dataModel, value['@path']) : value
}

// --- Messages ----------------------------------------------------------------

/**
 * Accepts the component keys from before the Nov 2026 rename (`catalogId`)
 * alongside the current ones (`@catalogId`). The backend can upgrade its SDK
 * first without breaking the chat; drop this once both sides are on the new
 * keys.
 */
function normalize(component: A2uiComponent): A2uiComponent {
  if (!('catalogId' in component) || '@catalogId' in component) return component
  const { catalogId, ...rest } = component
  return { ...rest, '@catalogId': catalogId as string }
}

function withComponents(surface: SurfaceState, list: A2uiComponent[] = []): SurfaceState {
  const components = { ...surface.components }
  for (const c of list) components[c.id] = normalize(c)
  return { ...surface, components }
}

export type ApplyResult = {
  surfaces: Record<string, SurfaceState>
  /** Surfaces this message created, in order. */
  created: string[]
  error?: A2uiError
}

/** Applies one message. A bad message leaves `surfaces` as it was and says why. */
export function applyMessage(
  surfaces: Record<string, SurfaceState>,
  message: A2uiServerMessage,
): ApplyResult {
  const fail = (error: A2uiError): ApplyResult => ({ surfaces, created: [], error })
  if (message.version !== A2UI_VERSION)
    return fail({
      code: 'VALIDATION_FAILED',
      message: `A2UI version "${message.version}" is not supported; this chat reads "${A2UI_VERSION}".`,
    })

  if ('createSurface' in message) {
    const c = message.createSurface
    if (surfaces[c.surfaceId])
      return fail({
        code: 'INTEGRITY_ERROR',
        message: `Surface "${c.surfaceId}" already exists.`,
        surfaceId: c.surfaceId,
      })
    const fresh: SurfaceState = {
      id: c.surfaceId,
      catalogId: c.catalogId,
      components: {},
      // The data model is applied before the components, as the spec says.
      dataModel: { ...c.dataModel },
      locked: false,
      revision: 0,
    }
    return {
      surfaces: { ...surfaces, [c.surfaceId]: withComponents(fresh, c.components) },
      created: [c.surfaceId],
    }
  }

  const id =
    'updateComponents' in message
      ? message.updateComponents.surfaceId
      : 'updateDataModel' in message
        ? message.updateDataModel.surfaceId
        : 'deleteSurface' in message
          ? message.deleteSurface.surfaceId
          : undefined
  if (id === undefined) return fail({ code: 'VALIDATION_FAILED', message: 'Unknown A2UI message.' })
  const surface = surfaces[id]
  if (!surface)
    return fail({ code: 'INTEGRITY_ERROR', message: `No surface "${id}".`, surfaceId: id })

  if ('deleteSurface' in message) {
    const { [id]: _gone, ...rest } = surfaces
    return { surfaces: rest, created: [] }
  }

  // Any update from the agent answers the action that locked the surface.
  const next =
    'updateComponents' in message
      ? withComponents(surface, message.updateComponents.components)
      : {
          ...surface,
          dataModel: writePath(
            surface.dataModel,
            message.updateDataModel.path ?? '/',
            message.updateDataModel.value,
          ),
        }
  return {
    surfaces: { ...surfaces, [id]: { ...next, locked: false, revision: surface.revision + 1 } },
    created: [],
  }
}

/** Builds the action a button press sends, with its context resolved now —
 *  what the form said at the moment of the press, not later. */
export function buildAction(
  surface: SurfaceState,
  component: A2uiComponent,
  now = new Date(),
): A2uiAction | undefined {
  const action = component.action as A2uiEventAction | undefined
  if (!action?.event?.name) return undefined
  const context: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(action.event.context ?? {})) context[k] = resolve(surface, v)
  return {
    name: action.event.name,
    surfaceId: surface.id,
    sourceComponentId: component.id,
    timestamp: now.toISOString(),
    context,
    ...(action.event.userMessage ? { userMessage: action.event.userMessage } : {}),
  }
}

// --- Store -------------------------------------------------------------------

type Listener = () => void

/**
 * Every surface in one conversation. Subscribe per surface with
 * `useSyncExternalStore`; a change to one surface notifies all listeners, but
 * a surface whose snapshot did not change does not re-render.
 */
export class SurfaceStore {
  private surfaces: Record<string, SurfaceState> = {}
  private listeners = new Set<Listener>()

  subscribe = (listener: Listener) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  get = (id: string): SurfaceState | undefined => this.surfaces[id]

  private set(next: Record<string, SurfaceState>) {
    this.surfaces = next
    for (const l of this.listeners) l()
  }

  /** Applies messages in arrival order. Each fails on its own; the rest still
   *  apply. Returns the surfaces created and the errors met. */
  apply(messages: A2uiServerMessage[]): { created: string[]; errors: A2uiError[] } {
    let surfaces = this.surfaces
    const created: string[] = []
    const errors: A2uiError[] = []
    for (const m of messages) {
      const r = applyMessage(surfaces, m)
      surfaces = r.surfaces
      created.push(...r.created)
      if (r.error) errors.push(r.error)
    }
    if (surfaces !== this.surfaces) this.set(surfaces)
    return { created, errors }
  }

  /** Two-way binding: an input writes its value into the local model. */
  write(id: string, pointer: string, value: unknown) {
    const s = this.surfaces[id]
    if (!s || s.locked) return
    this.set({
      ...this.surfaces,
      [id]: { ...s, dataModel: writePath(s.dataModel, pointer, value), revision: s.revision + 1 },
    })
  }

  lock(id: string) {
    const s = this.surfaces[id]
    if (!s || s.locked) return
    this.set({ ...this.surfaces, [id]: { ...s, locked: true, revision: s.revision + 1 } })
  }

  clear() {
    this.set({})
  }
}
