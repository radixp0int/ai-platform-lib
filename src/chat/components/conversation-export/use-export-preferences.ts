import { useEffect, useRef, useState } from 'react'
import {
  resolveConversationExports,
  type ConversationExportPolicy,
  type ConversationExportSettingsProps,
  type ExportPreferences,
} from './settings'

export type ExportSnapshot = { policy: ConversationExportPolicy; values: ExportPreferences }
export type ExportPreferenceStore = {
  load: (scope: string, signal: AbortSignal) => Promise<ExportSnapshot>
  /** Return the authoritative snapshot after the server has accepted the patch. */
  save?: (scope: string, changes: ExportPreferences, signal: AbortSignal) => Promise<ExportSnapshot>
}

type RequestState = {
  scope: string
  store: ExportPreferenceStore
  controller: AbortController
  snapshot?: ExportSnapshot
  status: 'loading' | 'ready' | 'saving' | 'error'
  error?: unknown
}

/** Supply a stable store and a scope unique to the viewer and organization. */
export function useExportPreferences(scope: string, store: ExportPreferenceStore) {
  const [request, setRequest] = useState<RequestState>()
  const pending = useRef<AbortController | null>(null)
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    const start = { scope, store, controller }
    setRequest({ ...start, status: 'loading' })
    async function load() {
      try {
        const snapshot = await store.load(scope, controller.signal)
        if (!controller.signal.aborted) setRequest({ ...start, snapshot, status: 'ready' })
      } catch (error) {
        if (!controller.signal.aborted) setRequest({ ...start, status: 'error', error })
      }
    }
    void load()
    return () => controller.abort()
  }, [scope, store, revision])

  const active = request?.scope === scope && request.store === store ? request : undefined
  const save = store.save
  const props: ConversationExportSettingsProps = {
    policy: active?.snapshot?.policy ?? null,
    values: active?.snapshot?.values ?? null,
    onValueChange:
      active?.status === 'ready' && save
        ? async (changes) => {
            const { controller } = active
            if (controller.signal.aborted || pending.current === controller) return
            pending.current = controller
            setRequest({ ...active, status: 'saving' })
            try {
              const snapshot = await save(scope, changes, controller.signal)
              if (!controller.signal.aborted) setRequest({ ...active, snapshot, status: 'ready' })
            } catch (error) {
              // A failed write may mean permissions changed. Reload before offering exports again.
              if (!controller.signal.aborted)
                setRequest({ scope, store, controller, status: 'error', error })
            } finally {
              if (pending.current === controller) pending.current = null
            }
          }
        : undefined,
  }
  // Also under its old name for a release, for a host that calls `props.onChange`.
  props.onChange = props.onValueChange
  return {
    props,
    ...resolveConversationExports(props),
    status: active?.status ?? 'loading',
    error: active?.error,
    reload: () => setRevision((n) => n + 1),
  }
}
