import { createContext, useContext } from 'react'
import type { Highlight, Source } from './types'

/**
 * Lets any citation chip deep inside a message open the reference frame
 * owned by the surface (App or ChatWidget) without prop drilling — the same
 * pattern as uiSize. The default is a no-op so ChatMessage renders safely
 * outside a provider. `highlights` (optional) carries the answer's supporting
 * passages so the reference frame can highlight them in each source doc.
 */
/** Whether the answer cites a source: it does unless marked `used: false`. */
export const isCited = (source: Source) => source.used !== false

/** The sources an answer cites. */
export function citedSources(sources: Source[] = []): Source[] {
  return sources.filter(isCited)
}

export type CiteHandler = (sources: Source[], id: number, highlights?: Highlight[]) => void

const CitationsContext = createContext<CiteHandler>(() => {})

/** Sets what happens when a citation chip under it is pressed. */
export const CitationsProvider = CitationsContext.Provider

/** The handler for a pressed citation chip, set by the nearest `CitationsProvider`. */
export function useCite(): CiteHandler {
  return useContext(CitationsContext)
}
