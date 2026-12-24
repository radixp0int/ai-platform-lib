import type { ReactNode } from 'react'
import type { FeatureCatalogue, FeatureFlags } from '../../lib/settings/types'
import type { HighlightOption, PaletteOption } from '../../lib/settings/appearance'
import type { ContentWidth } from '../../lib/settings/content-width'
import type { ConversationMapStyle } from '../../lib/settings/conversation-map'
import type { QueueStyle } from '../../lib/settings/queue-style'
import type { ThemeMode } from '../../lib/settings/theme-mode'
import type { ButtonProps } from '../../primitives/button'

/**
 * Copy for a section heading. Every settings control takes these so a tenant
 * can retitle a section without forking the component; each has a sensible
 * default, so passing nothing is the normal case.
 */
export type SectionCopy = {
  /** Replaces the section's heading. */
  title?: string
  /** Replaces the line under the heading. */
  description?: string
}

export type FeatureTogglesProps<Id extends string = string> = {
  className?: string
  /** Which features exist, grouped, with their names and descriptions. */
  catalogue: FeatureCatalogue<Id>
  /** Whether each feature is on. */
  flags: FeatureFlags<Id>
  /** Called when one switch is changed. */
  onFlagChange?: (id: Id, on: boolean) => void
  /**
   * The old name of `onFlagChange`.
   * @deprecated Renamed to `onFlagChange`. Goes after one release.
   */
  onChange?: (id: Id, on: boolean) => void
  /** Rendered above the first section — preamble that belongs to the whole
   *  list rather than to one group. */
  intro?: string
  /**
   * Draw a vertical spine down the left with a node per section, the way the
   * demo narrates a turn in order. Off by default: it implies the sections are
   * a sequence, which is true of "before / in / after the answer" and false of
   * most settings groupings.
   */
  spine?: boolean
}

export type PalettePickerProps = (SectionCopy & {
  /** The palettes to offer. */
  options: PaletteOption[]
  /** Id of the palette in use. */
  value: string
  /** Called with the picked palette's id. */
  onValueChange?: (id: string) => void
  /**
   * The old name of `onValueChange`.
   * @deprecated Renamed to `onValueChange`. Goes after one release.
   */
  onChange?: (id: string) => void
}) & { className?: string }

export type HighlightPickerProps = (SectionCopy & {
  /** The highlight colours to offer. */
  options: HighlightOption[]
  /** Id of the colour in use. */
  value: string
  /** Called with the picked colour's id. */
  onValueChange?: (id: string) => void
  /**
   * The old name of `onValueChange`.
   * @deprecated Renamed to `onValueChange`. Goes after one release.
   */
  onChange?: (id: string) => void
  /**
   * A line drawn in the chosen highlight. Every `<mark>` inside it takes the
   * chosen colour. Defaults to a sample sentence; `null` leaves it out.
   */
  preview?: ReactNode
}) & { className?: string }

export type ThemeModePickerProps = (SectionCopy & {
  /** The mode in use. */
  value: ThemeMode
  /** Called with the picked mode. */
  onValueChange?: (mode: ThemeMode) => void
  /**
   * The old name of `onValueChange`.
   * @deprecated Renamed to `onValueChange`. Goes after one release.
   */
  onChange?: (mode: ThemeMode) => void
}) & { className?: string }

export type ContentWidthPickerProps = (SectionCopy & {
  /** The width in use. */
  value: ContentWidth
  /** Called with the picked width. */
  onValueChange?: (width: ContentWidth) => void
  /**
   * The old name of `onValueChange`.
   * @deprecated Renamed to `onValueChange`. Goes after one release.
   */
  onChange?: (width: ContentWidth) => void
  /** Said under the tiles below 1024px, where there is little margin to give
   *  back. `null` leaves it out. */
  narrowNote?: ReactNode
}) & { className?: string }

export type ConversationMapStylePickerProps = (SectionCopy & {
  /** The map style in use. */
  value: ConversationMapStyle
  /** Called with the picked style. */
  onValueChange?: (style: ConversationMapStyle) => void
  /**
   * The old name of `onValueChange`.
   * @deprecated Renamed to `onValueChange`. Goes after one release.
   */
  onChange?: (style: ConversationMapStyle) => void
  /** The name and the line under it for either style. A field left out keeps
   *  the English. */
  labels?: ConversationMapStyleLabels
}) & { className?: string }

export type ConversationMapStyleLabels = Partial<
  Record<ConversationMapStyle, { label?: string; hint?: string }>
>

