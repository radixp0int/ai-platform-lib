import type { ReactNode } from 'react'
import type { A2uiComponent, SurfaceState } from '../../engine/a2ui'

export type A2uiSurfaceProps = {
  surfaceId: string
  /** Defaults to the chat catalog. Pass your own to add or replace components. */
  catalog?: Catalog
}

/** What one catalog entry gets to draw itself with. */
export type CatalogEntryProps = {
  component: A2uiComponent
  surface: SurfaceState
  /** Draws a child by id. */
  draw: (id: unknown) => ReactNode
  /** A literal stays itself; a `{ "@path" }` binding reads the data model. */
  read: (value: unknown) => unknown
  /** Two-way binding: writes an input's value at the binding's path. */
  write: (binding: unknown, value: unknown) => void
  /** A button was pressed. */
  press: (component: A2uiComponent, label: string) => void
  /** An action was sent and the agent has not answered yet. */
  locked: boolean
}

/** A2UI component name → how to draw it. Names the agent sends that are not
 *  here draw nothing. */
export type Catalog = Record<string, (props: CatalogEntryProps) => ReactNode>
