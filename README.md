# ai-platform-lib

The AI platform's component library, its brand and its designs. One package,
one Storybook. What has changed, newest first, is in
[RELEASE_NOTES.md](RELEASE_NOTES.md). If you forked the library or copied from
it earlier, [UPGRADING.md](UPGRADING.md) says what to change.

```sh
npm install
npm run storybook        # http://localhost:6006
```

## Layout

```
brand/         the palettes, the Tailwind bridge, fonts — and stories that show them
designs/       saved design canvases the library is built from
docs/          the Storybook handbook: introduction, structure, contracts, configuration,
               workflows, designs, release notes, upgrading
public/        files Storybook serves as they are — `public/docs/` holds the sample documents
src/
  primitives/  one control or one visual atom each
  components/  primitives assembled around a data contract
  recipes/     whole screens on sample data — stories only
  chat/        components/  engine/  fixtures/
  workflows/   components/  engine/  fixtures/
  hooks/  lib/  fixtures/
```

Every module is one folder: `index.ts`, `types.ts`, `<name>.tsx`,
`<name>.stories.tsx`, `<name>.e2e.ts`, and optionally `<name>.test.tsx`. A module made of several components nests each secondary
one in its own folder of the same shape. The rules for what goes in which tier
are in Storybook under **Docs / Structure** (`docs/Structure.mdx`).

## Recipes

Whole screens on sample data, one Storybook entry each under **Recipes**, built
from the Finals 2.0 designs. Each is drawn inside the shared app shell
(`src/recipes/app-shell`), and none is exported from the package.

| Recipe          | Where it is in the shell                  | Folder under `src/recipes/` |
| --------------- | ----------------------------------------- | --------------------------- |
| Overview        | `/t/<tenant>/home`                        | `overview`                  |
| Chat            | `/t/<tenant>/chat`                        | `chat`                      |
| Chat history    | `/t/<tenant>/chat/history`                | `chat-history`              |
| Ingestion       | `/t/<tenant>/ingestion`                   | `ingestion`                 |
| Insights        | `/t/<tenant>/insights`                    | `insights`                  |
| Workflows       | `/t/<tenant>/workflows`                   | `workflows/runs-list`       |
| Workflow detail | `/t/<tenant>/workflows/<id>`              | `workflows/workflow-detail` |
| Workflow run    | `/t/<tenant>/workflows/<id>/runs/<run>`   | `workflows/workflow-run`    |
| Tenants         | `/tenants`, `/tenants/new`                | `tenants`                   |
| Settings        | a dialog from the rail or the avatar menu | `settings`                  |

Each has Default, Dark, Tablet (1024 wide) and Portrait (834 wide, dark)
stories, plus its own states. The demo tenant is Alderfinch Group.
**Add a tenant** on the Tenants page opens a four-step `Wizard` at `/tenants/new`;
the tenant it creates tops the list until the demo is reloaded.

Open Settings from the rail or choose **User settings** from the avatar menu.
Both open **Profile and look**. In Chat, the avatar menu also offers **Feature
toggles** to open **Chat features** directly. Chat and Chat history show the
export options allowed by the tenant.

**Content width** (Standard or Wide) is in Profile and look, so the account menu
reaches it from any page, and is set once for all of them. The chat also has a
button for it, from 1024px up. The side menu stays; only the margins go. The run
canvas fills the window already and does not change.

## Using it in an app

**Quickstart.** Read [llms.txt](llms.txt) first. It lists every export with what it
is, where to import it from and its main props, and it ships in the package as
`ai-platform-lib/llms.txt`. Import the stylesheets shown further down this section, then:

```tsx
import { Button } from 'ai-platform-lib'

export function Save() {
  return (
    <Button variant="primary" onClick={() => {}}>
      Save
    </Button>
  )
}
```

The catalog is generated from the doc comments: after changing an export, a prop
or its comment, run `npm run llms` and commit the file.

The library has three ESM entry points. Linked checkouts expose TypeScript
source for the app's Vite to compile. A prebuilt package exposes the same
imports with JavaScript and TypeScript declarations.

```ts
import { Button, DataTable } from 'ai-platform-lib'
import { Composer, useChat } from 'ai-platform-lib/chat'
import { WorkflowCanvas } from 'ai-platform-lib/workflows'
```

A chat needs a responder and `useChat`. `chat.conversationProps` hands
`Conversation` the state and every callback for sending, stopping, retrying and
the queue:

