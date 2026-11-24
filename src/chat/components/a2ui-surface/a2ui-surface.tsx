import { useCallback, useSyncExternalStore, type ReactNode } from 'react'
import { Skeleton } from '../../../primitives/skeleton'
import {
  buildAction,
  isPath,
  resolve,
  useSurfaces,
  type A2uiComponent,
  type SurfaceState,
} from '../../engine/a2ui'
import { chatCatalog } from './catalog'
import type { A2uiSurfaceProps, CatalogEntryProps } from './types'

// Guards against a component that lists itself (or an ancestor) as a child.
const MAX_DEPTH = 24

/**
 * One agent-drawn surface. Walks the flat component list from `root`, reads
 * bindings from the surface's data model, and writes inputs back to it. Shows
 * a skeleton until `root` arrives — components can stream in any order.
 *
 * Reads its surface from `SurfacesProvider`; without one it draws nothing.
 */
export function A2uiSurface({ surfaceId, catalog = chatCatalog }: A2uiSurfaceProps) {
  const ctx = useSurfaces()
  const store = ctx?.store
  const surface = useSyncExternalStore(store?.subscribe ?? noopSubscribe, () =>
    store?.get(surfaceId),
  )

  const press = useCallback(
    (component: A2uiComponent, label: string) => {
      if (!ctx || !surface || surface.locked) return
      const action = buildAction(surface, component)
      if (action) ctx.onAction(action, action.userMessage ?? label ?? action.name)
    },
    [ctx, surface],
  )

  // Deleted, or never sent to this conversation.
  if (!ctx || !surface) return null

  if (!surface.components.root) {
    return (
      <div
        className="flex flex-col gap-2.5 rounded-surface border border-line bg-panel-solid p-4"
        aria-busy="true"
        aria-label="Loading"
      >
        <Skeleton className="h-4 w-2/5" />
        <Skeleton className="h-3 w-11/12" />
        <Skeleton className="h-3 w-3/4" />
      </div>
    )
  }

  const draw = (s: SurfaceState, id: unknown, depth: number): ReactNode => {
    const component = s.components[String(id)]
    if (!component || depth > MAX_DEPTH) return null
    const Entry = catalog[component.component]
    if (!Entry) return null
    const props: CatalogEntryProps = {
      component,
      surface: s,
      draw: (child) => draw(s, child, depth + 1),
      read: (v) => resolve(s, v),
      write: (binding, value) => {
        if (isPath(binding)) store!.write(s.id, binding['@path'], value)
      },
      press,
      locked: s.locked,
    }
    return <Entry key={component.id} {...props} />
  }

  return (
    <section aria-label="Assistant form" className="min-w-0">
      {draw(surface, 'root', 0)}
      {surface.locked && (
        <p className="mt-2 text-xs text-ink-soft" role="status">
          Sent. Waiting for the assistant…
        </p>
      )}
    </section>
  )
}

const noopSubscribe = () => () => {}
