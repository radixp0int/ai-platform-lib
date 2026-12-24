import type { Persona } from '../../engine/types'

export type PersonaMenuProps = {
  className?: string
  /** The personas to choose from. */
  personas: Persona[]
  /** Id of the one in use. */
  personaId?: string
  /** Called with the picked persona's id. */
  onPersonaChange?: (id: string) => void
  /**
   * The old name of `personaId`.
   * @deprecated Renamed to `personaId`. Goes after one release.
   */
  persona?: string
  /**
   * The old name of `onPersonaChange`.
   * @deprecated Renamed to `onPersonaChange`. Goes after one release.
   */
  onChange?: (id: string) => void
  /**
   * Compact renders an icon-only trigger — the label doesn't fit the widget
   * row. Independent of this: the non-compact pill also collapses to an
   * icon on its own once its ancestor `@container/composer` (see `Composer`)
   * is too narrow for it — no prop for that, it's CSS-only.
   */
  compact: boolean
}
