import { useId, useMemo } from 'react'
import {
  AnswerPreview,
  ContentWidthPicker,
  ConversationMapStylePicker,
  FeatureToggles,
  QueueStylePicker,
  HighlightPicker,
  PalettePicker,
  ProfileCard,
  SettingsDialog,
  ThemeModePicker,
  type AnswerPreviewLabels,
  type ConversationMapStyleLabels,
  type QueueStyleLabels,
} from '../../components/settings'
import { DEMO_USER } from '../../fixtures/platform/user'
import { SHIPPED_HIGHLIGHTS, SHIPPED_PALETTES } from '../../lib/settings/appearance'
import { SlidersIcon, UserIcon } from '../../primitives/icons'
import { Select } from '../../primitives/select'
import {
  DEMO_APPEARANCE,
  DEMO_CATALOGUE,
  useDemoFeatures,
  withCatalogueCopy,
  type DemoCatalogueCopy,
} from './settings-state'

/** The dialog's sections. `features` is there on the chat page only. */
export type DemoSettingsSection = 'look' | 'features' | 'exports' | 'tenant-exports'

/**
 * Every word the dialog's own arrangement adds, on top of what each control
 * brings. All of it is optional: a field left out keeps the English in
 * `DEFAULT_SETTINGS_COPY`, so `copy={{ featuresLabel: 'Assistant' }}` is enough.
 * `catalogue` retitles the switches and their groups.
 */
export type DemoSettingsCopy = {
  /** The dialog's name. */
  title: string
  /** The section list's accessible name. */
  sectionsLabel: string
  lookLabel: string
  lookDescription: string
  resetAppearance: string
  featuresLabel: string
  featuresDescription: string
  resetFeatures: string
  /** The line under the map-style tiles. */
  mapStyleDescription: string
  replySendActionLabel?: string
  /** The line under the queue-style tiles. */
  queueStyleDescription: string
  /** The foot of the section list on the chat page. */
  footnoteFeatures: string
  /** The foot of the section list away from the chat page. */
  footnote: string
  /** The foot of the section list on Conversation export. */
  footnoteExports: string
  /** The foot of the section list on Tenant exports. */
  footnoteTenantExports: string
  /** The note beside Done. `null` leaves it out. */
  status: string | null
  doneLabel: string
  /** The titles, descriptions, labels and hints of the Chat features pane. */
  catalogue: DemoCatalogueCopy
  /** The sample answer beside the switches. */
  previewTitle: string
  preview: Partial<AnswerPreviewLabels>
  mapStyles: ConversationMapStyleLabels
  queueStyles: QueueStyleLabels
}

const DEFAULT_SETTINGS_COPY = {
  title: 'Settings',
  lookLabel: 'Profile and look',
  lookDescription: 'Your profile and how the app looks.',
  resetAppearance: 'Reset appearance',
  featuresLabel: 'Chat features',
  featuresDescription: 'Choose what the chat shows and does. The preview updates as you go.',
  resetFeatures: 'Reset to defaults',
  mapStyleDescription: 'Where the map goes, and how it opens.',
  replySendActionLabel: 'Default while replying',
  queueStyleDescription: 'Pick how your waiting messages appear.',
  footnoteFeatures: 'Saved on this device. Your admin can turn some features off for everyone.',
  footnote: 'Saved on this device.',
  footnoteExports: 'Your organization can manage these options.',
  footnoteTenantExports: 'Applies to this organization.',
  status: 'Saved',
  doneLabel: 'Done',
  previewTitle: 'Preview',
}