export type QueueStylePickerProps = (SectionCopy & {
  /** The queue style in use. */
  value: QueueStyle
  /** Called with the picked style. */
  onValueChange?: (style: QueueStyle) => void
  /**
   * The old name of `onValueChange`.
   * @deprecated Renamed to `onValueChange`. Goes after one release.
   */
  onChange?: (style: QueueStyle) => void
  /** The name and the line under it for either style. A field left out keeps
   *  the English. */
  labels?: QueueStyleLabels
}) & { className?: string }

export type QueueStyleLabels = Partial<Record<QueueStyle, { label?: string; hint?: string }>>

export type ContentWidthToggleProps = Omit<
  ButtonProps,
  'children' | 'icon' | 'trailingIcon' | 'block' | 'value' | 'onChange' | 'aria-label'
> & {
  /** The width in use. */
  value: ContentWidth
  /** Called with the other width when pressed. */
  onValueChange?: (width: ContentWidth) => void
  /**
   * The old name of `onValueChange`.
   * @deprecated Renamed to `onValueChange`. Goes after one release.
   */
  onChange?: (width: ContentWidth) => void
  /** The button's name and tooltip while the width is Standard. */
  widenLabel?: string
  /** The button's name and tooltip while the width is Wide. */
  narrowLabel?: string
}

export type ProfileCardProps = {
  className?: string
  /** The person's name. */
  name: string
  /** Their email address, under the name. */
  email: string
  /** Drawn in the avatar. */
  initials: string
  /** A short pill after the name, such as the viewer's plan. */
  plan?: string
  /** Where "Manage account" goes. Leave it out to show no link. */
  manageHref?: string
  /** Words of that link. */
  manageLabel?: string
}

/** The parts of an answer the preview can show or hide. */
export type AnswerPreviewPart =
  'reasoning' | 'tools' | 'citations' | 'actions' | 'turnDetails' | 'followups'

/**
 * Every word the preview draws, including the sample answer. It is a picture of
 * an answer, so what it says should sound like the product it sits in.
 */
export type AnswerPreviewLabels = {
  /** The reasoning chip. */
  reasoning: string
  /** The tool chip's name. */
  tool: string
  /** The sample answer up to the citation marker. */
  answerLead: string
  /** The sample answer after the marker. It starts with its own punctuation. */
  answerRest: string
  /** The citation marker, shown when citations are on. */
  marker: string
  /** The one source chip. */
  source: string
  /** The source strip's accessible name. */
  sourcesName: string
  /** The action row's accessible name. */
  actionsName: string
  copy: string
  regenerate: string
  /** The thumbs-up icon's name. */
  goodAnswer: string
  /** The thumbs-down icon's name. */
  badAnswer: string
  /** The line the turn-details switch adds. */
  turnDetails: string
  /** The follow-up list's accessible name. */
  followupsName: string
  /** The follow-ups, in order. An empty list draws none. */
  followups: string[]
}

export type AnswerPreviewProps = {
  /** Which parts to draw. A part left out is shown. */
  show: Partial<Record<AnswerPreviewPart, boolean>>
  /** The heading and the preview's name. Default "Preview". */
  title?: string
  /** The words in the sample answer. A field left out keeps the English. */
  labels?: Partial<AnswerPreviewLabels>
  className?: string
}

export type SettingsDialogSection = {
  id: string
  /** The entry in the section list, and the pane's title. */
  label: string
  icon?: ReactNode
  /** One line under the pane's title. */
  description?: string
  content: ReactNode
  /** The footer's left button while this section is open. Leave it out for none. */
  reset?: { label: string; onReset: () => void }
}

export type SettingsDialogProps = {
  className?: string
  /** Whether the dialog is showing, controlled. */
  open: boolean
  /** Called with `false` when the reader closes it. */
  onOpenChange: (open: boolean) => void
  /** The sections listed at the side, each with its content. */
  sections: SettingsDialogSection[]
  /** The open section, controlled. Leave it out to let the dialog keep it. */
  section?: string
  /** The section to open first when `section` is not controlled. */
  defaultSection?: string
  /** Called with the id of the section picked. */
  onSectionChange?: (id: string) => void
  /** Default "Settings". It names the dialog. */
  title?: string
  /** The section list's accessible name. Default "Settings sections", that is
   *  the title and " sections". */
  sectionsLabel?: string
  /** A note at the foot of the section list. Hidden below 900px. */
  footnote?: ReactNode
  /** The note beside Done. Default "Saved"; `null` leaves it out. */
  status?: ReactNode
  /** Words on the button that closes the dialog. */
  doneLabel?: string
}
