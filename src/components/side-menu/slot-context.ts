import { createContext, useContext } from 'react'

export type Slots = {
  panel: HTMLElement | null
  setPanel: (element: HTMLElement | null) => void
  /** Where a page's own button goes at the end of the panel's heading. */
  action: HTMLElement | null
  setAction: (element: HTMLElement | null) => void
}

export const SlotsContext = createContext<Slots | null>(null)

/** For `SideMenu`: where to report the container under its panel's content. Null outside a provider. */
export function useSideMenuSlots() {
  return useContext(SlotsContext)
}

/**
 * Whether the menu panel's heading is on screen to hold an `InSideMenu` action.
 * False while the panel is shut or showing All apps, and outside a
 * `SideMenuSlotProvider`: a page whose action has to stay in reach draws its
 * own button then.
 */
export function useSideMenuHeadingShown() {
  return useContext(SlotsContext)?.action != null
}