```tsx
import { Conversation, createWsResponder, useChat } from 'ai-platform-lib/chat'

// Outside the component: `useChat` needs the same responder on every render.
const responder = createWsResponder('wss://example.com/chat')

export function Chat() {
  const chat = useChat(responder)
  return <Conversation {...chat.conversationProps} suggestions={[]} />
}
```

`Conversation` fills its parent's height, so give that a flex column with a set
height. A prop after the spread replaces the one in it. See **Docs / Contracts**.

To render agent-generated interfaces in chat replies, follow the
[A2UI host integration walkthrough](docs/IntegrateA2UI.mdx).

To try the prebuilt package, run these commands in the library checkout.

```sh
npm ci
npm run build
npm pack ./dist
```

Install the generated tarball in the host with
`npm install /path/to/ai-platform-lib-<version>.tgz`. Keep the stylesheet imports
shown below. The host still runs Tailwind and bundles its own routes.

Keep feature imports inside lazy routes to defer their JavaScript. For example,
load a workflows page with `lazy(() => import('./WorkflowsPage'))` and import
`ai-platform-lib/workflows` inside that page. A static import from the app shell
loads the code used by that import at startup. The build keeps the package's
module boundaries so the host can tree-shake unused exports from each entry.

`Heading` keeps its semantic level separate from its appearance. Use
`<Heading level={2} size="section">` for a section, or choose a standard
size from `2xs`, `xs`, `sm`, `base`, `lg`, `xl`, `2xl` and `3xl`. The page,
section, control, body and display sizes are brand CSS variables in
`brand/brand.css`; override them after the brand stylesheet to fit a host
application. `text-display-xs` to `text-display-2xl` (22 to 50px at a 16px root)
are for greetings, stat figures and large headings, and each has a
`--type-display-*` variable. Take text size from these steps, not a fixed
`text-[Npx]`; in a stylesheet use the variable, for example
`font-size: var(--type-ui-sm)`. The
`text-ui` is for interface text across controls, cards, panels and table rows;
`text-ui-xs` is the smaller fixed size for compact interface text.
`--type-*` names a size and `--font-*` a typeface. The
`text-2xs`, `text-ui` and `text-body` utilities use a line-height ratio of 1.5
by default; `text-xs` and `text-sm` keep Tailwind's own (16px and 20px). At a 16px root, UI text is 13.5px and compact UI text is 12.5px;
both scale with the root font size. A fork using `0.8125rem` for normal UI text
can override `--type-ui`. Density-aware components can override this
variable with `--type-ui-xs` inside their compact container.
Controls that need the existing 13px intermediate size can use `text-ui-sm`
(`--type-ui-sm`); `text-label` (`--type-label`) is for the existing 11px
small-label size. Both are rem-based and follow the root font size.

For stacked notifications, mount `<Toaster />` once inside the themed app and
call `toast` from event handlers. Set `density="compact"` for tighter layouts.
This replaces the previous `Toast` and `useToast` APIs; see the upgrade notes.
Success, warning, error and info notifications use Alert's semantic icon colors
on the same neutral theme-aware panel surface.
Icons align to the top by default; set `iconAlign="center"` on `Toaster` to
center them vertically within the toast.

```tsx
import { toast, Toaster } from 'ai-platform-lib'

// Render <Toaster /> inside the app's theme.
toast.promise(() => saveDocument(), {
  loading: 'Saving…',
  success: 'Document saved',
  error: 'Could not save document',
})
// Actions are available on all notification types.
toast('Chat deleted', { action: { label: 'Undo', onClick: restoreChat } })
```

`Toaster` accepts Sonner's options: for example,
`<Toaster duration={4000} position="bottom-right" visibleToasts={5} gap={12} />`
sets a four-second default, placement, visible stack size, and gap in pixels.
Additional notifications may remain queued or stacked beyond the visible limit.
Set `toastOptions={{ style: { padding: '1rem' } }}` to change toast padding.
Per-toast options override the default duration. For a persistent message with
a title and description, use:

```tsx
toast.error('Upload failed', {
  description: 'Check your connection and try again.',
  duration: Infinity,
  closeButton: true,
})
```

The close button dismisses it. Infinite duration prevents automatic dismissal;
Sonner also permits swipe or programmatic dismissal. To disable swiping for a
toaster, set `swipeDirections={[]}`. See **Toast / Notification Settings** in
Storybook for these options in action.

```css
@import 'tailwindcss';
@import 'ai-platform-lib/brand/tokens.css';
@import 'ai-platform-lib/styles.css';
@import 'ai-platform-lib/chat.css';
@import 'ai-platform-lib/workflows.css';
```

