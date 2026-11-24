import { createContext, useContext } from 'react'
import type { A2uiAction } from './types'
import type { SurfaceStore } from './processor'

/** What a drawn surface needs from the conversation it lives in. */
export type SurfacesContextValue = {
  store: SurfaceStore
  /** A button was pressed. `label` is what the transcript shows for it. */
  onAction: (action: A2uiAction, label: string) => void
}

const SurfacesContext = createContext<SurfacesContextValue | null>(null)

/** Hosts wrap the conversation in this, with `useChat`'s `surfaces` and
 *  `sendAction`. Without it, messages draw no surfaces. */
export const SurfacesProvider = SurfacesContext.Provider

export function useSurfaces(): SurfacesContextValue | null {
  return useContext(SurfacesContext)
}