/**
 * The demo's Settings: one dialog for the viewer's profile and look, and for
 * what an answer shows. It is this app's arrangement of `components/settings`
 * — which sections, in what order, with which copy — and owns no control.
 *
 * Centred rather than docked to an edge: the Chat features pane carries its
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
  copy,
}: {
  open: boolean
  onClose: () => void
  /** Controlled. Leave it out to let the dialog keep its own. */
  section?: DemoSettingsSection
  onSectionChange?: (section: DemoSettingsSection) => void
  /** Whether it has the Chat features section. Defaults to true. */
  features?: boolean
  showExports?: boolean
  /** Any of the dialog's words. A field left out keeps the English. */
  copy?: Partial<DemoSettingsCopy>
}) {
  const demo = useDemoFeatures()
  const replyHelpId = useId()
  const replyAction = demo.replySendActions.find(({ id }) => id === demo.replySendAction)
  const hasDisabledActions = demo.replySendActions.some(({ disabled }) => disabled)
  const t = { ...DEFAULT_SETTINGS_COPY, ...copy }
  // Keep each choice beside the feature it controls: the map's and the queue's
  // styles under their own switches.
  const { longChat, composerFeatures, turnFeatures } = useMemo(() => {
    const catalogue = withCatalogueCopy(DEMO_CATALOGUE, copy?.catalogue)
    return {
      longChat: catalogue.filter((section) => section.id === 'long'),
      composerFeatures: catalogue.filter((section) => section.id === 'composer'),
      turnFeatures: catalogue.filter(
        (section) => section.id !== 'long' && section.id !== 'composer',
      ),
    }
  }, [copy?.catalogue])

  return (
    <SettingsDialog
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={t.title}
      sectionsLabel={copy?.sectionsLabel}
      status={t.status}
      doneLabel={t.doneLabel}
      section={section}
      onSectionChange={(id) => onSectionChange?.(id as DemoSettingsSection)}
      footnote={
        section === 'tenant-exports'
          ? t.footnoteTenantExports
          : section === 'exports'
            ? t.footnoteExports
            : features
              ? t.footnoteFeatures
              : t.footnote
      }
      sections={[
        {
          id: 'look',
          label: t.lookLabel,
          icon: <UserIcon />,
          description: t.lookDescription,
          reset: { label: t.resetAppearance, onReset: demo.resetAppearance },
          content: (
            <div className="divide-y divide-line *:py-5 *:first:pt-0 *:last:pb-0">
              {/* Wrapped: the stack's padding lands on its children, and the
                  card has padding of its own. */}
              <div>
                <ProfileCard {...DEMO_USER} manageHref="#account" />
              </div>
              <ThemeModePicker value={demo.themeMode} onValueChange={demo.setThemeMode} />
              <ContentWidthPicker value={demo.contentWidth} onValueChange={demo.setContentWidth} />
              {DEMO_APPEARANCE.palette.show && (
                <PalettePicker
                  options={SHIPPED_PALETTES}
                  value={demo.palette}
                  onValueChange={demo.setPalette}
                  title={DEMO_APPEARANCE.palette.title}
                  description={DEMO_APPEARANCE.palette.description}
                />
              )}
              {DEMO_APPEARANCE.highlight.show && (
                <HighlightPicker
                  options={SHIPPED_HIGHLIGHTS}
                  value={demo.highlight}
                  onValueChange={demo.setHighlight}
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
                label: t.featuresLabel,
                icon: <SlidersIcon />,
                description: t.featuresDescription,
                reset: { label: t.resetFeatures, onReset: demo.reset },
                content: (
                  // Beside each other once the pane is wide enough for both; the
                  // preview stays in view while the switches scroll.
                  <div className="grid gap-6 @min-[600px]:grid-cols-[minmax(0,1fr)_280px]">
                    <div className="flex flex-col gap-4">
                      {/* The map's style sits under its own switch, not at the end
                          of the list, so turning it on shows what it opens. */}
                      <FeatureToggles
                        catalogue={longChat}
                        flags={demo.flags}
                        onFlagChange={demo.setFlag}
                      />
                      {demo.flags.map && (
                        <ConversationMapStylePicker
                          value={demo.mapStyle}
                          onValueChange={demo.setMapStyle}
                          description={t.mapStyleDescription}
                          labels={copy?.mapStyles}
                        />
                      )}
                      <div className="flex flex-col gap-4 border-t border-line pt-4">
                        <FeatureToggles
                          catalogue={composerFeatures}
                          flags={demo.flags}
                          onFlagChange={demo.setFlag}
                        />
                        {demo.flags.queue && (
                          <>
                            <div className="space-y-1">
                              <Select
                                label={t.replySendActionLabel}
                                value={replyAction?.id ?? null}
                                disabled={!replyAction}
                                placeholder="No actions available"
                                aria-describedby={replyHelpId}
                                options={demo.replySendActions.map(({ id, label, disabled }) => ({
                                  value: id,
                                  label,
                                  disabled,
                                }))}
                                onValueChange={(value) => {
                                  const choice = demo.replySendActions.find(
                                    ({ id, disabled }) => id === value && !disabled,
                                  )
                                  if (choice) demo.setReplySendAction(choice.id)
                                }}
                              />
                              <p id={replyHelpId} className="text-xs text-ink-soft">
                                {replyAction?.hint ??
                                  'No actions are available, so your draft sends once the reply finishes.'}
                                {replyAction &&
                                  hasDisabledActions &&
                                  ' Your organization has disabled some actions.'}
                              </p>
                            </div>
                            <QueueStylePicker
                              value={demo.queueStyle}
                              onValueChange={demo.setQueueStyle}
                              description={t.queueStyleDescription}
                              labels={copy?.queueStyles}
                            />
                          </>
                        )}
                      </div>
                      <div className="border-t border-line pt-4">
                        <FeatureToggles
                          catalogue={turnFeatures}
                          flags={demo.flags}
                          onFlagChange={demo.setFlag}
                        />
                      </div>
                    </div>
                    <AnswerPreview
                      title={t.previewTitle}
                      labels={copy?.preview}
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
