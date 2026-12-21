import { createContext } from 'react'

/**
 * The place in a `PageBand` where a flow draws its steps. The band sets it and a
 * `Wizard` inside the band reads it; it is null anywhere else.
 */
export const PageBandSteps = createContext<HTMLElement | null>(null)
