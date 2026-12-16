import {
  AnswerPreview,
  ContentWidthPicker,
  ConversationMapStylePicker,
  FeatureToggles,
  HighlightPicker,
  PalettePicker,
  ProfileCard,
  SettingsDialog,
  ThemeModePicker,
} from '../../components/settings'
import { DEMO_USER } from '../../fixtures/platform/user'
import { SHIPPED_HIGHLIGHTS, SHIPPED_PALETTES } from '../../lib/settings/appearance'
import { SlidersIcon, UserIcon } from '../../primitives/icons'
import { DEMO_APPEARANCE, DEMO_CATALOGUE, useDemoFeatures } from './settings-state'

/** The dialog's sections. `features` is there on the chat page only. */
export type DemoSettingsSection = 'look' | 'features' | 'exports' | 'tenant-exports'

/** The catalogue in two parts, so the map's style can sit between them. */
const LONG_CHAT = DEMO_CATALOGUE.filter((section) => section.id === 'long')
const TURN_FEATURES = DEMO_CATALOGUE.filter((section) => section.id !== 'long')

/**
 * The demo's Settings: one dialog for the viewer's profile and look, and for
 * what an answer shows. It is this app's arrangement of `components/settings`
 * — which sections, in what order, with which copy — and owns no control.
 *
 * Centred rather than docked to an edge: the Answer features pane carries its
 * own preview answer, so the conversation behind the dialog no longer has to
 * stay in view for a switch to make sense.
 *
 * Export preferences also apply to Chat history. Tenant controls require an admin callback.
 */
export function DemoSettingsDialog({
  open,
  onClose,
  section,
  onSectionChange,
  features = true,
  showExports = false,
}: {
  open: boolean
  onClose: () => void
  /** Controlled. Leave it out to let the dialog keep its own. */
  section?: DemoSettingsSection
  onSectionChange?: (section: DemoSettingsSection) => void
  /** Whether it has the Answer features section. Defaults to true. */
  features?: boolean
  showExports?: boolean
}) {
  const demo = useDemoFeatures()

  return (
    <SettingsDialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      section={section}
      onSectionChange={(id) => onSectionChange?.(id as DemoSettingsSection)}
      footnote={
        section === 'tenant-exports'
          ? 'Applies to this organization.'
          : section === 'exports'
            ? 'Your organization can manage these options.'
            : features
              ? 'Saved on this device. Your admin can turn some features off for everyone.'
              : 'Saved on this device.'
      }
      sections={[
        {
          id: 'look',
          label: 'Profile and look',
          icon: <UserIcon />,
          description: 'Your profile and how the app looks.',
          reset: { label: 'Reset appearance', onReset: demo.resetAppearance },
          content: (
            <div className="divide-y divide-line *:py-5 *:first:pt-0 *:last:pb-0">
              {/* Wrapped: the stack's padding lands on its children, and the
                  card has padding of its own. */}
              <div>
                <ProfileCard {...DEMO_USER} manageHref="#account" />
              </div>
              <ThemeModePicker value={demo.themeMode} onChange={demo.setThemeMode} />
              <ContentWidthPicker value={demo.contentWidth} onChange={demo.setContentWidth} />
              {DEMO_APPEARANCE.palette.show && (
                <PalettePicker
                  options={SHIPPED_PALETTES}
                  value={demo.palette}
                  onChange={demo.setPalette}
                  title={DEMO_APPEARANCE.palette.title}
                  description={DEMO_APPEARANCE.palette.description}
                />
              )}
              {DEMO_APPEARANCE.highlight.show && (
                <HighlightPicker
                  options={SHIPPED_HIGHLIGHTS}
                  value={demo.highlight}
                  onChange={demo.setHighlight}
                  title={DEMO_APPEARANCE.highlight.title}
                  description={DEMO_APPEARANCE.highlight.description}
                />
              )}
            </div>
          ),
        },
        ...(features
          ? [
              {
                id: 'features',
                label: 'Answer features',
                icon: <SlidersIcon />,
                description: 'Choose what an answer shows. The preview updates as you go.',
                reset: { label: 'Reset to defaults', onReset: demo.reset },
                content: (
                  // Beside each other once the pane is wide enough for both; the
                  // preview stays in view while the switches scroll.
                  <div className="grid gap-6 @min-[600px]:grid-cols-[minmax(0,1fr)_280px]">
                    <div className="flex flex-col gap-4">
                      {/* The map's style sits under its own switch, not at the end
                          of the list, so turning it on shows what it opens. */}
                      <FeatureToggles
                        catalogue={LONG_CHAT}
                        flags={demo.flags}
                        onChange={demo.setFlag}
                      />
                      {demo.flags.map && (
                        <ConversationMapStylePicker
                          value={demo.mapStyle}
                          onChange={demo.setMapStyle}
                          description="Where the map goes, and how it opens."
                        />
                      )}
                      <div className="border-t border-line pt-4">
                        <FeatureToggles
                          catalogue={TURN_FEATURES}
                          flags={demo.flags}
                          onChange={demo.setFlag}
                        />
                      </div>
                    </div>
                    <AnswerPreview
                      className="self-start @min-[600px]:sticky @min-[600px]:top-0"
                      show={{
                        reasoning: demo.flags.thinking,
                        tools: demo.flags.tools,
                        citations: demo.flags.sources,
                        actions: demo.flags.actions,
                        turnDetails: demo.flags.trace,
                        followups: demo.flags.followups,
                      }}
                    />
                  </div>
                ),
              },
            ]
          : []),
        ...(showExports ? demo.conversationExport.sections : []),
      ]}
    />
  )
}
