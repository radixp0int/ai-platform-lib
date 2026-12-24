import type { ButtonHTMLAttributes, HTMLAttributes, ReactNode, Ref } from 'react'

export type TabsOrientation = 'horizontal' | 'vertical'
export type TabsActivationMode = 'automatic' | 'manual'
/**
 * `line` (default) underlines the selected tab with a rounded brand bar;
 * `segmented` raises it out of a tinted track, for switching views of one
 * thing.
 */
export type TabsListVariant = 'line' | 'segmented' | 'unstyled'

export type TabsProps = Omit<HTMLAttributes<HTMLDivElement>, 'defaultValue' | 'onChange'> & {
  /** The selected tab, controlled. `null` for none. */
  value?: string | null
  /** The tab selected at first, uncontrolled. */
  defaultValue?: string | null
  /** Called with the newly selected tab's value. */
  onValueChange?: (value: string | null) => void
  /** Selecting the active trigger again clears the value. */
  allowDeselect?: boolean
  /** A row (`horizontal`, the default) or a column; sets which arrow keys move between tabs. */
  orientation?: TabsOrientation
  /** `automatic` (the default) selects as the arrows move; `manual` waits for Enter or Space. */
  activationMode?: TabsActivationMode
  children: ReactNode
}

export type TabsListProps = HTMLAttributes<HTMLDivElement> & {
  /** How the selected tab is marked. Defaults to `line`. */
  variant?: TabsListVariant
  ref?: Ref<HTMLDivElement>
}

export type TabsTriggerProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value'> & {
  /** Matches this trigger to its `TabsContent`. */
  value: string
  /** A leading glyph, sized by the caller (15–16px). Decorative: the label names the tab. */
  icon?: ReactNode
  /** A trailing count ("128"), in a pill that takes the selected tab's colour. */
  count?: ReactNode
  /** Override the controlled panel id, or disable aria-controls for externally rendered panels. */
  controls?: string | false
}

export type TabsContentProps = HTMLAttributes<HTMLDivElement> & {
  /** Matches this panel to its `TabsTrigger`. */
  value: string
}