React 19 is a peer dependency. Release tags start at `v1.0.0`. Some tags share
a package version. See [Upgrading a copy](UPGRADING.md#when-the-tag-and-package-version-differ)
to find the right starting point for your tag.

Every module under `primitives`, `components`, `chat/components` and
`workflows/components` is exported by one of the three entry points
(`tests/exports.test.ts` holds that). Each one's Storybook page shows the code
that draws it.

### The recipes' pieces

Recipes are not exported; the pieces they are built from are. These came out of
the recipes in v1.0.0; `SourcePicker`, `RunDock` and the status screens were
built since. To copy one into another repository, take its folder, the folders it
builds on and theirs in turn, with `brand/` for the tokens.

| Component                             | Import from                 | Folder under `src/`                      | Builds on                                                             |
| ------------------------------------- | --------------------------- | ---------------------------------------- | --------------------------------------------------------------------- |
| `LineChart`, `LineKey`                | `ai-platform-lib`           | `components/line-chart`                  | chart-kit and hooks/useChartTooltip                                   |
| `BarList`                             | `ai-platform-lib`           | `components/bar-list`                    | chart-kit                                                             |
| `GlassDots`, `glassBand`, `glassBlue` | `ai-platform-lib`           | `primitives/glass-dots`                  | hooks/useMediaQuery                                                   |
| `PageBand` with `glass`               | `ai-platform-lib`           | `components/page-header`                 | breadcrumbs, glass-dots, hooks/useGlassLight and hooks/glassLight     |
| `ColumnChart`                         | `ai-platform-lib`           | `components/column-chart`                | chart-kit, line-chart, hooks/useChartTooltip and lib/numbers          |
| `Histogram`                           | `ai-platform-lib`           | `components/histogram`                   | chart-kit, hooks/useChartTooltip and lib/numbers                      |
| `RangePicker`                         | `ai-platform-lib`           | `components/range-picker`                | button, date-field, popover, segmented-control                        |
| `GridCard`                            | `ai-platform-lib`           | `components/grid-card`                   | nothing else                                                          |
| `RefreshButton`                       | `ai-platform-lib`           | `components/refresh-button`              | button, icons, toast                                                  |
| `PageSection`                         | `ai-platform-lib`           | `components/page-section`                | icon-tile                                                             |
| `Footer`                              | `ai-platform-lib`           | `components/footer`                      | glass-dots, icons, link, modal, orb, hooks/useMediaQuery              |
| `PlatformBanner`                      | `ai-platform-lib`           | `components/platform-banner`             | alert (tone), button, glass-dots, icon-button, icons, link            |
| `LoadError`                           | `ai-platform-lib`           | `components/load-error`                  | button, empty-state, icons, status-screen                             |
| `StatusScreen`                        | `ai-platform-lib`           | `components/status-screen`               | button, copy-button, icons, progress-line                             |
| `TopBar`                              | `ai-platform-lib`           | `components/top-bar`                     | link, orb, status-dot, popover, icons, pinned-pages, omnibox, lib/*   |
| The three session screens             | `ai-platform-lib`           | `components/session-screens`             | button, icons, link, status-screen, top-bar                           |
| `ProgressLine`                        | `ai-platform-lib`           | `primitives/progress-line`               | nothing else                                                          |
| `Meter`                               | `ai-platform-lib`           | `primitives/meter`                       | nothing else                                                          |
| `SplitBar`                            | `ai-platform-lib`           | `primitives/split-bar`                   | nothing else                                                          |
| `InfoLabel`                           | `ai-platform-lib`           | `primitives/info-label`                  | icons, tooltip                                                        |
| `ConversationExport`                  | `ai-platform-lib/chat`      | `chat/components/conversation-export`    | button, icons, menu, popover, toast, chat markdown and citations      |
| `ConversationMap`                     | `ai-platform-lib/chat`      | `chat/components/conversation-map`       | icon-button, icons, chat engine conversation-map and lib settings     |
| `ConversationPanel`                   | `ai-platform-lib/chat`      | `chat/components/conversation-panel`     | side-menu                                                             |
| `ConversationPreview`                 | `ai-platform-lib/chat`      | `chat/components/conversation-preview`   | button, icons, pill, section-label, chat followup-chips and markdown  |
| `ThreadHeader`                        | `ai-platform-lib/chat`      | `chat/components/thread-header`          | nothing else                                                          |
| `ResumeList`                          | `ai-platform-lib/chat`      | `chat/components/resume-list`            | link, section-label, chat assistant-avatar                            |
| `SourcePicker`                        | `ai-platform-lib/chat`      | `chat/components/source-picker`          | button, checkbox, filter-chip, popover, segmented-control, text-input |
| `WorkflowsPanel`, `WorkflowsFlyout`   | `ai-platform-lib/workflows` | `workflows/components/workflows-panel`   | link, side-menu                                                       |
| `RunBand`, `RunBandButton`            | `ai-platform-lib/workflows` | `workflows/components/run-band`          | breadcrumbs, segmented-control, workflow stage-progress               |
| `RunDock` and its two sheets          | `ai-platform-lib/workflows` | `workflows/components/run-dock`          | button, icon-button, icons                                            |
| `LiveRunStrip`                        | `ai-platform-lib/workflows` | `workflows/components/live-run-strip`    | alert, button, icons, workflow stage-progress                         |
| `StepPreview`                         | `ai-platform-lib/workflows` | `workflows/components/step-preview`      | button                                                                |
| `CancelRunDialog`                     | `ai-platform-lib/workflows` | `workflows/components/cancel-run-dialog` | button, modal                                                         |

`GlassDots`, `glassBand` and `glassBlue` need no stylesheet of their own: the
colours are the brand tokens (`--brand-400` to `--brand-900`, `--panel-solid`) and
the pulse is the Web Animations API, so they also work inside the chat widget’s
shadow root. A copy that takes only the primitive draws it as the first child of
a surface that is `relative isolate`; **Primitives / GlassDots** in Storybook shows
the code for each use, and `PageBand`’s `glass` shows it on a whole band.

## Conversation export

Pass `ConversationExport` from `ai-platform-lib/chat` the visible `messages`, a
`title`, an optional `conversationId` and the allowed `formats`. An empty list
hides Export. Use `pdf` for the browser print dialog, `copy` for a transcript
with cited source titles and `diagnostics` for a JSON file with identifiers,
timing, model, token counts, tool names, statuses and error codes. Diagnostics
exclude message text, source contents, tool payloads and raw error messages.

In **Recipes / Chat / Export Admin**, open **Settings → Export permissions** to try
the policy controls. The example keeps tenant changes in memory. In your app,
load and save the policy on the server and authorize updates there. The
`AppShell` recipe takes a `conversationExports(tenantId)` callback that returns
`{ policy: { enabled: true, formats: ['pdf', 'copy'] } }` for a tenant that
allows just printing and copying. Supply an `onValueChange` alongside `policy` only
for authorized admins. Keep export disabled until the policy loads.

Developers can set `wording` alongside `policy` to customize labels and descriptions
in both menus and settings. For example, `wording: { copy: { hint: 'Copy all messages and sources.' } }`
keeps the default label. See **Recipes / Chat / Export Wording**.

Viewers can hide permitted options under **Settings → Conversation export**.
Use `policy.locked` to enforce values such as `{ pdf: true, diagnostics: false }`.
Managed switches stay visible and disabled. Omit a format to hide it.
`useExportPreferences` takes a host store for fetching and saving settings.
See **Docs / Configuration** for a complete example. The demo defaults to
device preferences scoped to each organization.
Browser print and copy commands remain available.

## Scripts

| Command                       | What it does                                                                 |
| ----------------------------- | ---------------------------------------------------------------------------- |
| `npm run storybook`           | Storybook dev server on port 6006                                            |
| `npm run build-storybook`     | Static Storybook in `storybook-static/`                                      |
| `npm run typecheck`           | The library alone, then everything including stories                         |
| `npm run llms`                | Rewrite `llms.txt`, the catalog of exports, from the doc comments            |
| `npm run lint`                | oxlint                                                                       |
| `npm test`                    | The unit tests, with Vitest: beside modules, and `tests/*.test.ts`           |
| `npm run test:coverage`       | The same unit tests, with a coverage report in `coverage/`                   |
| `npm run test:watch`          | The unit tests again on every save                                           |
| `npm run test:e2e`            | Every Playwright test, against the built Storybook                           |
| `npm run test:e2e:components` | Only the browser tests beside components (`src/**/*.e2e.ts`)                 |
| `npm run test:e2e:stories`    | Stories render, three per component, handbook tables draw, palette contrast  |
| `npm run test:contrast`       | Colour contrast of every palette, light and dark, in the built Storybook     |
| `npm run test:e2e:ui`         | Playwright's UI, for watching and debugging a test                           |
| `npm run test:a11y`           | The accessibility report: every story of the built Storybook, light and dark |
| `npm run format:check`        | Check formatting with Prettier                                               |
| `npm run format`              | Format every file with Prettier                                              |
| `npm run screenshots`         | Screenshot every story of the built Storybook into `.screenshots/current`    |
| `npm run screenshots:compare` | Compare `.screenshots/current` against `.screenshots/baseline`               |
| `npm run serve-storybook`     | Serve the built Storybook on port 6007, or the port you pass                 |

The browser tests drive Playwright's own Chromium: run `npx playwright install chromium` once after
`npm install`, and again after Playwright is updated.

CI runs three independent jobs on every branch push (`.github/workflows/ci.yml`):
typechecking, linting and formatting, and unit tests with coverage. Fork pull
requests also run these checks. The browser tests need a built Storybook, so CI
runs only the contrast test among them, beside the accessibility report.

On a pull request and on `main`, CI also builds Storybook and runs the
accessibility report, one job for light mode and one for dark. It opens every
story and counts what Storybook's Accessibility panel finds under WCAG 2.0 and
2.1, levels A and AA. The counts are in the run's summary and the full list in its
`a11y-light` and `a11y-dark` artifacts. Findings do not fail the job; a story that
could not be checked does. To run it yourself, after `npm run build-storybook`:
`npm run test:a11y`, or `npm run test:a11y -- -g Button` for some of the stories.

The same jobs then run the contrast test, `npm run test:contrast`, each for its own
mode. It does fail the job, on a colour pair of any palette that is under its bar.

The coverage target is 85% of lines, statements, functions and branches, and the
library is past it. `vitest.config.ts` holds a floor for each, and a run fails
when a total drops under its floor. A local `npm run test:coverage` raises a floor
when coverage passes it: commit the change it makes to that file.

## Deploying Storybook

Storybook builds to static files, so it deploys to Vercel with no server and no
rewrites. `vercel.json` holds what Vercel needs: install with `npm ci`, build with
`npm run build-storybook` and serve `storybook-static`. `engines` in `package.json`
pins Node 22, the version CI uses.

To set it up, import the repository in Vercel and keep the commands from
`vercel.json`. With the Git integration, `main` deploys to the project's production
URL and every other branch and pull request to a preview URL. Leave `NODE_ENV` unset
for the install: Storybook is a dev dependency, and the install has to include it.

Who can open the deployments is set in the Vercel project's Deployment Protection
settings, not in this repository.

## Sample documents

`public/docs/` holds one placeholder per format the document preview draws.
Storybook serves the folder from its root, so each has a fixed URL:

| File                              | URL                         |
| --------------------------------- | --------------------------- |
| `public/docs/sample.pdf`          | `/docs/sample.pdf`          |
| `public/docs/sample.docx`         | `/docs/sample.docx`         |
| `public/docs/sample.pptx`         | `/docs/sample.pptx`         |
| `public/docs/sample.article.json` | `/docs/sample.article.json` |

To try a real document, replace a file with one of the same name and reload.
Nothing else changes: the `Sample…File` stories under **Components /
DocumentPreview** open these URLs, and so do the references in the canned chat
turns (`src/chat/fixtures/cannedTurns.ts`). A new format gets a `sample.<ext>`
here beside its renderer.

The last one is not a file format but a knowledge article as data, in the
`Article` shape **Components / ArticlePreview** (experimental) draws
(`src/components/article-preview/types.ts`). Its `SampleArticleFile` story
reads it.

## Where it came from

The library was moved here from `chat-interfaces` (the
`radixp0int/web-chat-designs-ui` repo), starting from commit `5a88f0a` on
`feat/document-preview` plus that branch's uncommitted work. It had been three
packages there (`@chat/tokens`, `@chat/ui`, `@chat/chat-ui`) with the platform
shell and the workflow canvas living inside the demo app. History starts fresh
here; `RELEASE_NOTES.md` carries the earlier entries.

## Local demo and validation

The sibling `chat-interfaces/apps/chat` demo consumes this source package with
`file:../../../ai-platform-lib`. Its Vite configuration deduplicates React and
React DOM; TypeScript resolves one React type identity across the linked source.
The old library packages and Storybook setup have been removed from that repo.
Its catalog commands forward here. The demo also reads review boards from the
source checkout's `designs/` directory. Package publishing is deferred.

For visual comparisons, capture a baseline from the base revision, then capture
the candidate with `npm run screenshots` and run `npm run screenshots:compare`.
Screenshot output is local and ignored by Git. Each story gets isolated browser
storage; comparisons use the capture manifests.

Card defaults to a muted neutral icon tile. Pass `iconTone="warning"` for a
caution explained by the card's text.
