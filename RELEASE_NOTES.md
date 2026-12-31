# Release notes

## Additions recorded 2026-12-16

The dates below identify the original changes. The upgrade guide lists the
steps for hosts that copied these components.

### v1.22.1 — 2026-12-16

[PR #88](https://github.com/radixp0int/ai-platform-lib/pull/88) refreshed the [page screenshots](https://github.com/radixp0int/ai-platform-lib/blob/v1.22.1/designs/pages/README.md) for Finals 2.8.
The two landings still show Finals 2.0. No runtime change.

### v1.22.0 — queue editing · 2026-12-16

[PR #87](https://github.com/radixp0int/ai-platform-lib/pull/87) lets a host pause automatic sending while the next message is open for
editing. With `useChat`, Save sends the edited text when the queue can run,
Cancel keeps the original, and saving blank text removes the message.
Editing a later message leaves earlier messages free to run. In compact mode
the menu opens on **Send now**. At full width it opens on **Edit**.

### v1.18.2 — 2026-12-15

[PR #81](https://github.com/radixp0int/ai-platform-lib/pull/81) added [top bar screenshots](https://github.com/radixp0int/ai-platform-lib/tree/v1.18.2/docs/screenshots/top-bar) in light and dark
mode for the environment badge, favorites, search and phone layout.

### v1.18.1 — 2026-12-15

[PR #80](https://github.com/radixp0int/ai-platform-lib/pull/80) removed two unused helpers from `facetRules.ts`, `orderRows` and
`filterRows`. The public `FacetFilters` API, row order and search behavior
are unchanged.

### v1.18.0 — top bar search · 2026-12-15

[PR #79](https://github.com/radixp0int/ai-platform-lib/pull/79) clears the host's query through `onQueryChange('')` when search closes,
then calls `onClose` if supplied. Selecting a result runs its `onSelect` after
both callbacks. The divider beside the logo appears only with favorites or
middle content.

### v1.6.0 — shared type scale · 2026-12-04

The following changes merged on 2026-12-03.

- [PR #52](https://github.com/radixp0int/ai-platform-lib/pull/52) added `Heading` and `HeadingProps` to the package root. Choose the
  heading level independently of its size. For example, `level={2}` and
  `size="page"` give an h2 the page title style. `PageHeader` uses the same
  page and section sizes.
- [PR #53](https://github.com/radixp0int/ai-platform-lib/pull/53) moved `Alert` and `Notice` to shared UI text sizes, including compact
  layouts. [PR #54](https://github.com/radixp0int/ai-platform-lib/pull/54) did the same for `Button`, `Select`, `TextInput` and
  `Textarea`. Their text now scales with the root font size.

### v1.3.1 — 2026-12-02

[PR #45](https://github.com/radixp0int/ai-platform-lib/pull/45) introduced the glass `PageBand`, `GlassDots` and `useGlassLight` under this
tag. [PR #47](https://github.com/radixp0int/ai-platform-lib/pull/47) recorded the same component code as v1.4.0 later that day. See the
glass band entry below for the effects on buttons, the composer and `TopBar`.

### Select actions — 2026-10-22

[PR #3](https://github.com/radixp0int/ai-platform-lib/pull/3) replaced the native select with a keyboard-accessible listbox. Options
can be grouped and searched by typing. `action` adds a button beside the
visible label and `listAction` adds a final row in the list. Each calls its
own `onSelect` and leaves the chosen value alone. See **Primitives / Select**.

### Changes covered in a later release entry

- **2026-12-08** · [PR #60](https://github.com/radixp0int/ai-platform-lib/pull/60) moved focus into an open popover and restored it
  on close. See **v1.8.1** for Tab, Shift+Tab and Escape behavior.
- **2026-12-07** · [PR #58](https://github.com/radixp0int/ai-platform-lib/pull/58) added `searchShortcut` to `DataGrid` and shared
  shortcut parsing with `Omnibox`. See **v1.8.0** for modifiers and badges.
- **2026-11-29** · [PR #27](https://github.com/radixp0int/ai-platform-lib/pull/27) kept the bottom toast live region available between
  announcements in **v1.0.0**. The Sonner migration is under **v1.6.0**.

### Storybook, design references and checks

- **2026-12-15** · [PR #83](https://github.com/radixp0int/ai-platform-lib/pull/83) raised the minimum function coverage to 94%.
- **2026-12-06** · [PR #56](https://github.com/radixp0int/ai-platform-lib/pull/56) separated typechecking from the lint and format job.
- **2026-12-03** · [PR #49](https://github.com/radixp0int/ai-platform-lib/pull/49) fixed a collision between generated **Show code**
  examples and React refresh imports in the Storybook dev server.
- **2026-12-02** · [PR #44](https://github.com/radixp0int/ai-platform-lib/pull/44) added type, lint and format checks on push.
- **2026-12-01** · [PR #37](https://github.com/radixp0int/ai-platform-lib/pull/37) introduced coverage checks in CI. [PR #38](https://github.com/radixp0int/ai-platform-lib/pull/38) and [PR #41](https://github.com/radixp0int/ai-platform-lib/pull/41)
  expanded unit tests for chat, primitives, editors, hooks and workflow data.
- **2026-10-27** · [PR #10](https://github.com/radixp0int/ai-platform-lib/pull/10) retired the design boards showing the old side menu.
- **2026-10-22** · [PR #5](https://github.com/radixp0int/ai-platform-lib/pull/5) updated workflow checks and added a Recent Runs example
  with no waiting runs.

---

Changes to the component library as seen from Storybook. Newest first. Each
entry names the modules it touches so the sidebar entry is easy to find.

## v1.42.0 — Table refresh and header · 2026-12-30

[PR #153](https://github.com/radixp0int/ai-platform-lib/pull/153) and
[PR #154](https://github.com/radixp0int/ai-platform-lib/pull/154) (tests only).
**A test or a copy can break** on the folded filters, the Tenants recipe and the
pager; the steps are under **v1.41.0 to v1.42.0** in [UPGRADING.md](UPGRADING.md).

**Components / DataGrid**, **Components / RefreshButton**, **Components / Grid
card** and **Recipes / Tenants**. Nothing was removed or renamed.

- **Run a grid from TanStack Query:** `query={tenants}` gives the loading lines,
  the first-load error, a Refresh button and "updated 2 min ago". `onRefresh`
  and `updatedAt` do the same without a query library.
- **A header on the grid:** the count, or a `title` for a grid on its own, then
  the sort and the age, with Refresh and Export on the right. Picked rows export
  from the bulk bar as "Export 2 rows".
- **A refresh says how it went:** a tick, or a red cross and an error toast,
  with the rows kept. `onRefreshSuccess` and `onRefreshError` hear of each.
- **`RefreshButton`** is the same button for a `DataTable` or any list.
- **Filters fold to a count** on the Filters button when the chips would not fit,
  and always in a grid under 840px. The panel lists them.
- **`GridCard`'s `title` is optional**, with `label` to name the region. The
  Tenants recipe drops "All tenants" and lets the count lead.
- **A search result is not announced again** after a refresh that changed
  nothing.
- **Fixed in the table:** exporting picked rows includes those a filter hides;
  select-all takes nothing in the error state; a popover follows its anchor when
  the page scrolls; the radios of a single-pick table work with the arrow keys;
  no "41–40 of 15" past the last page.
- **Focus stays put:** clearing picked rows returns it to select all, and a
  pager button that reaches the end keeps it. The first pick is announced.
- **Select all speaks for the page:** it is unchecked when nothing on the page is
  picked, even with picks on other pages.
- **Tenants columns drop by the grid's width**, so names are read in full beside
  the side menu; Created shows from about 1440px. The wizard takes focus and
  gives it back.

## v1.41.0 — Accessibility fixes · 2026-12-29

[PR #151](https://github.com/radixp0int/ai-platform-lib/pull/151). Nothing was
removed or renamed. **A test can break** on the new `LineChart` and `PageBand`
roles; the steps are under **v1.40.0 to v1.41.0** in [UPGRADING.md](UPGRADING.md).

### Added

- `messageLabels.replyAnnouncement`, `DataGrid`'s `labels.resultCount`,
  `RunStepGroups` `headingLevel`, and `ResizeHandle`'s `onKeyDown`, `value`,
  `min` and `max`.

### Fixed

- **A screen reader now hears assistant replies.** `Conversation` and the chat
  widget say each one when it has finished arriving, or that it was stopped.
  `messageLabels.replyAnnouncement` changes the words.
- **`LineChart` works from the keyboard**, like the other charts: Tab to it,
  step along the points with the arrows, and each is read out.
- **`ResizableColumn` can be resized from the keyboard** with the arrows, Home
  and End. `ResizeHandle` takes `onKeyDown`, `value`, `min` and `max`.
- **Workflow canvas:** the focused step is outlined and named by its kind, title
  and state. Connectors are no longer tab stops.
- The focus outline shows on `FilterPanel`'s date rows and on source chips.
- **Tab out of a date field's calendar closes it** and goes on from the field.
- **Escape returns focus to the button** from the CodeEditor and DiffViewer
  options menu, and now closes `PersonaMenu`.
- **The first message keeps focus in the message box** in `Conversation`.
- **`Omnibox` closes its menu when focus moves on**, as in `DataGrid`.
- **`DataGrid` tells a screen reader what a search or filter came to**: the number
  of results, or your `noMatchTitle`. `labels.resultCount` changes the words.
- **Escape minimizes the chat widget** and returns focus to its launcher.
- **Settings tiles and highlight colours work as radio buttons:** one Tab stop,
  and the arrows move and choose.
- **Two `FilterPanel`s on a page no longer share ids**, and each list of
  checkboxes is a group named by its field.
- **A scrolling box with nothing to Tab to can be scrolled from the keyboard**:
  side dialogs and tab panels, a disabled CodeEditor, chart and diagram source,
  wide article tables, the run log, step details and the workflow shape.
- **One banner on a page.** `PageBand`, `ThreadHeader` and the run band are no
  longer announced as a second one under the top bar, and the app shell recipe
  puts its pages in a `main`.
- **Markdown task lists:** each checkbox is named by its item.
- **Insights recipe:** each download button says which chart it saves.
- **No skipped heading levels** on Chat history or Workflow run.
  `RunStepGroups` takes `headingLevel`.
- **Small text meets 4.5:1 contrast** in light and dark. Text that was faded a
  second time (chat menu dates, disclaimers, filter chips, held queue rows) is
  now plain soft ink, the soft red is a little deeper in light mode, and a
  changed word in `DiffViewer` is set in ink on its highlight.

## v1.40.0 — Long chats and review fixes · 2026-12-28

[PR #149](https://github.com/radixp0int/ai-platform-lib/pull/149).
**A copy of `markdown` needs the new `rehype-sanitize` package;** the upgrade
steps are under **v1.39.0 to v1.40.0** in [UPGRADING.md](UPGRADING.md).

### Added

- **Long chats are virtualized.** Past 40 messages, `Conversation` and the chat
  widget keep only the messages near the screen in the page, plus the newest two
  and any the reader has clicked or focused. The browser's find-in-page and
  select-all reach only what is in the page. Export and print are unchanged.
- A new dependency, `rehype-sanitize`.

### Changed

- A message that has not changed is no longer redrawn while another streams.
- **Formatting JSON** keeps numbers, escapes and repeated keys as written.

### Fixed

- Raw HTML in a highlighted source document is sanitized: it could run script,
  redirect the app or restyle the page.
- A chat hidden with `<Activity>` mid-answer, or sending from a mount effect
  under StrictMode, no longer stays busy for good.
- Closing a nested dialog, or cancelling a file picker, no longer closes the
  `Modal` or `SideDialog` around it.
- The WebSocket run source attaches again after a reconnect even when a decision
  is waiting, and starts a new run after a server restart.
- A second subscriber to a run source now gets the run as it is, not as it began.
- The run canvas redraws only what changed, and a dragged step stays put.
- A very long changed line no longer freezes `DiffViewer`.
- With two queued messages open for editing, saving one no longer sends the
  other. Retry while building a chain no longer runs the planned steps.
- Find and replace keeps its place after letters such as `İ`.
- Picking a step in `RunStepGroups` no longer folds its stage.

## v1.39.0 — Old names removed · 2026-12-28

[PR #147](https://github.com/radixp0int/ai-platform-lib/pull/147).
**An app that still uses an old name will need changes;** the upgrade steps are
under **v1.38.0 to v1.39.0** in [UPGRADING.md](UPGRADING.md).

### Removed

- **Old prop names and values** from v1.38.0, and the **old CSS names** from
  v1.36.0, including `--wf-*` and `EDGE_TOKENS`. See **v1.38.0 to v1.39.0** in
  [UPGRADING.md](UPGRADING.md) for what to change.

### Changed

- **Five pieces of repeated code are now shared:** size watching, closing on an
  outside press, controlled or uncontrolled state, timers and chart y-axes. The
  public API is unchanged.

### Fixed

- In the chat widget's shadow root, a press inside the omnibox, the editor
  options, a pinned pill list or a tapped tooltip's trigger no longer counts as
  a press outside.

## v1.38.0 — One name for each prop · 2026-12-24

[PR #143](https://github.com/radixp0int/ai-platform-lib/pull/143), [PR #144](https://github.com/radixp0int/ai-platform-lib/pull/144) and [PR #145](https://github.com/radixp0int/ai-platform-lib/pull/145).
**An app that imports a retired export will no longer build;** the upgrade
steps are under **v1.37.0 to v1.38.0** in [UPGRADING.md](UPGRADING.md).

### One name for each prop idea

The same idea was spelled differently from one component to the next. Now a
chosen value arrives at `onValueChange`, a switch at `onCheckedChange`,
something with `open` asks through `onOpenChange`, a picked item arrives at
`onSelect`, the current item is `activeId`, and sizes, tones and step states use
the same words everywhere: `sm` and `lg`, `warning`, `danger`, `done`,
`comfortable`. **Docs / Structure** lists the names to use in new code.

The old names still work for one release. `UPGRADING.md` lists every one of
them, and what to check now: `Footer` writes `data-density="comfortable"` where
it wrote `"full"`, and the library's own failure messages write
`data-tone="danger"` where they wrote `"error"`.

### A catalog for coding agents

The package ships `llms.txt`, a catalog of every export with its import path,
what it says it is and its main props, generated from the doc comments with
`npm run llms`. The hooks, helpers and constants that had no doc comment have one.
No behaviour changed.

### Internal exports are gone

The 82 exports deprecated in v1.37.0, which only the library's own parts used,
have left the package. The names are in [UPGRADING.md](UPGRADING.md), under
**v1.36.0 to v1.37.0**.

### Docs caught up

The Contracts page, the A2UI walkthrough and the hover text of `Conversation`
and `QueuedComposer` now point to `conversationProps`.

## v1.37.0 — Easier to use from code · 2026-12-24

[PR #139](https://github.com/radixp0int/ai-platform-lib/pull/139), with [#140](https://github.com/radixp0int/ai-platform-lib/pull/140) and [#141](https://github.com/radixp0int/ai-platform-lib/pull/141) merged into it. Nothing looks different.

- **One line for a chat.** `useChat` returns `conversationProps`, so a chat is
  `<Conversation {...chat.conversationProps} suggestions={suggestions} />`. The
  queue and chain props of `Conversation` and `QueuedComposer` are now optional:
  leave the queue out and there is none.
- **Doc comments.** Exported components and their props all carry one, so
  editors and coding agents can say what each does.
- **`className` nearly everywhere,** so a component can be spaced and placed
  without a wrapper. The class is added to the component's own, so one that sets
  the same property as a class already there may not win. The few that draw
  several siblings or nothing of their own do not take it. `Kbd` accepted one
  before and ignored it; it applies it now.
- **A smaller public surface.** 82 exports that only the library's own parts
  used are deprecated, so editors stop offering them to apps. They still work in
  this release: see **v1.36.0 to v1.37.0** in [UPGRADING.md](UPGRADING.md).

## v1.36.0 — One set of CSS names · 2026-12-24

[PR #137](https://github.com/radixp0int/ai-platform-lib/pull/137). CSS names that disagreed with each other now follow one set of
rules. Nothing is meant to look different.

- **Sizes.** `text-ui-xs` and `text-ui-sm` replace `text-ui-compact` and
  `text-ui-small`, and size variables are `--type-*`. `--font-*` now names a
  typeface only. See **Brand/Typography**.
- **One word per meaning.** The amber colours are `warning`, not `caution`, and
  the colours set on a brand band are `band-*`. See **Brand/Colour**.
- **Our own classes** are `ui-name`, `ui-name__part` and `ui-name--variant`,
  such as `ui-glass` and `ui-turn-rail--accent`. The rules are on
  **Brand/Overview**.
- **`font-sans` follows a theme's typeface.** It was fixed to Nunito Sans.

The old names work for this release, with limits: see **v1.35.1 to v1.36.0** in
[UPGRADING.md](UPGRADING.md).

## v1.35.1 — Long data and huge figures · 2026-12-23

[PR #135](https://github.com/radixp0int/ai-platform-lib/pull/135). Two `StatTile` fixes left out of v1.35.0, and the same crash fixed in the
charts.

- **Very long data no longer crashes.** At around 130,000 values, `Heatmap`, a
  `StatTile` sparkline, and the column, line, area and scatter charts of a
  ` ```chart ` fence threw "Maximum call stack size exceeded". See
  **Components/Heatmap**, **Components/ChartBlock** and **Primitives/Stat
  tile**.
- **A huge figure stays inside its tile.** A `StatTile` value too long for one
  line breaks onto more lines, as do a long unit and change line, with every
  digit kept. A huge number can break in the middle. See **Primitives/Stat
  tile**, Huge Values.

There is still no cap on size. 150,000 values took about 0.6s to draw as a line,
5s as a heatmap, 10s as a scatter and 12s as columns. A bare tile that your own
classes lay out in a row still spills with a value this long.

## v1.35.0 — Charts for large data · 2026-12-23

[PR #133](https://github.com/radixp0int/ai-platform-lib/pull/133). Two charts for large data sets, and fixes from testing every chart with
awkward and large data.

- **`Histogram`** is new: bin counts, with marks such as the median and the 95th
  percentile. Any number of bins draws as one path. See **Components/Histogram**.
- **`LineChart`** can zoom. `band` shades from the first line up to a second set
  of values, such as a median to its 95th percentile. `brush` adds a strip of the
  whole span with a window to drag, resize or move with the keys; your code gives
  the chart the points for that window. `titles` heads the read-out. See
  **Components/Line chart**, Zoomable.
- **Missing values.** A line breaks at one and carries on. A column chart no
  longer goes blank.
- **Small and shrinking data.** A one-point line and a one-column overlay are
  drawn. Data that shrinks under an open tooltip, a chart fence typed
  `constructor` and axis values near 1e-101 no longer crash.
- **Misleading results.** `BarList` draws an empty bar, not a full one, for NaN or
  a negative value. An all-zero `Heatmap` is faintest, not darkest. Chart fence
  axes write a tick in full when the short form would round it. A pie has one
  "Other". An `ArticlePreview` date shows the day it names in any time zone.
- **Large data.** Wide heatmaps, dense scatter plots, split bars with hundreds of
  parts and long runs of columns stay readable.
- **Long names and large values.** Tooltips wrap, axis labels stay inside the
  chart, and bar list values and donut totals fit.

There is still no cap on size: 20,000 rows make a very tall page, and a
20,000-point scatter is slow to hover.

## v1.34.1 — A steady pager · 2026-12-23

[PR #131](https://github.com/radixp0int/ai-platform-lib/pull/131). A short last page no longer has to shrink the table and move the pager.

- **`minBodyHeight="page"`** on `DataTable` and `DataGrid`. With `pagination` and
  more than one page, a short last page, the first load and an error stay as tall
  as `size` rows. A single page stays compact. The height comes from the rows on
  screen, so where rows differ in height the pager can still move a little.
- **Rows per page** offers 10, 25 and 50 by default; 100 is gone from the list. A
  size in use that is not listed is shown too.
- **New story.** **Components/DataTable**, Steady Pages.

The new value is opt-in, so a table that does not set it keeps its height as before.

## v1.34.0 — Add a tenant · 2026-12-22

[PR #130](https://github.com/radixp0int/ai-platform-lib/pull/130). On **Recipes/Tenants**, **Add a tenant** now opens a four-step wizard at
`/tenants/new`: Organisation, Plan and access, Admin and Review.

- **Checks.** Each step holds **Next** until its fields are right, including a
  name or ID that another tenant has. The tenant ID follows the name until it is
  edited.
- **After creating.** The new tenant tops the list, and stays there until the
  demo is reloaded.
- **New stories.** Add Tenant, Add Tenant Dark, Add Tenant Errors, Add Tenant
  Review and Add Tenant Tablet.

Recipes are not exported, so the package's public API is unchanged.

## v1.33.5 — Wider margins in Wide · 2026-12-22

[PR #128](https://github.com/radixp0int/ai-platform-lib/pull/128). The content width **Wide** keeps more room at its sides (`lib/columns.ts`): 24px
on pages with a title band and the footer, up from 16px, and 28px on the chat's
column, up from 24px. Phones and Standard are unchanged.

## v1.33.4 — Release notes caught up · 2026-12-21

No runtime change.

- **Fuller notes.** v1.27.1 had no entry here, and the ones for v1.33.1 and
  v1.33.2 now say what changes for a host. The upgrade guide gains the steps for
  v1.27.1 and v1.33.1.
- **Configuration guide.** It says how a narrow `DataGrid` and `FilterPanel`'s
  `inline` layout behave.

## v1.33.3 — The published PDF preview loads under Vite · 2026-12-21

[PR #123](https://github.com/radixp0int/ai-platform-lib/pull/123). The published package no longer imports the PDF worker with
`?url&no-inline`. Vite's dependency optimizer cannot load that import from an
installed package, which stopped the dev server and tests, on Windows among
others. The build now ships `pdf.worker.min.mjs` beside the component and refers
to it with `new URL(…, import.meta.url)`. Apps need no changes. Source builds
keep the old import. [PR #124](https://github.com/radixp0int/ai-platform-lib/pull/124) updates the ingestion wizard's browser test.

## v1.33.2 — Search closes on one Escape · 2026-12-21

Tag only: `package.json` still reports 1.33.0.

[PR #122](https://github.com/radixp0int/ai-platform-lib/pull/122) fixes the top
bar's search, which needed two presses of Escape to close in v1.33.0 and
v1.33.1. With no matches, the first press did nothing visible.

- **`Omnibox` keeps Escape only for a list laid over the page.** With no list
  showing, or with `menuPlacement="inline"`, the key also reaches whatever
  surrounds the field, such as a popover, a slide-over or a data grid's floating
  filter panel, which can close on that press.

[PR #121](https://github.com/radixp0int/ai-platform-lib/pull/121) replaces
colours, shadows and radii written as fixed values with brand tokens.

- **Status tints on navy follow the brand.** The run band, run dock, environment
  badge and ingestion band use the `on-brand-*` tokens and the danger ramp, so
  the tints are a little deeper.
- **More shadows follow the palette.** Five drop shadows were written in Navy's
  ink, so they did not change with Deep or Indigo. The side menu drawer, run
  drawer and run dock use a new `--shadow-float`, and the history card uses
  `--shadow-menu`.
- **`rounded-mark` is new.** `--radius-mark` (3px) draws chart swatches, heatmap
  cells and progress segments.

## v1.33.1 — Large diffs, queued files and class diagrams · 2026-12-21

Tag only: `package.json` still reports 1.33.0.
[PR #120](https://github.com/radixp0int/ai-platform-lib/pull/120) fixes three
faults that came in with v1.33.0.

- **Large diffs with few changes stay fast.** `DiffViewer`'s memory limit counted
  a copy of its whole search frontier on every round, so a 10,000-line file fell
  back to the slower algorithm after about 100 rounds. Each round now saves only
  what it reads.
- **Clearing a queued message keeps its files.** Saving an empty edit removed the
  message, attachments included, though the editor never showed them. A message
  with files now stays queued with no text, and its row is named by the file
  names.
- **Mermaid class members are monospace again.** The brand face had been written
  over the renderer's own code face.

## v1.33.0 — Attachments, saved feedback and component fixes · 2026-12-21

[PR #117](https://github.com/radixp0int/ai-platform-lib/pull/117) and
[PR #118](https://github.com/radixp0int/ai-platform-lib/pull/118) fix reproduced
component issues and add the chat contracts needed for attachments and saved
conversations. Existing text-only responders and hosts can keep their signatures.

- **Attachments reach the host.** `Composer` carries selected files through the
  queue, editing, steering, stop-and-send and retry. `ChatAttachment` includes a
  browser `file` and its name, type and size; a restored attachment can instead
  carry a host-owned `id` or `url`. Responders receive attachments in their
  optional third argument, and user messages show the file names. The canned and
  mock WebSocket responders report `ATTACHMENTS_UNSUPPORTED`; a host responder
  must upload files or resolve stored references. Browser `File` objects are not
  durable storage. See **Docs / Contracts** for the full contract.
- **Saved conversations restore feedback.** `useChat` accepts `initialMessages`
  and exposes `loadHistory` and `setVote`; `Conversation` accepts
  `onVoteChange={chat.setVote}`. The widget accepts saved messages on mount or
  through `handle.loadHistory`, and records votes in its transcript. A host
  persists feedback from `onFeedback` and restores it as `Message.vote`.
  Switching history cancels the old turn, and a late response cannot change the
  newly loaded transcript. The widget also accepts the wording options shared
  with `Conversation`.
- **Filters and nested popovers stay open while a picker is in use.** A calendar
  or select in a floating filter panel no longer dismisses the panel. In Chat
  History, picking the From date no longer closes the custom range editor before
  To can be chosen. Escape closes the nested popup first.
- **Selection and input fixes.** Table select-all respects `maxSelections` across
  pages, responsive skeleton cells align with the expand column, and Composer
  does not submit an IME composition. The queue and send menus walk correctly in
  the widget's shadow root; the account menu theme toggle follows the shell.
- **Large diffs and streamed messages do less work.** DiffViewer bounds its
  saved Myers trace and falls back to a linear-space algorithm for large edits;
  unchanged diff code and earlier Markdown answers avoid unnecessary redraws or
  reparsing. The code editor keeps Find and options scoped to the active editor,
  scrolls to matches inside its own viewport, and caches tokenized lines within
  a bound. Streaming Markdown keeps citation and table nodes mounted.
- **Charts, diagrams and dialogs.** A combo chart that starts empty measures its
  plot when data arrives. Mermaid removes generated external font imports and
  gives each SVG frame its own IDs. Wizard steps stay inside a modal and a
  state-setter callback ref no longer loops.
- **A prematurely closed socket is a failure.** `createWsResponder` reports a
  fatal transport error when the connection ends before a summary or fatal
  error, rather than treating a partial answer as complete. An error after a
  terminal event is ignored.

## v1.32.1 — A press on the box focuses the field · 2026-12-21

[PR #115](https://github.com/radixp0int/ai-platform-lib/pull/115) fixes a click
that did nothing. A `TextInput` is a bordered box around a smaller input, so a
press on the box's padding, its icon, a chip or a hint such as ⌘K landed on
nothing and left focus on the page. The typed `DateField` and `Omnibox` had the
same gap. No export or prop changed.

- **A press anywhere in the box puts focus in the field.** The caret goes to the
  start when the press is left of the text and to the end when it is right of
  it. A press on a button inside the box (the clear button, the calendar button,
  a chip's remove button), a link, or the input itself does what it did before,
  so a double-click still picks a word and a drag still selects. A disabled
  field takes no focus; a read-only one does, as a press in it does.
- **The box shows the text cursor**, and the input in `TextInput` and
  `DateField` is as tall as the box, so a press just above or below the text is
  a press in the input. Nothing else looks different.
- **`Omnibox` opens its menu on such a press**, as a click in the field does
  after the menu was dismissed.
- **Not changed.** `SearchField` and the side-menu search sit inside a `<label>`
  and already worked. A `DateField` with `presets` and `DateRangeField` open
  their calendar from one button that fills the box.
- **New for contributors.** `src/lib/focusBoxInput.ts` is the one handler the
  three controls share, and `tests/box-click.ts` presses just inside each edge of
  a box for the browser tests.

## v1.32.0 — A wizard can start on a step · 2026-12-21

[PR #112](https://github.com/radixp0int/ai-platform-lib/pull/112) gives a
`Wizard` the entry points an edit flow needs. It always opened on step 1, and
the only jump was `goTo` from inside a step. Now a page can choose where it
opens, move it from outside, and know where it is. Every new prop is optional,
so nothing changes until you use one. See "Starting on a step, and moving it
from outside" in the [Wizard guide](src/components/wizard/README.md).

- **`initialStep`** opens the wizard on a step. The steps before it count as
  passed: they read as done, can be picked when `stepNavigation` allows, and
  Back goes to them. An id that is not a step, or that the draft skips, starts on
  the first.
- **A `ref` with `goTo` and `step`.** Put a `ref` (a `WizardHandle`) on `Wizard`
  to move it from a button or a link outside it. `goTo(id)` now returns `true`
  when it moved and `false` for an unknown or skipped id, or while a check or
  save is running. It returned nothing before.
- **`onStepChange(id)`** is called each time the step in view changes, for
  putting the step in the page's address. `onSaveProgress` is told the step as
  its third argument, `{ step }`, so a saved draft can be picked up where it was
  left.
- **`goTo(id, { returnTo })`** makes Next on the step jumped to go to
  `returnTo`, not to the step after, and read "Back to Review" (`returnLabel`
  sets the words). An Edit button on a Review is then one trip. The workspace
  example and the Ingestion recipe's Review use it.
- **A jump from code is not held by a broken `pattern`.** In v1.31.0 a `goTo`
  from a step with a field that broke its `pattern` stayed put. Now it moves,
  and the step it left is remembered: Next, the stepper and Finish send the
  person back to it with its fields marked. Next and a stepper pick are still
  held by a broken `pattern` in the step in view.
- **A step that goes away under the person lands on the step after it.** When
  the draft starts skipping the step in view, or the `steps` you pass drop it,
  the wizard used to show the first step and jump back to the old one when it
  returned. It now lands on the next step, keeps focus on the heading, and does
  not jump back.

## v1.31.0 — A pattern says why, and the wizard holds it · 2026-12-21

[PR #110](https://github.com/radixp0int/ai-platform-lib/pull/110) finishes
`pattern`, which v1.30.0 made work. A failed pattern now says why, and a
`Wizard` no longer lets a value that breaks one slip past through the stepper.
No export or prop is removed or renamed. See the
[Field guide](src/primitives/field/README.md) and the
[Wizard guide](src/components/wizard/README.md).

- **A `pattern` says why.** Inside a `Field`, once the person has left a
  `TextInput` or `Textarea` whose value does not match, the field draws the
  control's `title` as its error ("Enter an email address, such as
  name@example.com."), or "Does not match the requested format." when it has
  none. The message is in the control's `aria-describedby` after the field's own
  description and is announced like any `FieldError`. An `error` you pass to the
  `Field`, or a `FieldError` you composed, takes its place, so there are never
  two notes. A control with its own `aria-invalid`, or with no `Field` around
  it, says nothing. `title` is now the message, so one written to describe the
  format ("An email address") should be reworded. A control you write with
  `usePattern` passes its new `message` to `useFieldControl` as `problem`.
- **The wizard holds a broken `pattern` on every way forward.** v1.30.0 held
  Next and Finish, but only for the step in view, and a pick in the stepper (with
  `stepNavigation` set to `visited` or `any`) or a page's `goTo` ran no check: a
  person could leave a step with a bad value, pick a later step and Finish, and
  `onSubmit` received the bad value. Now going on from a step, by Next, the
  stepper or `goTo`, is held by a broken `pattern` in it. A step left with one
  is remembered, and going on past it sends the person back to it with its
  fields marked. Going back is still free. A step that was never shown has no
  field to ask, so a value that was already wrong when the draft loaded is for
  the wizard's final `validate`.
- **A field the person cannot see no longer holds a step.** A pattern field that
  is `hidden` or `display: none` used to hold Next with a red bar and nothing
  visible to fix. It is not asked now. A field inside a closed `<details>` opens
  the section, so it can be marked and reached.

## v1.30.0 — Field wiring · 2026-12-21

[PR #108](https://github.com/radixp0int/ai-platform-lib/pull/108) makes a form
field one thing to write instead of five. `Field` now wires the label, the notes
and the control to each other, `TextInput` and `Textarea` can count their
characters, a field can carry an info tip, and `pattern` now does something.
Nothing that was in v1.29.0 is removed or renamed. See the
[Field guide](src/primitives/field/README.md) for the props and a short example.

- **`Field` wires its control.** Give it `label`, `description`, `error`,
  `optional` and `info`, put one control inside, and write no `id`, no `htmlFor`
  and no `aria-describedby`. The label points at the control, the description,
  the error and the counter are listed in its `aria-describedby`, and an `error`
  marks the row invalid: the label turns red and the control gets `aria-invalid`
  and its red border. The parts still compose: a `FieldLabel`, `FieldDescription`
  or `FieldError` inside a `Field` finds the control without being told. A prop
  passed to the control itself always wins.
- **Controls that take part.** `TextInput`, `Textarea`, `Select` and `Slider` take
  their id, invalid mark and description from the `Field` around them.
  `useFieldControl` is exported for writing another. `tests/field-controls.test.ts`
  fails for any primitive that draws a form control and is neither wired nor left
  out with a reason.
- **Character counter.** `showCount` with `maxLength` on a `TextInput` or
  `Textarea` shows "12 / 80" at the end of the notes' row (under the control when
  there is no `Field`), and warns from nine tenths of the way. A screen reader is
  told once typing pauses, not on every key: "68 characters remaining". Reword or
  translate the line with `countLabel`. `useCharacterCount` is exported.
- **Info tip.** `Field info="…"` puts an "i" beside the label that explains the
  field. `InfoTip` is the same "i" on its own, and `InfoLabel` now uses it.
  `Tooltip` has a new `tapToOpen` prop: a touch or pen tap opens it and the next
  tap anywhere else closes it. Before, `InfoLabel` could not be opened on a phone.
- **`pattern` works.** It was passed to the `<input>` and nothing reacted, and
  `Textarea` had no `pattern` at all. Now the whole value must match, an empty
  value passes, an expression that is not valid is ignored, and `title` describes
  the format. A control is marked invalid once the person leaves it, and follows
  the value after that. A `Wizard` step with a field that does not match will not
  go to the next step or finish, and focuses the first marked field. A failed
  pattern is marked but has no message of its own; say what is wrong through the
  `Field`'s `error`. `Wizard` asks only about the pattern: `required` and
  `type="email"` are still checked by a plain form and not by a wizard.
  `usePattern` and `patternMismatch` are exported.

## v1.29.0 — Wizard · 2026-12-20

[PR #106](https://github.com/radixp0int/ai-platform-lib/pull/106) adds `Wizard`, a multi-step form that owns the draft, the steps,
validation and saving, and draws its steps in the navy band of the page. Nothing
that was in v1.28.0 is removed or renamed. See the
[Wizard guide](src/components/wizard/README.md) for a short example.

- **Wizard.** Give it `steps` (each with a `title` and a `render`) and an
  `onSubmit`, and it draws the steps, Back and Next, and a final button that
  shows a spinner while it saves. A step can also have a `description`, a
  `summary` for the stepper, a `skip` rule, `notices` and its own `validate`.
  `onSaveProgress` adds a Save progress button, `stepNavigation` lets people
  pick steps (`none`, `visited` or `any`), and `loadData` loads an existing
  draft. `orientation="vertical"` puts the steps down the side of the card for a
  short flow; `sidePanel` puts a step's heading in a column beside its fields
  from `xl` up.
- **Where the steps go.** Inside a `PageBand`, they sit at the foot of the title
  band. Anywhere else, the wizard draws a band of its own across the top of the
  card.
- **Notices.** A step's `notices` show a warning or a note above its fields,
  such as "nothing is chosen yet". They never block Next, and they can be
  closed (`dismissible`, `id`, and the `dismissNoticeLabel` wording).
- **Marking fields that are wrong.** A step's `validate` can throw
  `WizardFieldErrors({ name: 'Add a name' })`. The step's `render` gets those
  messages as `errors`, the first marked field takes focus, and they clear when
  the draft changes. `WizardFields` lays the fields out in one or two columns by
  the width of the card.
- **Review.** `ReviewSections` and `ReviewSection` lay out a Review step: one
  card, a heading and an Edit button for each step's answers.
- **`PageBand` `width`.** `width="compact"` narrows the title, the steps and the
  body together to about 900px, for a short form or flow. `full` is unchanged.
- **`Button` `loading`.** A spinner replaces the leading icon, the button is
  `aria-busy` and `aria-disabled`, and a press does nothing. It keeps focus,
  which a disabled button would drop. `LoadMore` now uses it.
- **`Stepper`.** Steps can be objects with a `summary`, `complete` and `error`,
  and the stepper takes `onSelect`, `canSelect`, `completed` and `errorLabel`.
  `orientation="band"` draws the row of progress bars the wizard uses: green
  when finished, white for the step in view, red when it failed. A plain list
  of labels still works, but the default look is new: numbered markers, and a
  strip of equal cells below `lg`.
- **Colours.** `--on-brand-success` and `--on-brand-danger` in `brand/brand.css`
  colour a finished and a failed step on a brand band.
- **The demo app.** The Add a source page in the app shell recipe is a `Wizard`,
  and the Ingestion page now opens it to add or edit a source.

## v1.28.0 — host-rendered assistant surfaces

A host responder can attach an interactive surface to an assistant reply with
an `assistant-surface` event. `Conversation` and `ChatWidget` use the optional
`renderAssistantSurface` callback to mount the host renderer. The host manages
A2UI state and sends actions to the agent. See the
[A2UI host integration walkthrough](docs/IntegrateA2UI.mdx).

[PR #104](https://github.com/radixp0int/ai-platform-lib/pull/104) added tests
for live steering and edited chat queues.

## v1.27.1 — DataGrid on tablets · 2026-12-18

Tag only: `package.json` still reports 1.27.0.
[PR #103](https://github.com/radixp0int/ai-platform-lib/pull/103) changes what a
narrow `DataGrid` does with its filters.

- **Below 1120px the filters open inside the table.** The grid measures its own
  width, so a narrow card on a desktop does the same. The Filters button expands
  them above the rows, they apply at once, and Done or Escape closes them.
- **A wide grid is unchanged.** The panel floats under the toolbar, or docks
  beside the table when pinned.
- **`FilterPanel` takes `layout="inline"`,** which lays its fields out in as many
  columns as fit.
- **Two labels are new** on `DataGrid`: `filterReset` and `filterDone`.
- **On touch screens,** checkbox rows, date choices and the two filter buttons
  are 44px tall, and the search shortcut badge is hidden.

## v1.27.0 — 2026-12-17

`npm run build` produces an installable ESM package with the existing root,
chat and workflow entry points. The package includes type declarations and
styles. Hosts can defer feature code by importing it inside lazy routes.
See [Using it in an app](README.md#using-it-in-an-app) for the build and install
commands.

## v1.26.1 — 2026-12-17

Plainer words in Settings and the send menu. No props, ids or storage keys
changed.

- **Settings pane.** "Answer features" is now **Chat features**, because it also
  holds the message box, the queue and the conversation map. Its groups are
  **While you write** and **While it works** (were "Before you ask" and "Before
  the answer").
- **Switches.** "Send follow-ups during a reply" is **Write while it answers**
  (it no longer shares a word with the suggested follow-up questions). "Tool
  calls" is **Steps the assistant took**, "Follow-up suggestions" is
  **Suggested next questions** and "Turn details" is **Answer details**. The
  hints say what the reader sees instead of how it is built.
- **Default while replying.** The choices are **Wait for the reply** (was
  Queue), **Stop and send** and **Add to the reply** (was Steer). The send menu
  and the Send button's accessible names use the same words: "Send after the
  reply finishes" and "Add this to the reply".
- **After the answer.** Its line no longer says "turn" or "stream": "What you get once the answer has finished."
- **Order.** Default while replying now sits above Queue style, and the queue
  style line reads "Pick how your waiting messages appear."

## v1.26.0 — 2026-12-17

- **Two queue styles: Advanced and Simple.** `features.queue` on `Conversation`
  and `QueuedComposer` now takes `'advanced'`, `'simple'` or `false`, and
  `true` (or leaving it out) is still the full dock. **Simple** is an
  **Up next** strip: Enter queues, ✕ removes, and clicking a message takes it
  back into the box to edit. It has no reordering, pause, send now, draft
  preview or chains. After Stop the strip turns amber, says **Stopped** with
  the count, and offers **Clear** or **Send them**.
- **A Queue style row in Settings.** Under "Send follow-ups during a reply", once it is on, above "Default while replying":
  two pictures, Advanced and Simple, kept on the device like the map's style
  (`QueueStylePicker`, `QUEUE_STYLES`, `QUEUE_STYLE_KEY`, `QueueStyle`). The
  demo starts everyone on Advanced; `useDemoFeatureState` takes
  `defaultQueueStyle`, so a host with a basic role can start that role on
  Simple. **Reset to defaults** puts it back.
- **The Queue button follows the style; the Queue builder switch is gone.**
  v1.25.0 hid the Queue button behind `features.queueBuilder` and a Queue
  builder switch in Settings. Both are removed. Advanced shows the button
  (planning a sequence is part of it) and Simple does not, so the choice is one
  setting instead of two.
- **The next message's second line is gone.** "Sends when this reply finishes",
  "Paused — this one is next", "Sending…" and "Runs first when you start the
  queue" no longer appear under the first row. The amber edge and the dock's
  header already say it, and every row is now one line.
- **`Composer` takes `insert`.** `{ id, text }` puts text in the box from
  outside; give a new `id` each time. An empty box takes it as is, and a box
  with a draft keeps it and adds the text on a new line. The simple queue uses
  it to take a message back.

## v1.25.0 — 2026-12-17

- **Composer defaults.** Choose **Default while replying** in Chat Settings to
  queue a follow-up, steer the active reply when supported, or stop and send a
  new message. Send and Enter use the saved choice. Simple queuing uses the
  Send button. Enable **Queue builder** to plan a sequence of questions.
- **Live steering.** Responders can accept guidance for the active reply
  through `Responder.steer`. If the responder rejects the guidance, the
  composer keeps the draft available.

## v1.24.3 — 2026-12-17

- **Fewer places to edit in a fork.** What v1.24.2 did for the product name is
  now done for the rest of the demo's identity. The viewer (`DEMO_USER`) is
  read by the ingestion sample data and the workflow run page, which each
  typed "John Ozzo" or "JO" themselves, and the Chat and Overview greetings
  share `DEMO_USER_FIRST_NAME` instead of each splitting the name. The tenants the demo names are
  constants next to the data (`DEFAULT_TENANT_ID`, `LIMITED_TENANT_ID`,
  `OTHER_TENANT_ID` and their names) and the shell, stories and tests
  read them. The four `acme-…` storage keys are built from one
  `STORAGE_PREFIX`, and the "Show code" examples take the package name from
  `package.json`. Nothing looks different, no props or exports changed and the
  stored keys keep their values.
- **A test for `brand/head.html`.** The head script has to spell the storage
  keys out, because it runs before any module loads. `tests/head-script-keys.test.ts`
  now fails when its three keys differ from the ones the app writes, so a fork
  that changes the prefix is told instead of seeing the wrong theme flash.

## v1.24.2 — 2026-12-17

- **One place for the product name.** Storybook's preview, the chat recipe's
  branding and its "can make mistakes" notice, and the tests that look for the
  name now read `APP_NAME` from `src/fixtures/platform/user.ts` instead of
  repeating `Acme`. A fork renames the product by changing that one line.
  Nothing looks different, and no props or exports changed. The Composer,
  Conversation, Queued composer, Chat, Overview, Settings and App shell tests
  take the name from the constant. Tests whose own story supplies the name
  (Footer, Top bar, Alert, Orb, Omnibox, Chat widget) keep it and need no edit.

## v1.24.1 — 2026-12-17

- **Type scale.** Every text size in the components, recipes and Storybook now
  comes from the scale, and no `text-[Npx]` class is left. Sizes that matched a
  step look as before. These moved to the nearest step: 11.5px is `text-xs`
  (12px), 9px and 9.5px are `text-2xs` (10px), 14.5px is `text-sm` (14px),
  15.5px is `text-body` (15px), 17px and 19px are `text-section-heading`
  (18px), and the large avatar's 25px is `text-display-sm` (26px). Accordion
  triggers are 14px, not 14.5px. `text-xs` and `text-sm` carry their own line
  height (16px and 20px), so a line that sets none is about 2px shorter.
- **Display sizes.** Six new steps, `text-display-xs` to `text-display-2xl`
  (22, 26, 30, 34, 42 and 50px), cover greetings, stat figures and large
  headings. Each has a `--font-display-*` variable in `brand/brand.css`, so a
  host overrides them as it does the other sizes. The greeting, `StatTile`,
  page band, Overview page and the run and article titles use them.
- **Stylesheets.** The accordion and date picker stylesheets and the tenant
  switcher's initials take their size from the `--font-*` variables, so a
  host's override reaches them. `Avatar` already sets its font size from its
  box, so callers no longer repeat it.
- **Where to look.** **Brand / Typography** lists the whole scale with its
  variables. `AGENTS.md` asks contributors to use a token rather than a
  hardcoded value, unless the value has to be worked out from a box. No
  component props or exports changed.

## v1.24.0 — 2026-12-16

Developers can customize the Settings dialog, answer preview, feature switches
and conversation map choices through `AppShell.settingsCopy`. Set `wording`
alongside `policy` in `conversationExports` to change export labels and hints
in Chat, Chat history and both settings panels. Omitted fields keep their
English defaults. Permissions and saved preferences are unchanged.

## v1.23.1 — 2026-12-16

- **Deploying Storybook.** [PR #92](https://github.com/radixp0int/ai-platform-lib/pull/92) adds a `vercel.json` and pins Node 22 in `package.json`, so Storybook can be
  hosted on Vercel. It is optional: you only need it to deploy Storybook, and you can ignore it
  otherwise. No component, story or API changes. See **Deploying Storybook** in the README.

## v1.23.0 — 2026-12-16

- **Chat and Chat history.** Open **Export** to print or save a PDF, copy the
  transcript with citations, or download diagnostics for support. Diagnostics
  omit message text, source contents, tool payloads and raw error messages.
- **Settings.** Choose **User settings** from the avatar menu or **Settings**
  from the side menu, then **Conversation export**. You can hide the whole
  menu or individual options. The avatar’s **Feature toggles** opens Answer
  features directly. The Chat panel and header no longer have a settings ellipsis.
- **Recipes / Chat / Export Admin.** Under **Export permissions**, admins can
  hide the menu or individual options and lock visible switches on or off. This story keeps changes in
  memory. The host supplies the tenant policy and saves authorized updates.
- **Chat / Components / Conversation export.** Place `ConversationExport` in
  a thread header or the new `ConversationPreview.actions` slot. Existing
  Share handlers still work. Use `ConversationExportSettings` and
  `useExportPreferences` with a host store to load and save preferences. See **Docs / Contracts** for the data included.

## v1.22.2 — 2026-12-16

- **Chat / Conversation map.** The outline now centers each line between two question
  markers, leaving a small gap at both ends. The line stops before the last marker.

## v1.22.0 — 2026-12-16

- **Click a queued message to edit it:** the text of any message in the send queue opens the
  editor in place. Pointed at, it gets a dotted underline and a "Click to edit" hint. The pencil
  button is gone, and so is the grip on the left of the row. Enter on a focused row still edits,
  Esc cancels. **Chat/Components/QueueDock → Queued**.
- **A drag handle where the pencil was:** six dots after Send now on the next row, and on the
  others when the row is pointed at or focused. Only the handle drags (the whole row used to), so a
  press on the text is always an edit, and the drag shows the whole row. ⌥↑ ⌥↓ still reorder from
  the keyboard.
- **A shorter ⋯ menu:** Edit (↵), Copy text and, on the next row, Remove. Move to front and Move
  down leave it for a mouse, since the handle does that. They stay for a touch screen, where the
  browser's own drag is unreliable and a drag alone is not enough under WCAG 2.2 SC 2.5.7, and in
  the compact size, which has no handle.
- **The queue waits while the next message is being edited:** a reply that ends with the next queued
  message open in the editor used to send the text it had before and discard the edit. Now nothing
  sends, the editor says "The reply has ended. Save or Cancel sends this message.", and Save sends
  the new text. `useChat` returns `setEditingQueued(id | null)`; `QueuedComposer` takes
  `onEditingQueued` and `QueueDock` takes `onEditing`. A host that leaves it out keeps the old
  behaviour. **Chat/Components/QueuedComposer → In a thread** shows it with the real engine.
- **For forks:** see **v1.21.0 to v1.22.0** in `UPGRADING.md` for what a copy needs.

## v1.21.0 — 2026-12-16

- **Every package at its newest release over two days old:** Storybook 10.6 to 11.0,
  `@xyflow/react` 12.11 to 13.1, React and React DOM 19.2 to 19.3, Vite 8.4, Vitest 5.1, Playwright
  1.66, Tailwind 4.3.5, oxlint 1.98, `react-pdf` 11.1, DOMPurify 3.5, `@tanstack/react-virtual`
  3.15 and the rest of `package.json`, with the lock file. No export or prop changed. TypeScript
  stays on 6.0: the `typescript` package at 7.0 has no compiler API, and the code-example
  generator behind **Show code** reads it.
- **Prettier replaces oxfmt:** `npm run format`, `npm run format:check` and the commit hook run
  Prettier 3.10.3 with the same settings (single quotes, no semicolons, trailing commas, 100
  columns). Where the two differ, Prettier writes a union type that fits on one line on one line;
  ten files were laid out again that way and nothing else changed. The **Show code** examples are
  formatted by it too.
- **React Flow 13 on the workflow canvas:** the zoom level of detail reads the zoom with
  `useViewportStore`, because React Flow 13 removed `useStore`. What the canvas draws at each zoom
  is unchanged. **Workflows/Components/Zoom cluster**.
- **A focused facet row ends inside the list:** with `@tanstack/react-virtual` 3.15, arrowing down a
  long facet list scrolls the row fully into view; it used to stop 2px short, under the bottom
  edge. **Components/FacetFilters → Local 10000**.
- **Show code is the same:** Storybook 11 builds code examples on the server from the whole story
  file, every import in it included. `features.docgenServer` is off in `.storybook/main.ts`, so an
  example is still the element and one import line.
- **Lint is as strict as before:** oxlint 1.98 turns on its React Compiler rules (`refs`,
  `set-state-in-effect`, `immutability`, `incompatible-library`, `preserve-manual-memoization` and
  `purity`) and is stricter about unused names such as `_`. `.oxlintrc.json` keeps those rules off
  and ignores names that start with `_`; turning them on means reading many existing effects and
  refs first.
- **Tests:** Playwright 1.66 drives a newer Chromium, so run `npx playwright install chromium`
  once. The toast and platform banner tests accept Chromium 160's `flow-start` for `flex-start`
  through `flexStart` in `tests/story.ts`. The macOS screenshots of the facet scale test were taken
  again for the scroll above; the Linux ones were not. jsdom 31.3 throws from `setPointerCapture`
  on a pointer that is not active, so the conversation map's test stubs it, as the card's does.
- **For forks:** see **v1.20.1 to v1.21.0** in `UPGRADING.md` for what a copy needs.

## v1.20.1 — 2026-12-16

- **The hover-corner map moves to the top right:** both styles now sit at the right edge, so
  changing **Map style** in Settings no longer moves the map across the page. The handle is in the
  thread's top right corner, the same place the outline folds to. The miniature opens under it,
  hanging from its right edge, and the card that names a question opens toward the chat. Kept
  open, the map slides the chat to the left and leaves room for itself. The Settings hint and the
  picture of the style say right. **Chat/Components/Conversation → Map hover corner**, **Recipes/
  Settings → Features**.
- **The handles clear a scrollbar:** the corner's handle and the outline's folded one sit 20px in
  from the edge, not 14px. A scrollbar that takes room (Windows, or a Mac set to always show them)
  is up to 17px wide, and the handle sat 3px on it.
- **New stories:** **Chat/Components/Conversation → Map hover corner kept open**, **Map outline
  folded** and **Map with classic scrollbar** (a 17px bar beside the handle), and **Components/
  Settings → Map style** for the picker on its own.
- **For forks:** see **v1.20.0 to v1.20.1** in `UPGRADING.md` for what a copy needs.

## v1.20.0 — 2026-12-15

- **Regenerate does something, or is not there:** it used to be drawn under every answer and do
  nothing. `ChatMessage` and `Conversation` take `onRegenerate`, called with the answer's `id` as
  `onRetry` is, so `useChat`'s `retry` fits both. Leave it out and there is no regenerate button,
  while copy and the thumbs stay. It waits while a turn is in flight. The widget passes its own,
  so its button asks the question again. **Chat/Components/ChatMessage → Without regenerate**.
- **A recorded vote shows:** `Message.vote` (`'up'`, `'down'` or `null`) is the verdict on record,
  and the thumb opens pressed, so a saved chat or a remounted answer shows what was sent. The thumb
  still shows a press at once, and follows `Message.vote` whenever it changes, so a host whose own
  dialog is cancelled sets `vote: null` to lift it. **Chat/Components/ChatMessage → With recorded
  vote**.
- **The answer's id from the summary:** `createWsResponder` takes `serverId`, which says where a
  frame holds the answer's id. A server that names the answer on its `summary` frame no longer has
  to copy it into `streamId`. The id arrives ahead of the summary, a later id replaces an earlier
  one, and the default is still each frame's `streamId`. **Docs / Contracts**.
- **A reason after a thumbs down needs no slot:** `onFeedback` is called on the press, so open
  your own dialog from it when `vote` is `'down'`. **Docs / Contracts**.
- **For forks:** see **v1.19.0 to v1.20.0** in `UPGRADING.md` for what a copy needs.

## v1.19.0 — 2026-12-15

- **A map of a long chat:** `Conversation` takes `conversationMap`, `'corner'` or `'outline'`, and
  `false` (the default) leaves it out. It appears once the thread runs past two screens, from
  `lg` (1024px) up, so a short chat and a phone never see it. It takes its data from `messages`:
  each question is a stop, and the answer under it is drawn as a table, chart, code, list, quote
  or text.
  - **`'corner'` (hover corner):** a small handle at the top left. Point at it, or tab to it, and
    the chat opens in miniature beneath it, a bracket over what is on screen. Point at a turn to
    read its question, press or drag to scroll there, and use the arrow keys to step between
    questions. A click keeps it open, and the chat slides over so nothing is covered; its minus,
    the handle again or Esc folds it back.
  - **`'outline'`:** the questions as a list in a panel on the right, with the one being read
    marked and the list following the thread. Its minus folds it to a handle at the top right.
  - `mapLabels` sets the wording. **Chat/Components/Conversation → Map hover corner** and
    **Map outline**.
- **Settings has the switch:** **In a long chat → Conversation map** is off until someone turns
  it on, and turning it on shows **Map style**, Outline or Hover corner, as pictures
  (`ConversationMapStylePicker`, with `CONVERSATION_MAP_STYLES` and `useStoredChoice` behind it).
  **Recipes/Settings → Features**.
- **For forks:** see **v1.18.0 to v1.19.0** in `UPGRADING.md` for what a copy needs.

## v1.18.0 — 2026-12-15

- **The top bar names its environment:** `TopBar` takes `environment` (`'local'`, `'rnd'`,
  `'uat'`, `'qa'` or `'prod'`). Anything but `prod` draws a small label beside the logo: a
  hairline outline, small capitals (LOCAL, RND, UAT, QA) and a dot that tells them apart. It
  is a label, not a banner, so it stays under 28px tall and never competes with the controls.
  `prod`, or no `environment`, draws nothing. A screen reader hears "Environment: UAT", and the
  home link keeps its own name. The label stays when the logo folds (below), because a small
  screen is where someone forgets which build they are in. **Components/Top bar → Environments**.
- **Favorites are built into the bar:** `favorites` takes the same props as `PinnedPages` and
  draws the tabs and their manager after the logo, so a host no longer assembles them in the
  middle slot. Leave it out on a focused flow, which fills `children` with a title.
  **Components/Top bar → With favorites**.
- **Pinned pages stay reachable on a small screen:** below `lg` the tabs fold away, and the pin
  button used to go with them. It now stays, and the manager lists each pinned page as a link
  (with its current page marked), so tapping one goes there and closes the manager.
  **Components/Pinned pages**.
- **An optional search:** `search` adds a search button at the start of the right-hand cluster.
  It opens a panel with one field and its suggestions, and opens from ⌘K (Ctrl+K elsewhere)
  from anywhere on the page. The host owns the query and the results (`query`,
  `onQueryChange`, `groups`); picking an item closes the panel before its `onSelect` runs.
  `label`, `placeholder` and `empty` set the wording, `onClose` reports a close, and
  `shortcut` changes the key (`null` for none). Leave `search` out and there is no button and
  no shortcut. The app shell's search is now this, fed with the tenant's pages and actions.
  **Components/Top bar → With search**.
- **The logo folds on a small screen:** below `md` (768px) the bar shows the mark alone, with
  tighter margins; the link keeps "Acme, go to Home" as its name. It folded at `sm` before,
  and the app shell hid the whole logo with a class on the bar; that class is gone, so the
  mark now shows on a phone. **Components/Top bar → Compact**.
- **For forks:** see **v1.17.0 to v1.18.0** in `UPGRADING.md` for what a copy needs.

## v1.17.0 — 2026-12-15

- **A notice for the whole platform:** `PlatformBanner` runs edge to edge above the top bar, one
  line tall, for a release, a maintenance window, an incident or the all-clear. Give it a `tone`, a
  `label` that names the kind in words, the message, a `when` and one `action`: a link, which can
  open a new tab, or a button. Add `onDismiss` for a × and leave it off for an incident. `info` is
  the one tone with glass; the others are flat, and in dark mode every tone is a tint of the panel
  with an edge along the bottom. It holds no copy and no clock, and the host remembers who closed
  it. **Components/Platform banner**.
- **A four-point sparkle:** `SparklesIcon`, for something new. `SparkleIcon`, the burst of rays,
  is unchanged. **Primitives/Icons**.
- **A smaller button:** `Button`, `ButtonLink` and `AdaptiveButton` take `size="xs"`, 28px, for a
  strip that is itself one line tall. **Primitives/Button**.
- **A × on a solid colour:** `IconButton` takes `inverse`, white in light mode and the usual ghost
  in dark. **Primitives/IconButton**.
- **One glyph, one role and one × for every notice:** `Alert`, `Notice` and the new banner share
  the glyph of each tone, the `alert` or `status` role it is announced with, the tag that names a
  state and the dismiss button. They look and sound as they did. **Primitives/Alert**,
  **Notice**.
- **For forks:** see **v1.16.0 to v1.17.0** in `UPGRADING.md` for what a copy needs.

## v1.16.0 — 2026-12-15

- **A footer for the platform's pages:** `Footer` holds the small print, three or four help and
  policy links, and the UI's and the API's builds. Give it `copyright` and `appName`; "All rights
  reserved." is built in (`rights` words it, or `false` leaves it out). A link with a `modal` opens
  a dialog in place, so **Support** can open its FAQs without leaving the page. Admin-only links,
  such as **Status**, are the host's to add or leave out. **Components/Footer**.
- **Compact on a smaller laptop or a tablet:** `density="auto"` is one row at or under
  `compactMaxWidth` (1366px by default), with the mark, the small print, the builds and the links;
  wider, it is two rows with the name and a hairline over the builds. `full` and `compact` fix it.
- **Make it yours:** `tone` (navy `brand`, or `quiet`), `glass`, `mark` (your logo in place of
  the orb) with `markSize`, `align` (`start` or `center`), `columnClassName` (the page's column,
  and it follows the Wide content width), `linkUnderline` and `showDivider`.
  **Components/Footer**.
- **A link that opens a new tab stays out of your router:** a click on a link with
  `target="_blank"` (or any target but `_self`) is no longer handed to `onNavigate` or to
  `NavigateProvider`, so the browser opens the tab. `followLink` does the same on your own anchors.
  **Primitives/Link**.
- **No visual change:** the top bar, the page band, the chat's thread header and the footer now
  share one definition of the navy (`lib/navy.ts`).

## v1.15.0 — 2026-12-15

- **Show what was read but not cited:** mark a source `used: false` and the reference panel lists
  it with the rest, with a dashed outline. The pills under the answer and **Copy with citations**
  list the cited ones only. **Chat/Components/ReferencePanel**, **ChatMessage**.
- **A filter for long lists:** give `filterMinSources` a number, on `ReferencePanel` or in the
  widget's content, and a list with both kinds and at least that many sources gets a button after
  the numbers: all, used only or not used only. Left out, or `null`, there is no button.
  **Chat/Components/ReferencePanel**, **ChatWidget**.
- **From your backend:** send these in the same `sources` event, each with a reference number of
  its own. A source without `used` counts as used, so what you send today looks as it did. An
  answer that cites none of them has no pills, so its panel can't be opened. **Docs / Contracts**.
- **The same rule for your own lists:** `citedSources(sources)` and `isCited(source)` are exported
  with the chat.
- **Long reference lists:** the chosen number now stops clear of the fade at the end of the row,
  and a three-digit number fits its box in the panel's header. **Chat/Components/ReferencePanel**.
- **A menu of choices:** give each `MenuItem` `checked` and it reads as one of several, with a
  tick on the current one. **Primitives/Menu**.
- **Keyboard in the chat widget’s menus:** inside a shadow root, Down went back to the first item
  every time, and closing a popover by choosing in it dropped focus. A menu now steps on from the
  item that has focus, and focus returns to the button. **Primitives/Menu**, **Popover**,
  **ChatWidget**.
- **For forks:** see **v1.14.0 to v1.15.0** in `UPGRADING.md` for what a copy needs.

## v1.14.0 — 2026-12-15

- **The pages around a session:** `SignInErrorScreen`, `SignedOutScreen` and `SigningOutScreen`
  are whole pages that keep a top bar. A visitor who is signed out has a bar with only the logo and
  **Sign in**; while signing out, your own `TopBar` stays, inert and dimmed. Each moves focus to
  its title and takes your words in `labels`. **Components/SessionScreens**.
- **A content area that failed:** `LoadError` takes `size="page"`, with a page heading, larger
  buttons and the raw error in `details`, folded away with a button that copies it. The default,
  `panel`, is unchanged. **Components/Load error**.
- **One thing to say on an empty page:** `StatusScreen` is what both are built on, for your own.
  **Components/StatusScreen**.
- **The orange line on its own:** `ProgressLine` is the light of the table's loading lines, for
  anything under way. **Primitives/ProgressLine**.
- **For forks:** see **v1.13.1 to v1.14.0** in `UPGRADING.md`.

## v1.13.1 — 2026-12-14

- **Browser tests no longer race a story’s own script:** `story.open` now waits for a story’s play
  function to finish before the test starts. A test could take focus from under it and fail, which
  the v1.10.2 change did not fully stop. No component changed. **Primitives/Accordion**,
  **Chat/Components/Chat menu body**, **Chat/Components/RecentChatsPanel**.

## v1.13.0 — 2026-12-14

- **Send a thumb to your backend:** pass `onFeedback` to `Conversation`, `ChatMessage` or the
  widget, and each press of a thumb hands you `{ serverId, vote, question, answer }`. `vote` is
  `'up'`, `'down'`, or `null` when the reader takes it back; `answer` is as it arrived, `[n]`
  numbers included. A thumb is not remembered, so a reloaded conversation shows neither pressed.
  **Chat/Components/ChatMessage**, **Conversation**, **ChatWidget**.
- **The answer's id on your backend:** `serverId` is `Message.serverId`. A responder sends it as a
  `server-id` event as soon as it knows it, so an answer the reader stops has one too.
  `createWsResponder` sends each response's `streamId`, so a server on that protocol needs no
  change. A `ChatMessage` of your own takes the question as `question`; `Conversation` and the
  widget fill it in. **Docs / Contracts**.
- **For forks:** see **v1.12.0 to v1.13.0** in `UPGRADING.md` for what a copy needs.

## v1.12.0 — 2026-12-14

- **Copy an answer with or without its citations:** on an answer that has sources, the copy button
  now opens a menu of two. **Copy with citations** keeps the `[n]` numbers and lists the sources
  under the answer, with a link for each that has one. **Copy without citations** takes the numbers
  out and leaves the list off; numbers in code stay, and a sentence that uses one as a word, such
  as "compare [3] and [5]", is left with a gap. An answer without sources, and a question, copy in
  one press as before. **Chat/Components/ChatMessage**, **Conversation**, **ChatWidget**.
- **Your words for it:** `messageLabels` takes `copyWithCitations`, `copyWithoutCitations` and
  `copiedSourcesHeading`, the line above the copied list.
- **A copy button with a choice:** `CopyMenuButton` takes `choices`, each a `label`, an optional
  `hint` and the `text` it copies, and confirms as `CopyButton` does.
  **Primitives/CopyMenuButton**.
- **For forks:** see **v1.11.0 to v1.12.0** in `UPGRADING.md` for what a copy needs.

## v1.11.0 — 2026-12-14

- **The palettes are Navy, Deep and Graphite:** the default palette is now named `navy` in its class,
  its id and Storybook's toolbar, and the Classic palette is removed. A stored choice of `default`
  shows Navy. See the upgrade guide: **Brand/Colour**, **Components/Settings**.
- **A new palette, Indigo:** a violet blue, listed after Graphite. Unlike the first three it changes
  light mode too, so the picker is now titled "Palette" (it was "Dark palette") and no longer says
  light looks the same with each. Nothing changes until it is picked: **Brand/Colour**,
  **Components/Settings**.
- **Workflow lines follow the palette:** a graph's done and active lines were a fixed navy blue and
  now come from the palette's ramp. Navy and Graphite look the same, Deep's are a little cooler and
  Indigo's are violet: **Workflows/Components/Workflow canvas**,
  **Workflows/Components/Flow blueprint**.
- **A contrast test for every palette:** `npm run test:contrast` measures the text, control and
  chart colour pairs of each palette a viewer can pick, in light and dark, and fails on any under
  WCAG's bar. Four light chart colours, under 3:1 by design, are held where they are. CI runs it
  beside the accessibility report, and a pair under its bar fails that job: **Brand/Colour**.

## v1.10.4 — 2026-12-14

- **Accessibility is now measured on every pull request:** `npm run test:a11y` opens every story in
  light and dark mode and reports what the Accessibility panel finds under WCAG 2.0 and 2.1, levels A
  and AA. CI runs it on pull requests and on `main`, and shows the counts in the run's summary. It
  only reports: findings do not fail a run. It covers every module.
- **Stories with paged chats finish on their chats:** five stories of **Chat/Components/Chat menu
  body** and **Chat/Components/RecentChatsPanel** now wait for the first page, so the Accessibility
  panel checks the list and not its placeholders.

## v1.10.3 — 2026-12-14

- **Secondary text is easier to read in light mode:** the secondary grey is darker (`#64727e` is now
  `#5b6770`) in the Navy, Classic and Graphite palettes, as it already was in Deep. On tinted panels
  the old grey fell short of the 4.5:1 contrast that WCAG AA asks of small text. Dark mode does not
  change. It is `--ink-soft` wherever that is used: **Brand/Colour**.

## v1.10.2 — 2026-12-14

- **The accordion's browser test no longer fails on a busy machine:** it now waits for the story
  to finish its own clicks before it takes focus. No component changed. **Primitives/Accordion**.

## v1.10.1 — 2026-12-14

- **A little more room at the sides in Wide:** 4px more on each side. A page with a title band
  keeps 16px (it was 12px), and the chat's thread and the box under it keep 24px (20px).
  Standard does not change. **PageBand**, **PageSection**, **PageHeader**,
  **Chat/Components/Conversation**.
- **One file for Wide's measures:** `lib/columns` now also has `centredColumn`, which
  `pageContainer`, `pageColumn` and the Overview start from, and `wideAnswer` and `wideBubble`,
  which **Chat/Components/ChatMessage** uses. Nothing looks different for it.

## v1.10.0 — 2026-12-13

- **Content width, set once for every page:** Standard, which is as before, or Wide, which keeps
  12px at the sides of a page in place of a centred column. The side menu stays as it is; only the
  content's side margins go. It is in **Settings**, under Profile and look, which the account
  menu's User settings opens from any page, and the chat has a button for it in its header.
  **Components/Settings** (Content width, Content width button).
- **What Wide does:** page columns lose their cap. The chat's thread and the box under it grow to
  1760px with 20px at the sides; an answer's tables and charts take the column while its
  paragraphs, lists, quotes and headings stop at 880px, and a question's bubble at 720px. The box
  a new chat or the Overview opens with grows to 924px. Below 1024px there is little margin to
  give back, so the chat's button is not drawn and Settings says so. The run canvas fills the
  window already and does not change. **PageBand**, **PageSection**, **PageHeader**,
  **Chat/Components/Conversation**.
- **For your own pages:** `useContentWidth({ storageKey })` keeps the choice and sets
  `data-content-width="wide"` on `<html>`; `brand/head.html` sets it before the first paint.
  Add `wideColumn` to a centred column of your own, or use `pageContainer`, `threadColumn` and
  `wideAsk`. `ContentWidthPicker` is the choice for a settings dialog, `ContentWidthToggle` the
  button for a page, and `WidenIcon` and `NarrowIcon` are their icons. The widget's shadow root
  does not see the attribute, so an embedded chat keeps its width.
- **For forks:** see **v1.9.4 to v1.10.0** in `UPGRADING.md` for what a copy needs.

## v1.9.4 — 2026-12-10

- **Axis titles on every chart with axes:** a heatmap, bars, lines and areas can name their axes,
  as a scatter plot could. In a ```chart fence, `"x": { "title": "Week" }` and
  `"y": { "title": "Tickets closed" }`; either can be left out. The y title stands up the left
  side and reads bottom to top, centred along the plot; the x title is centred under the labels.
  `ColumnChart`, `LineChart` and `Heatmap` take them as `xTitle` and `yTitle`. A list of bars on
  its side (`"horizontal": true`) and a pie have no axes, so they draw none, and an axis that is
  not `{ "title": "text" }` shows the fence as source, as any other value of the wrong kind
  does. The sample charts in **Chat/Charts** and the ChartBlock stories now name theirs.
  **ChartBlock**, **Components/Column chart**, **Line chart**, **Heatmap**.
- **The scatter plot's y title is up the side:** it was a line above the plot, away from the
  axis it names. It now stands up the left side like the others, reading bottom to top, and a
  title longer than the plot is cut short with an ellipsis. The plot is inset 20px for it.
  **ScatterChart**.
- **Titles are centred over the chart:** a `ChartBlock` title sat at the start. It is now
  centred over the chart, and `titleAlign` (`'start'`, `'center'` or `'end'`) sets where. A chat
  takes it through `chart={{ titleAlign: 'start' }}` on `Conversation`, `ChatMessage` and
  `Markdown`. The table view's caption stays where it was. **ChartBlock**,
  **Chat/Components/Conversation**.
- **Axis labels fit their room:** a y label was set in a column 30px or 40px wide, so a wide one
  such as `$25,000` ran into the plot. The plot now stands right of the widest y label, with 6px
  between (the 30px or 40px is the least), and the label never wraps. The x labels are thinned
  to fit by their widest, which the scatter plot did not do; and the labels at the ends no longer
  run past the chart: a scatter plot insets for half its widest x label, a heatmap's last label
  and a bar's are set flush with the right edge. A chart with no key over it keeps 8px above its
  plot, so its top y label is not cut off by the frame. Checked from 120px to 420px wide.
  **Components/Column chart**, **Line chart**, **ScatterChart**, **Heatmap** and **ChartKit**
  (**Wide axis labels** shows every chart at three widths).
- **For the kit:** `ChartKit` exports `XAxisTitle`, `YAxisTitle` and `Y_TITLE_ROOM` for a chart
  that draws its own axes, `useAxisGutter` and `AXIS_GAP` for the room a y axis's labels take,
  and `flushPitch` for thinning labels whose last one is set flush. `LabelProbe` takes
  `className`, for labels drawn in `tabular-nums`.
- **For forks:** see **v1.9.3 to v1.9.4** in `UPGRADING.md` for what a copy needs.

## v1.9.3 — 2026-12-10

- **Download a chart as a PNG:** a button beside Copy, at the top right of the chart's frame,
  saves what the chart shows as a PNG: its title, key and drawing, at twice their size, on the
  frame's own surface, in the current theme and the page's font. The file is named for the
  chart's title. `ChartBlock` has it on every drawn chart (heatmap, bar and stacked bar, bar with
  a line, horizontal bar, line, area and stacked area, pie, donut and scatter); `download={false}`
  leaves it out and a string names the file. It waits while Table or Source is showing, says
  "Downloaded" when the file is saved (spoken as well as drawn), and says so if the picture could
  not be made. `SourceFigure` takes `download` (a file name) too, so a Mermaid diagram can opt
  in. The picture is drawn in the browser with no new dependency and nothing is sent anywhere. It
  draws only HTML and SVG, so a `<canvas>`, `<video>` or cross-origin image inside a figure would
  be missing, and the page's web fonts are embedded when they can be fetched (the system font
  stands in when not). **Components/ChartBlock** (WithoutDownload, HostTakesThePicture) and
  **Components/SourceFigure** (Downloadable).
- **Download on a card:** `Card` takes `download`, a file name that puts the same button in the
  header and saves the whole card (title, description and content) as a PNG, with the card's rounded
  corners. The card's own controls (the button, `headerAction`, the actions menu, the drag handle)
  are left out of the picture, as is anything marked `data-export-skip`. `downloadLabel`,
  `downloadedLabel` and `downloadFailedLabel` set its words, `downloadDisabled` keeps it visible
  but off, and `download={false}` is no button. The Insights page's chart cards (Questions per
  day or hour, Top topics, Scores over time, Low-scoring answers by source, Rated helpful over
  time, Ratings, Why answers weren't helpful, Errors by day or hour) and the Overview's Answer
  quality chart have it; the "hover for…" hints on three cards are left out of their pictures.
  **Primitives/Card** (Downloadable), **Recipes/Insights**, **Recipes/Overview**.
- **A button of its own:** `DownloadButton` (new, exported from the package root) is the button
  on its own, for a surface that is not a card or a figure. `target` is a ref, or a function that
  finds the element from the button, and `name` is the file's name. The picture goes on the first
  solid background at or above the element, or on `background`. **Primitives/DownloadButton**.
- **The host controls the download:** the button, `Card`, `SourceFigure` and `ChartBlock` take
  `onDownload(file, { name, fileName, target })`, called with the PNG once it is made and before it
  is saved. Return nothing and the browser saves it as usual; return `false` and it does not, so the
  host can upload it, show it or copy it (the button goes quietly back to rest); return a promise
  and the button waits for it, and a rejection counts as a failure. `onDownloadError(error)` hears
  of a failure. `downloadScale` (default 2), `downloadBackground` (a CSS colour or a function that
  picks one; `'transparent'` keeps it transparent) and `downloadExclude(el)` change how the
  picture is drawn. `DownloadHooks`, `DownloadControls`, `DownloadDetails` and
  `DownloadButtonProps` are exported types.
- **Chart controls in chat:** `Conversation`, `ChatMessage` and `Markdown` take `chart`
  (`MarkdownChartOptions`): `labels`, `download`, `onDownload` and the rest, passed to each chart
  an answer draws. Chart wording could not be set from a chat before. **Chat/Components/Conversation**.
- **Column hover areas match the bars:** a column answered the pointer over its whole slot, down
  to the top of the plot, so the empty room above a short column and the gap between two showed a
  tooltip for nothing. The hover target is now the column as drawn, from its foot up to its top (or
  up to the line's point, when a line is over it higher than the bar), and a column of nothing or a
  sliver keeps a 24px target at its foot (WCAG 2.5.8). `data-column` sits on that target, and the
  tooltip hangs off its top. **Components/Column chart**.
- **Scatter dots:** a dot's hover target is round, as the dot is, where it was its square box.
  **Components/ScatterChart**.
- **Room around chart titles:** a scatter's y title stood against its top tick label (0px) and now
  has 8px; its x title has 12px to the tick labels, from 8px; and a `ChartBlock` title has 16px
  above the chart, from 12px, so it no longer crowds the top tick label. **ScatterChart** and
  **ChartBlock**.
- **For forks:** see **v1.9.2 to v1.9.3** in `UPGRADING.md` for what a copy needs.

## v1.9.2 — 2026-12-09

- **Chart text on the label size:** the charts' small text (axis labels, the compact key, a
  pie's "Total", heatmap row and column labels, a scatter's axis titles) is now `text-label`
  (`--font-label`, 0.6875rem) in place of a fixed `text-[11px]`. At a 16px root it is the same
  11px, and it follows the root font size like the rest of the type scale. Chart text is never
  smaller than 11px. **Components/Column chart**, **Line chart**, **ScatterChart**,
  **Heatmap**, **PieChart** and **ChartKit** draw as before.
- **Insights:** the "Last six runs" chart in a suite's row had value and date labels at 10.5px.
  They are 11px now, on the same token, so no chart text on the page is under 11px.
  **Recipes/Insights**.
- **For forks:** see **v1.9.1 to v1.9.2** in `UPGRADING.md` for the one thing that now draws
  differently.

## v1.9.1 — 2026-12-09

- **Loading a past conversation:** `Conversation` takes `loading`. While it is true the thread
  shows `ConversationSkeleton` (two turns of placeholders, announced as "Loading the
  conversation…", or `loadingLabel`) in place of `messages` and in place of the greeting, which
  an empty list would otherwise bring up and then replace. The composer is docked from the
  start, so nothing moves when the messages arrive. It takes a draft but holds its send until
  `loading` ends: `QueuedComposer` takes `disabled` for this, handed on to the `Composer`.
  `ConversationSkeleton` is exported from `ai-platform-lib/chat` for a host that lays out its
  own thread. The recipe's Chat page takes `loading` too. **Chat/Components/Conversation** shows
  it (Loading, LoadingOverEarlierMessages, LoadingWithLabel, OpensAPastConversation) and
  **Recipes/Chat** has a LoadingConversation story.
- **Recent chats that grow:** `RecentChatsPanel` takes `paging`, and the chat menu's Recent list
  takes `recentPaging` (also on `ChatMenuBody`). With it the list shows placeholder rows while
  the first page loads, asks for the next page as the reader scrolls to the end (a button stands
  by for one who would rather press it), and says "Could not load more." with "Try again" when
  a page fails. In the menu, Recent lists every chat loaded so far in a box that scrolls instead
  of stopping at six, and its count reads "10+" while more is waiting. Left out, both lists are
  as they were, with one change: `RecentChatsPanel` with no chats and nothing on the way now
  says "No recent chats yet." where it drew nothing. `emptyLabel` sets the words, and an empty
  string brings the blank back. **Chat/Components/RecentChatsPanel** and
  **Chat/Components/Chat menu body** show every state.
- **One prop for a list that grows:** `ListPaging` (exported from the package root) is
  `LoadMore`'s own props, all optional, plus `loadingLabel`. `useInfinitePages` now returns it
  as `paging`, so a host with that hook writes `paging={paging}` for the panel or
  `recentPaging={paging}` for the menu, and nothing else. A host with its own fetching fills in
  the same names. Paging is on once `onLoadMore` is given. `docs/Contracts.mdx` shows it.
- **Tests:** unit tests for the skeleton, `Conversation`'s loading, the composer's `disabled`,
  both lists and the hook's `paging`; e2e tests for each state; `tests/public-api.test.tsx`
  imports only from the package entry points and drives the hook into the panel and the menu,
  so a missing export fails there. The unit-test glob now also covers `.tsx` files in `tests/`.
- **For forks:** see **v1.9.0 to v1.9.1** in `UPGRADING.md` for the one thing that now draws
  differently.

## v1.9.0 — 2026-12-09

- **Citations label:** an optional line above the sources under an answer. `SourceStrip`
  takes it as `label`, off unless you ask: left out, the strip is the bare row of pills it
  was, in the same markup. Pass an object to show one, every field optional. `text` is shown
  exactly as passed (`Sources:`, `References`, a translation, or any node; the punctuation is
  yours) and reads "Citations:" when left out, so `{}` is enough. `icon` adds one before it:
  `true` for the library's `DocumentIcon`, which scales with `size`, or an icon of your own,
  drawn at the size you give it. `bold` sets 700 in place of 600, and `size` is `'sm'`,
  `'md'` or `'lg'` (`md` is 12px, 11px in the compact density). A label also names the group
  for a screen reader. `null`, `false` or empty `text` leaves the row out. `ChatMessage` and
  `Conversation` take it as `sourcesLabel`. New `DocumentIcon`. **Chat/Components/SourceStrip**
  and **ChatMessage** show it.
- **Thinking wording:** the reasoning toggle's words are `thinkingLabels` on `ChatMessage` and
  `Conversation` (`labels` on `ThinkingBlock`): `thinking`, `thought` (words, or a function of
  the seconds it took) and `paused`. One left out, or empty, keeps the library wording.
- **A reply that is waiting says so:** the first start or thinking event of a turn can take
  ten seconds, and the orb alone does not say anything. A new `PendingLine` shows a
  shimmering line under the orb after 200 ms: "Working on it…", then "Still working on
  it…" at 5 s and "This is taking longer than usual…" at 10 s. `pendingLabel` on
  `ChatMessage` and `Conversation` is a string (the same words throughout), a list of
  `{ after, text }` steps (`after` in seconds, `text` any node, in any order), or `null` /
  `false` to show nothing. The line holds its space from the first moment and is set as the
  reasoning toggle is, so when reasoning starts the toggle takes over where the words stood
  and nothing moves. `ChatMessage` shows it while `awaiting` is true (left out, while the
  message's `thinkingActive` is); `Conversation` and the chat widget set `awaiting` from
  `busy` and the last message, since a feature gate that turns reasoning off also removes
  `thinkingActive`. **Chat/Components/PendingLine** shows it.
- **Wording around the thread:** more of the English text in a conversation can be replaced,
  each a `labels`-style object where a field left out keeps the library wording. On
  `ChatMessage` and `Conversation`: `messageLabels` (the "Stopped" note; the names and
  tooltips of copy, regenerate and the thumbs; the citation tip, a function of the first
  source's number), `toolLabels` (`running(name)`, `input`, `output`) and `traceLabels` (the
  headlines for an answered, stopped and failed turn, the recovered tag and its note, the
  token count, the failure verdict and Retry; those with a time are handed it written, as
  `4.2s`). On `Conversation`: `composerLabels` (the empty box's `placeholder`,
  `queuePlaceholder` and `listeningPlaceholder`; `labels` on `Composer` and `QueuedComposer`)
  and `suggestionsLabels` (one `heading` for the empty page, the sparkle menu and
  suggest-as-you-type, then the menu's `menuName`, `menuHint` and `menuEmpty`;
  `suggestionsLabels` on `Composer`, `labels` on `SuggestionsMenu` and `SuggestedQuestions`,
  `heading` on `useTypeahead`). `createWsResponder` takes `{ unreachableMessage }`, a string
  or a function of the address, for the line shown when the socket cannot be reached.
  **Chat/Components/Conversation** shows them together.
- **Placeholder on the opening page:** `Conversation` hands the empty composer its typing
  suggestion only when there is one to type. A suggestion typed into the box takes the
  placeholder's place, so with none the box used to show no words at all.
- **Tests:** unit, story and e2e tests for each of these; coverage floor for functions up
  from 91 to 92.
- **For forks:** see **v1.8.1 to v1.9.0** in `UPGRADING.md` for the waiting line and the
  opening page's placeholder.

## v1.8.1 — 2026-12-08

- **Popover:** a panel takes focus when it opens, so the tenant switcher, account menu,
  notifications, favorites, pinned pages, range picker, source picker and the DataGrid and
  DataTable menus can be used from the keyboard alone. Focus goes to a child marked
  `autoFocus`, else the first control, else the panel. Tab past the last control closes the
  panel and carries on past its button; Shift+Tab from the first control closes it and stops
  on the button; a panel that closes while it holds focus (a choice made in it) gives focus
  back to its button. Before, Enter opened the panel but Tab went on through the page and
  only reached the panel after everything else. Escape and Tab-out now also return focus into
  an anchor that is only a wrapper, such as the range picker's.
- **Tests:** `story.open` waits until the story has drawn, not only until Storybook marks the
  page, so the e2e tests that count elements or press Tab pass against the Storybook dev
  server as they do against the build. A DataTable sort-arrow test no longer reads a colour
  mid-transition. A new top bar test walks the bar by Tab and switches tenant from the
  keyboard.
- **For forks:** see **v1.8.0 to v1.8.1** in `UPGRADING.md` for the changed `Popover` focus.

## v1.8.0 — 2026-12-08

- **Charts in chat, without a UI protocol:** charts are plain fences in an answer's Markdown,
  so any model that writes Markdown can send one. A new ` ```chart ` fence holds one JSON
  object with a `type`, drawn by the library's own charts: `"heatmap"` (`rows`, `columns`,
  `values[row][column]`), `"column"` or `"bar"` (`labels`, then `values`, or up to six
  `series` that stack; an optional `line` over the bars on the same axis; or
  `"horizontal": true` for one series on its side), `"line"` (`labels`, then `values` or
  up to three `series`, and an optional `domain`), `"area"` (like a line: one shaded, or
  up to six that stack), `"pie"` or `"donut"` (`labels` and `values`) and `"scatter"`
  (`points` of `x`, `y` and an optional `label`, or up to three `series` of them, with an
  optional `title` and `unit` for each axis). Each takes an optional `title`, and all but
  the scatter plot a `unit`. A ` ```mermaid ` XY chart still draws, as a plain picture.
  **Chat/Charts** shows each one as it sits in an answer.
- **JSON in chat:** a ` ```json ` fence in an answer shows in a read-only `CodeEditor`:
  keys, strings and numbers coloured, line numbers, Find, and a copy button in its header.
  It isn't checked for errors, since an answer may show an excerpt, and a long one scrolls
  inside the block. Other languages stay a plain code block.
- **`ChartBlock`:** draws a ` ```chart ` fence in the diagram block's frame, with
  Table and Source views and a copy button. It holds a placeholder until the fence closes.
  Bars and lines get tidy gridlines, a tooltip with the unit, and a key once there are two
  series: stacked bars and areas in the series colours, lines by their dash. Source that
  would draw a wrong chart — a row shorter than its labels, a bar or area below zero, a line
  outside its `domain`, a pie part named twice, a point missing a number, more series than
  the chart tells apart (three lines or scatter series, six layers of a stack) — is shown
  as source, with one plain sentence. Source with nothing to draw keeps its frame and says
  so, in the chart's place and the table's. New labels: `other` names a pie's folded parts,
  `empty` the empty state.
- **`PieChart`:** one whole split into its parts, as a pie or a donut with the total in the
  middle. Largest first, clockwise from the top, each in the next series colour with a
  hairline gap between slices; past six, the smallest fold into a grey
  "Other". A key gives each part's amount and share, each slice has a tooltip, and the
  arrow keys step through them.
- **`ScatterChart`:** two measures of the same things, one dot a thing, on two numeric axes
  with optional titles. Up to three series, each in its own series colour and shape
  (circle, square, diamond), keyed once there are two. Each dot is a 24px target with a
  tooltip naming it and giving both values; the arrow keys step through the points from
  left to right.
- **`LineChart` stacked:** optional `stacked` piles the series into bands from zero, each
  in its own `color` or the next series colour, with a hairline gap between them. The
  read-out lists them top down and adds their total (`totalLabel`).
- **Series colours:** ten categorical colours, `--color-series-1` to `-10`, each stepped
  for light and for dark, in a fixed order checked for colour-blind readers (every
  adjacent pair, on white, navy and graphite), and `--color-series-other`, a grey for what
  is left over. A brand sets `--series-1` to `-10` and `--series-other` to change them.
  `ColumnChart` stacks and `LineChart` stacks take them by default. `BarList`'s and
  `SplitBar`'s rest rows use the Other grey, which, unlike the line colour they used
  before, is still visible in dark mode.
- **`ChartKit`:** the pieces every chart is built from, so they look and behave alike:
  `SERIES_COLORS` and `seriesColor(k)`, `OTHER_COLOR`, `Swatch` (a block, dot, diamond or
  dashed line), `ChartKey`, `TipTitle` and `TipRow` for tooltips, `ChartEmpty`, `ChartLive`
  (the spoken tooltip), `GapMask` (a real gap between touching slices or bands, which
  shows whatever the chart sits on), and `stepThrough` for arrow keys. Gaps and rings that
  must be painted use `--color-chart-surface`, which a frame with its own background can
  set; the chart block's figure does. Also `useBox` (an element's measured size),
  `useLabelStep` with `LabelProbe` (labels thinned to fit, once the heatmap's own), and
  `drawnHeight`.
- **Charts that fill their parent:** `ColumnChart`, `LineChart` and `ScatterChart` take
  `height="fill"`, and `PieChart` `size="fill"`. The plot grows into whatever the parent's
  height leaves after the key and the labels, and is drawn to it, so a dashboard tile or a
  grid row sets a chart's height instead of a number. The parent needs a height of its
  own; a filled plot is never shorter than 96px. A filled pie is the biggest its box
  holds beside its key, and puts the key underneath in a box narrower than 28rem.
  ChartKit's Fill story is a dashboard with sliders for its tiles' height and width.
- **Charts on tablets:** a tap shows a mark's tooltip and leaves it up when the finger
  lifts, since a tablet has no hover; the next tap moves it, and a tap outside the chart
  puts it away. A finger drawn sideways along a `LineChart` reads along it, while up and
  down still scroll the page. Every chart is tested at 1024×768, 768×1024 and a small
  tablet's 600×960, for labels that run together or past the chart, and by touch.
- **Compact charts:** a chart narrower than 24rem (a small tablet's column, a split view, a
  narrow tile) or inside a compact UI (`UiSizeProvider value="compact"`, as the chat widget
  sets) draws compact: shorter when it is given no height (`ColumnChart` 128px,
  `LineChart` 140, `ScatterChart` 176, a pie 136, heatmap cells 20), with its columns, key
  and pie closer together and the chart block's padding tighter. No text gets smaller than
  11px. Given a height, a chart keeps it.
- **Chart labels thinned to fit:** `ColumnChart` and `LineChart` measure their labels as
  the heatmap does and leave some out, keeping the last, when they would run together in
  a narrow chart. Before, seven or fewer were all written however narrow the chart. A
  column chart's last label, if wider than its column, now ends at the chart's edge
  rather than past it.
- **Empty states:** every chart — `ColumnChart`, `LineChart`, `Heatmap`, `PieChart`,
  `ScatterChart`, `BarList`, `SplitBar` — shows an empty state when it has nothing to draw:
  the chart's height kept, its name kept for a screen reader, and one sentence, `No data to
show` unless given its own `empty`.
- **`Heatmap`:** a grid shaded in one hue, darker for more in light mode and brighter in
  dark. A scale names its two ends; `domain` pins them. A missing cell is an empty outline,
  each cell has a tooltip that stays inside the chart, and the arrow keys move between
  cells.
- **`SourceFigure`:** the figure `MermaidBlock` and `ChartBlock` now share — caption, copy
  button, Source and other views, a fixed-size placeholder while pending, and one plain
  sentence with the source when it fails. A host can put its own fence in one.
- **Charts share their tooltip:** `ColumnChart` and `Heatmap` take hover, keyboard stepping
  and the in-bounds tooltip from one hook, and `LineChart` draws the same tooltip box.
  Nothing a reader sees changes.
- **`ColumnChart` axis:** optional `ticks` (gridlines from zero; the last is the top) and
  `format` (how the axis writes them). A stacked tooltip groups its digits.
- **`ColumnChart` line:** optional `line` (a `LineSeries`) draws a line over the columns on
  the same axis, a point over the middle of each, in `--color-ink-strong` unless it has a
  `color`, with a ring of the surface where it crosses a column. It joins the key, the axis
  and the default stacked tooltip, and a marker shows its point for the column in focus.
  Single columns take a `name` for the key. ChartKit's `DASH` holds the dash patterns.
- **`LineChart` read-out:** optional `readout`, for a tooltip that says more than the axis,
  such as the unit.
- **`LineChart` line colours:** a series takes an optional `color` (any CSS colour; the
  accent by default) for its line, markers and key, and `LineKey` takes one too. In a
  ` ```chart ` fence a line can ask for `"color": "green"` (a target) or `"red"` (a limit),
  drawn in the theme's success or danger colour; it keeps its dash, so colour is never the
  only difference.
- **`MermaidBlock` stories:** class, state and entity relationship diagrams, the four XY
  chart forms, and a pie chart, which it can't draw, shown as source.
- **Simulated chat:** asking for a chart, graph or heatmap plays an answer with a heatmap
  and two lines, both ` ```chart ` fences.
- **`DataGrid` search shortcut:** `searchShortcut` (default `mod+k`) sets the key that jumps
  to the search box, and its badge says it for the platform in use: ⌘K on a Mac, Ctrl+K on
  Windows and Linux. `/` is a slash on its own, ignored while someone types in a field, and
  `false` turns the shortcut and badge off. `Omnibox`'s `shortcut` reads the same syntax (a
  lone letter still means ⌘/Ctrl with it) and announces itself with `aria-keyshortcuts`.
  `parseShortcut`, `matchesShortcut`, `shortcutLabel` and `shortcutAria` are public, for a
  host drawing its own badge.

## v1.7.0 — 2026-12-06

- **DataTable and DataGrid loading:** `loading` with rows already on screen is now a refresh.
  The rows stay as they are, unblurred and in place, while two orange lines run left to right:
  one under the header, one under the last row. The footer dims and the table is `aria-busy`.
  With no rows yet (the first load, or a retry after an error) skeleton rows still stand in.
  Pass `rows={[]}` while the first page loads. The lines sit on the table's own borders, so
  nothing shifts, and with reduced motion they are lit evenly instead of travelling.
- **Query libraries and React 19:** `rows={data?.rows ?? []}` with `loading={isFetching}` and
  TanStack Query's `placeholderData: keepPreviousData` gives placeholders on the first load and
  the lines between pages; `loading={isPending}` from `useTransition` does the same. Both are in
  the DataTable README.
- **Stories:** DataTable has `Refreshing` and `RefreshingDark`, and `Loading` is the first load.
  The DataGrid States story gains a Refreshing state.
- **Tokens:** `--loading-line` and `--loading-line-hi` (light and dark), the Tailwind colours
  `loading-line` and `loading-line-hi`, and the `comet` keyframes behind `animate-comet`.
- **For forks:** see **v1.6.0 to v1.7.0** in `UPGRADING.md` for the changed `loading` behaviour
  and the tokens to copy.

## v1.6.0 — 2026-12-04

- **Toast notifications:** Sonner powers the `Toaster` and `toast` API, with
  async states, actions, status colors, density and icon-alignment options.
- **Breaking change:** `Toast`, `ToastProps` and `useToast` have been removed.
  Existing callers must migrate to `Toaster` and `toast`; see **v1.5.2 to
  v1.6.0** in `UPGRADING.md` for setup, positioning and replacement examples.

## v1.5.2 — 2026-12-03

- **Tests:** the default Vitest timeout is 30 seconds, allowing the Storybook
  development-refresh integration check to finish on shared CI runners.

## v1.5.1 — 2026-12-03

- **Glass bands:** the gradient starts in the top bar's colour and lifts gently
  toward the bottom. Dark palettes use a more restrained lift. The amounts can
  be changed with `--glass-band-lift-light` and `--glass-band-lift-dark`.
- **`PageBand`:** slow waves of dots rise from both bottom corners by default,
  leaving the center quiet; they stand still when reduced motion is requested.
  `glass="corner"` and `glass="pool"` retain the earlier effects. Overview and
  workflow run bands use the waves as well.
- **Overview:** the visible Workflows tab is shortened to “Flows”; its
  accessible name, destination and underlying value remain Workflows.
- **For forks:** see **v1.5.0 to v1.5.1** in `UPGRADING.md` for the changed
  default, tokens and folders to copy.

## v1.5.0 — 2026-12-02

- **Recipes / Overview:** full-width search suggestions stay above the content.
  Chat starts with recent conversations; Ingestion shows document uploads and
  data tables; Chat Config manages RAG settings and prompt templates; Workflows
  supports creating, inspecting and editing definitions; Evals connects test
  cases, suites and runs with draft generation and review.
- **Recipes / App shell:** working page search, paged notifications and two
  favorites per tenant, remembered across visits. The account label is Tenant
  User.
- **Workflow run:** retry and loading views use the shared glass band.
- **Component additions:** `Omnibox` takes `autoFocus` and `menuPlacement`;
  `TenantSwitcher` takes `compactOnMobile`; `TopBar` takes `onNavigate`.
- **Development:** jsdom is updated to 31.0.1, with 67 new unit tests covering
  navigation, persistence, configuration, evaluations and workflow controls.
- **For forks:** no exports or props were removed. See **v1.4.0 to v1.5.0** in
  `UPGRADING.md` for the new options and recipe behavior.

## v1.4.0 — 2026-12-02

This release includes the glass band changes described below, since v1.3.0.

- **`PageBand`:** the glass gradient and pulsing dots are the default;
  `glass="pool"` follows the pointer, and `glass={false}` keeps the flat band.
- **New exports:** `GlassDots`, `glassBand`, `glassBlue` and `useGlassLight`.
  Primary buttons and the Composer’s send controls use the same treatment in
  light mode; `TopBar` has a white divider in both modes.
- **CI:** every push now checks types, lint and formatting alongside unit tests
  and coverage.
- **For forks:** no exports or props were removed. See **v1.3.0 to v1.4.0** in
  `UPGRADING.md` for the visual defaults and folders to copy.

## 2026-12-02 — PageBand: the glass band

The navy band under the top bar is glass now, as decided on the board “Glass
diamond surfaces”: a gradient, and on it a lattice of tiny dots that pulse
where the light is. It is meant to be quiet, and it stands still under
`prefers-reduced-motion`.

- **`PageBand`** takes `glass`: `"corner"` (the default), `"pool"` or `false`.
  The band is a gradient that starts at exactly the top bar’s colour and lifts a
  little toward the brand blue. `corner` fixes the light to the bottom-right
  corner and leaves the top left flat; `pool` is a soft pool of light that
  follows the pointer over the band, or over the page lifted over it, and
  drifts on its own when the pointer is elsewhere. `false` is the flat band as
  before. It is one prop rather than two components because the two differ only
  in where the same dots show.
- **`GlassDots`**, **`glassBand`**, **`glassBlue`** and **`useGlassLight`**: new,
  from `ai-platform-lib`. `GlassDots` is the dots: three layers on tiles of 30 by
  60 px (15 by 30 with `scale="small"`), each pulsing on its own beat (about
  5, 7 and 10 s for the corner, 8, 11 and 16 s for the pool), masked so that they
  show in one place only. It needs no stylesheet: the pulse is the Web
  Animations API, so it also works inside the chat widget’s shadow root.
  `glassBand` and `glassBlue` are the fills it sits on, and `useGlassLight`
  drives the pool.
- **Small blue rectangles** wear the same dots at half scale, on a gradient on
  brand-600: a `primary` `Button` and `ButtonLink`, the Composer’s send buttons
  (not Stop), and the Overview’s selected section tab. In dark mode the brand’s
  solid fills are not blue (a primary is near white, send is ember: `brand.css`
  §2), so they stay as they were there.
- **`TopBar`** is flat, with a one pixel `rgb(255 255 255 / 10%)` line under it
  in both modes, where it had the `--line` colour in dark only.
- **Recipes/Overview:** the hero is drawn with the same glass, fixed to the corner.
- **Not copied from the board:** the faint glow that follows the pool (4% at its
  strongest; the decided treatment is “only a gradient at rest”), and the board’s
  drawn sizes (73 px rail, 40 px title), which are not the real ones. The
  gradient is built from the palette’s own steps, so it is within 5 of 255 on a
  channel of the board’s hex values in the default palette and follows another
  palette.
- **For forks:** `GlassDots` and its two fills are one folder,
  `primitives/glass-dots`, and need only `hooks/useMediaQuery`. `PageBand` also
  takes `hooks/useGlassLight` and `hooks/glassLight`. Nothing to import: no
  stylesheet, only Tailwind utilities and the brand tokens. See `README.md`,
  “The recipes’ pieces”, and `UPGRADING.md` for what changes in what you have.

## v1.3.0 — 2026-12-02

The fourth tagged release (`v1.3.0` on `main`). Everything in the entry below,
down to v1.2.0, is in it.

- **`RunDock`** with `RunDockStages` and `RunDockAttention`: new, from
  `ai-platform-lib/workflows`. The Recipes/Workflow run canvas is rebuilt on it
  and on a slim `RunTopBar` row, to match the board “Workflow run 2.0 · Canvas”.
- **Also new:** `RunTopBar` takes `variant="band"`, `viewSwitch`, `status`,
  `titleHref`, `parentHref` and `restartLabel`; `StepInspector` takes
  `noteRequiredFor`; a `RunBand` view’s label may carry an icon; `ListIcon`.
  Every one is optional, and `runPanelOpen` and `onShowRunPanel` on `RunTopBar`
  now are too.
- **Tests:** every part of the library that is measured is unit tested to 85%
  and over: 93.7% of lines, 92.7% of statements, 89.2% of functions and 86.9%
  of branches, with 2,411 tests in 188 files. The recipes and the sample data
  stay out of the total. The floors in `vitest.config.ts` are now 93, 92, 89 and
  86, and CI fails when a total falls under one.
- **For forks:** nothing to change; all of it is additive. A copy that wants the
  dock takes `workflows/components/run-dock` with the folders it builds on.

## 2026-12-02 — Recipes: the run canvas has the whole height

- **Recipes/Workflow run, Canvas:** matches the board “Workflow run 2.0 ·
  Canvas”. One slim navy row holds the trail, “Waiting on 1 approval”, the
  Canvas | Details toggle with a count, and run log, pause, restart and side
  panel. The title block and stage bar are gone from this view: a floating dock
  at the foot says where the run is and what needs a look. Lanes say how long
  they took or who they wait on, and fold. A picked step opens in a side panel,
  where you can answer it.
- **Recipes/Workflow run, Canvas:** steps that follow one another inside a stage
  are now joined. **Cancel run…**, **Copy run link** and the rest of the menu are
  on Details; the preview card is replaced by the side panel.
- **`RunDock`** with `RunDockStages` and `RunDockAttention` (Workflows/
  Components/Run dock, new, `ai-platform-lib/workflows`): the dock and its two
  sheets.
- **`RunTopBar`:** `variant="band"` for the slim navy row, `viewSwitch`,
  `status`, `titleHref`, `parentHref` and `restartLabel`. `runPanelOpen` and
  `onShowRunPanel` are now optional.
- **`StepInspector`:** `noteRequiredFor`, as `DecisionForm` has it. **`RunBand`:**
  a view’s label may carry an icon. **Icons:** `ListIcon`.

## v1.2.0 — 2026-12-02

The third tagged release (`v1.2.0` on `main`). Everything in the entries below,
down to v1.1.0, is in it.

- **`ColumnChart`:** stacks each column into its types with the new `series`
  prop, with a key above the plot and a tooltip that gives the total and each
  type. The plot takes the arrow keys, and its tooltip stays inside the chart.
- **Changed:** the chart is a `group` named by its `label`, not an `img`.
  **Docs / Upgrading** says what a test that looks it up by role has to ask for.
- **Tests and CI:** every push runs the unit tests with coverage
  (`.github/workflows/ci.yml`). The primitives and the chat components are unit
  tested to 85% and over, 1,831 tests in all, and `npm run test:coverage` fails
  when a total falls under its floor.
- **For forks:** nothing to change beyond the chart's role. The workflow and the
  tests are the repository's own, not part of what a copy takes.

## 2026-12-01 — ColumnChart stacks its types

- **`ColumnChart`:** the new `series` prop stacks each column into its types,
  the first at the foot, each in a colour you pass. A key for them sits above the
  plot and the tooltip gives the column's total, then each type from the top of
  the stack. `legend={false}` drops the key, and `describe` still writes the
  tooltip. The library has no palette for these, so pick hues that read apart in
  light and in dark.
- **`ColumnChart` keys:** the plot takes focus. ← → step through the columns,
  Home and End jump to the ends, Esc puts the tooltip away, and a screen reader
  hears each column as it is reached.
- **`ColumnChart` tooltip:** it slides back inside the chart for the columns at
  either end, where it used to run past the card.
- **Changed:** the plot is now a `group` named by `label`, not an `img`, because
  it takes keys. A test that looks it up by role has to ask for `group`.

## v1.1.0 — 2026-12-01

The second tagged release (`v1.1.0` on `main`). Everything in the entries below,
down to v1.0.0, is in it.

- **Chat:** a new chat’s box is in the middle of the screen and the page fits its
  window. The new **`SourcePicker`** chooses what a question reads, chat settings
  open from ⋯ in the Chat panel, and every New chat control draws the pen.
- **`SideTabRail`:** the rail’s edge runs its full height.
- **For forks:** **Docs / Upgrading** says what to change, and `designs/pages/`
  holds screenshots of the designs.
- **Breaking, in a minor release:** names that had been marked deprecated are
  removed. Read **Docs / Upgrading** before taking this version.

## 2026-11-30 — An upgrade guide, design screenshots and old names removed

- **Docs / Upgrading** (`UPGRADING.md`, new): what a fork, or a repository that
  copied components, has to change to take the current code, from each earlier
  starting point.
- **`designs/pages/`** (new): full-length screenshots of the Finals 2.0 designs,
  light and dark, for reading and sharing.
- **Breaking:** names marked deprecated are removed. **`CodeEditor`**:
  `lineNumbers` and `statusBar` (use `options`). **`TabsList`**: the
  `contained` variant (use `segmented`). **`Alert`**: `bordered`, which drew
  nothing. **`FacetFilters`**: `FACET_LOOKUP_THRESHOLD`.
- The old side menu screenshots in `docs/screenshots/`, which nothing showed,
  are deleted.

## 2026-11-30 — A new chat fits its window

- **Recipes/Chat:** a new chat no longer scrolls on common desktop, tablet and
  upright phone sizes. On a short window the navy band gives up the space under
  its words, the gaps close up, and “Pick up where you left off” shows only the
  chats that fit whole. A phone on its side still scrolls.
- **Recipes/Chat** on a phone: the trail over the greeting is left out, and a
  short phone offers three suggestions, so a chat to pick up shows under them.
- **Recipes/Chat** in dark mode: the ⋯ button on a new chat was dark on the navy
  band. It is white.
- **`ResumeList`** (Chat/Components/ResumeList): new **`fit`**. The list fills
  the room left in a column and shows only the first rows that fit whole, and
  nothing when not even one does. New story: **Fit**.
- **`PageBand`** (Components/Page band): with `placement="middle"` the band is
  shorter on a short window, and the page body takes the height left over, so a
  child can fill it.
- **`Conversation`:** an `emptyState` can fill the height of the thread.

## 2026-11-30 — New chat is a pen

- **Icons** (Primitives/Icons): new **`ComposeIcon`**, a pen on a line.
- Every **New chat** button draws it: the Chat panel’s heading, the thread’s
  header and Chat history (with its **Start a chat**), which showed a plus; the
  chat widget’s header, which showed a refresh arrow; and **`ChatMenu`**, which
  showed a speech bubble.

## 2026-11-30 — Chat settings open from ⋯ in the Chat panel

- **Recipes/Chat:** a ⋯ button between **New chat** and **Collapse panel** opens
  Settings on **Answer features**. While the panel is shut it sits at the top
  right of the page. Switching **Suggested questions** off now takes the
  suggestions off the new chat too. The sample answers call tools, so the **Tool
  calls** switch has something to hide. On a phone **New chat** in the thread’s
  header is its icon.
- **Recipes/Settings:** **Answer features** and the account menu’s **Feature
  toggles** are on the chat page only. Elsewhere, and on the chat’s History, the
  dialog is Profile and look. New stories: **From chat**, **Away from chat**.
- **`InSideMenu`** (Components/SideMenu): `action` takes one button or several,
  in order, and a button can say `hasPopup: 'dialog'`. New
  **`useSideMenuHeadingShown`** says whether they are on screen.
- **`ChatMessage`:** `showActions={false}` no longer takes the turn’s details
  with it: a message with a `trace` still shows its time. Delete the field, as
  `applyFeatureGate` does, to hide it.
- **`createCannedResponder`:** a turn can list `tools` to call before it answers.

## 2026-11-30 — Chat: a new chat’s box is in the middle of the screen

- **`PageBand`** (Components/Page band): `placement="middle"` grows the band with
  the window, so the first thing lifted over it sits in the middle of the screen.
  New story: **Middle**.
- **`Composer`** (chat and widget): the attach button is a paperclip. It was a
  plus, which reads as a menu and is also **New chat** in the panel.
- **Recipes/Chat:** the composer of a new chat was near the top of the page. It
  now sits in the middle at any window height, as the boards “Chat 2.0” draw it.
- **`Conversation`:** the empty chat opens at its top. On a short window it
  scrolled itself to the bottom, past the greeting. **`useStickToBottom`** and
  **`useFollowedThread`** take `follow: false` for a region with nothing to
  follow yet.

## 2026-11-30 — Chat: choose what a question reads, where you ask it

- **`SourcePicker`** (Chat/Components/SourcePicker, new): a button in the
  composer that says what the next question reads, over a short list with a
  date range. For a long list the app answers searches, and a search can be
  used as one filter. `onAllFilters` adds an optional button to the app’s full
  filters. `sourceScopeChips` records the scope on a question and
  `sourceScopeFromChips` puts it back.
- **`Composer`**, **`QueuedComposer`:** `tools` for controls of your own beside
  the paperclip. **`Conversation`:** `composerTools`.
- **Recipes/Chat:** the composer picks from the tenant’s sources; the greeting,
  the thread’s band and each question say what was read.

## 2026-11-30 — Chat: the filters summary counts items or documents

- **`AskedOverStrip`:** `unit` words the count as `items` (the default) or
  `documents`. New story: **Documents**. `Conversation` and `ChatMessage` take
  it as `scopeUnit`; the chat widget reads `unit` from `useScope`.

## 2026-11-30 — SideTabRail: the rail’s edge runs its full height

- **`SideTabRail`** (Components/Side tabs, and the chat widget’s panel): the
  line beside the icons stopped under the last icon. It now runs the height of
  the panel.

## v1.0.0 — 2026-11-29

The first tagged release (`v1.0.0` on `main`). Everything in the entries below
is in it.

- **Three entry points,** source-only, with React 19 as a peer dependency:
  `ai-platform-lib`, `ai-platform-lib/chat` and `ai-platform-lib/workflows`.
- **Every component module is exported,** including the smaller pieces the
  recipes are built from, so another repository can take a piece without the
  screen. README, “The recipes’ pieces”, lists each with what it builds on.
- **Every component story shows the code that draws it.**
- **Recipes** are whole screens in Storybook and are not exported.
- **Toast:** the bottom placement keeps its live region exposed while empty, so
  a screen reader announces the first message.

## 2026-11-29 — Components: the recipes’ smaller pieces are exported

What the recipes drew for themselves is now components, each with stories and
browser tests, so an app can take a piece without the screen. The recipes use
them and look as they did.

- **`ai-platform-lib`:** `LineChart` and `LineKey`, `BarList`, `ColumnChart`,
  `RangePicker` (the Insights and Chat history date ranges, as one),
  `GridCard`, `PageSection`, `LoadError`, `Meter`, `SplitBar` and `InfoLabel`.
- **`ai-platform-lib/chat`:** `ConversationPanel`, `ConversationPreview`,
  `ThreadHeader` and `ResumeList`.
- **`ai-platform-lib/workflows`:** `WorkflowsPanel` and `WorkflowsFlyout`,
  `RunBand` and `RunBandButton`, `LiveRunStrip`, `StepPreview` and
  `CancelRunDialog`.
- Data comes in as props: none of them knows the sample tenants, chats or runs.
- Every module in the four component areas is exported, and
  `tests/exports.test.ts` fails when one is not. README lists each new piece
  with its folder and what it builds on.

## 2026-11-29 — Show code: the whole example

- **Every component story shows the code that draws it**, on its Docs page and
  in a new **Code** panel: imports from the package, the host component with its
  state, and the sample data, where it used to show a line such as
  `<TenantsGrid />`. It is generated from the story files and type-checked
  against the package (`.storybook/usage-code`, `tests/usage-code.test.ts`).
  Recipes are not covered.
- **New public exports** that those examples need: `SectionCard` (and
  `SectionCardProps`) and `useInfinitePages` (with `FetchPage`) in
  `ai-platform-lib`; `WireStep`, `WireStage`, `WireStepContent`, `WireStepKind`
  and `WireStageStatus` in `ai-platform-lib/workflows`.

## 2026-11-29 — Docs: READMEs and handbook brought up to date

No library code changes. The pages below now describe the library as it is after
the move to Finals 2.0.

- **Handbook tables now draw.** On the MDX pages (Introduction, Structure,
  Contracts, Configuration, Designs, Brand and Paging model) they showed as
  lines of `|`. Storybook now reads them, and `tests/handbook.e2e.ts` checks
  every MDX page.
- **README:** the ten recipes with their routes and folders, a pointer to these
  notes, and the `serve-storybook` script.
- **Docs / Structure, Contracts, Configuration and Brand:** the recipe stories
  and layout checks; `PageBand`, the side menu's panels, `SettingsDialog` and
  `Toast`; the DataTable's row settings; the new colour tokens, and amber for
  the edge of anything waiting on a person.
- **Docs / Workflows:** the runs list and `RunGlance`, and which behaviour is a
  host's rather than the run recipe's.
- **DataTable README:** the Actions header, action visibility, rows that open
  and row tones.
- **Designs:** Mercury direction 2.0 is marked superseded, the DataGrid and
  DataTable folders are listed, and the responsive guidance points at the checks
  this repository has.

## 2026-11-29 — QueuedComposer: the composer and its queue in one piece

- **New component:** `QueuedComposer` (and `QueuedComposerProps`) in
  `ai-platform-lib/chat`, under **Chat / Components / QueuedComposer**. It is
  the composer with its send queue above it, for a host that draws its own chat
  surface.
- **New hook:** `useFollowedThread` keeps a thread at its bottom edge and
  brings what the reader sends into view.
- **New type:** `QueueControls`, the queue, chain and send props.
  `ConversationProps` is built from it and takes the same props as before.
- Conversation and the chat widget's panel are built on these. Neither looks
  or behaves differently.

## 2026-11-29 — Toast, SectionLabel sizes and less repeated code

- **New primitive:** `Toast` with `useToast` (and `ToastProps`) in
  `ai-platform-lib`, under **Primitives / Toast**. It is the short line the
  recipes showed in the corner, and Chat history's bar with an Undo.
- **SectionLabel** takes a `size` (`md`, `sm`, `xs`) and an `as` element,
  passes other attributes through, and has an `inherit` tone for dark
  surfaces. Its defaults are unchanged. Menus, filters and recipes that wrote
  the same small caps heading by hand now use it.
- **No public export is removed** and no component's props change otherwise.
- Behind the same props, one copy now instead of two or three: CodeEditor and
  DiffViewer's find and replace, Tab and Enter rules and match highlight; the
  way HoverCard, Tooltip and the date popover follow their anchor; the two
  date fields' labels and calendar button; the workflow node styles.
- HoverCard and the date popover now also move when their anchor changes
  width, as Tooltip did.
- Recipes only: the app shell no longer keeps editable tenant state or passes
  settings callbacks to a hosted page, and the recipes share their tablet
  viewports, the cancel run dialog and the load error.

## 2026-11-29 — Recipes: one area, and the old ones removed

**Recipes** now holds one entry per screen: Overview, Chat, Chat history,
Ingestion, Insights, Workflows, Workflow detail, Workflow run, Tenants and
Settings. All 19 older recipe entries are gone.

| Removed                                                             | Where it went                                    |
| ------------------------------------------------------------------- | ------------------------------------------------ |
| Chat/Recipes: Chat inside app shell, Conversation, Full chat app    | Recipes/Chat                                     |
| Chat/Recipes: Settings dialog                                       | Recipes/Settings                                 |
| Chat/Recipes: Widget on a host page, Widget side panels             | Dropped; the widget is shown by its component    |
| Workflows/Recipes: Runs list                                        | Recipes/Workflows                                |
| Workflows/Recipes: Workflow detail                                  | Recipes/Workflow detail                          |
| Workflows/Recipes: the canvas run, Run detail, Run inside app shell | Recipes/Workflow run                             |
| Workflows/Recipes: Loading skeleton, Run unavailable                | Each workflow recipe has its own states          |
| Workflows/Recipes: Workflow versions                                | Workflows/Components/Workflow versions           |
| Recipes/App shell                                                   | The shell stays; every recipe is shown inside it |
| Recipes/Chat history page                                           | Recipes/Chat history                             |
| Recipes/Tenants page                                                | Recipes/Tenants                                  |
| Recipes/Top bar, Card icon options                                  | The TopBar, TenantSwitcher and Card components   |

- **No public export is removed.** Recipes were never exported, and the three
  entry points and the stylesheets export everything they did.
- **New public export:** `WorkflowVersions` (and `WorkflowVersionsProps`) in
  `ai-platform-lib/workflows`.
- **`npm run test:tablet-workflow` and `test:static-workflows` are removed.**
  Both drove the removed run recipe.
- **Component stories and tests took over what only recipes checked.**
  Components/Conversation streams over a simulated network (Healthy server, Slow
  connection, Server unreachable, Retry succeeds, Connection drops);
  Components/ChatWidget adds Humanized, In a shadow root and Server
  unreachable; Components/LoadMore adds Over pages, with the infinite paging
  hook beside it (not exported); the DataGrid, settings dialog and app shell
  checks moved with them.
- **The demo tenant is Alderfinch Group** (`alderfinch-group`, initials AG).
- **Example content is now vendors, suppliers, orders and support.** Fixtures,
  stories, docs and tests changed together, so story ids and sample ids changed
  too: the workflow example is the vendor contract review
  (`vendorRun`, `VENDOR_REVIEW_SPEC`, `VENDOR_REVIEW_TRACE`,
  `VENDOR_REVIEW_TRACE_REGISTRY_FAILED`; run summaries `vendor-review`,
  `supplier-onboarding`, `release-readiness`, `capacity-plan` and
  `supplier-refresh`), and the facet example is teams and order numbers.
- **The simulated chat server** runs its tool calls on `support` as well as the
  keywords the mock server uses.
- **Not changed:** the workflow wire protocol still names its first variant as
  `workflow-ws-server` does; rename the two together. The saved design canvases
  in `designs/` keep their wording apart from the tenant's name.

## 2026-11-28 — Recipes: Workflows from Finals 2.0

Three new recipes inside the shared app shell. The old Workflows/Recipes stories
stay until the cleanup PR.

- **Recipes/Workflows** is the shell's `workflows` route: every workflow and its
  live run. A `PageBand` with Show summary over a `DataGrid`: status pill, a
  stage bar that turns continuous past twelve stages, what is happening now,
  Review where a run needs you or failed, Open live run, View workflow and a
  More actions menu ending in Cancel run…, under an Actions header. Rows are
  edged amber where a person is awaited and red where a step failed. A chevron opens a row into the stage
  line and step chain around the current step, what the run waits on, the latest
  events and Open run log / Open run details.
- **Recipes/Workflow run** (`/workflows/<id>/runs/<run>`) is one page with two
  views, Canvas and Details. Details groups the steps under their stages beside
  the selected step, with an approval or failed bar on top. A run that needs you
  opens on that step; a failed step opens on Trace; a finished run offers Run
  again. Below 900px the list and the step take turns.
- **Recipes/Workflow detail** (`/workflows/<id>`): the facts, the live run as a
  square status strip, Overview (a diagram whose steps open a Needs / Produces
  panel), Runs, each opening its run page, and Versions.
- The shell's Workflows panel groups workflows by where their live run stands,
  and the rail says **Workflows**, not Flows.

Library changes:

- **`RunGlance`**, **`RunStepGroups`** and **`WorkflowDiagram`** (new, in
  `ai-platform-lib/workflows`): a run at a glance, a run's steps grouped by
  stage, and a workflow's shape with every step named and pickable.
- **`RowAction` gains `href`, `variant: 'primary'` and `menuOnly`**, and a
  disabled button with a text `hint` says it in its tooltip and stays
  focusable. A button with an `href` is a link; a `menuOnly` action never moves
  up into the buttons. New story: Components/DataTable › Row Action Links.
- **`DataTable`** takes `expandToggle="button"`: a chevron opens the row, the row
  click does nothing, and an open row with no `rowTone` has no rail.
- **`PageBand`** takes `facts`, a row of labelled facts under the description.
- **`StageProgress`** takes `current="failed"`, `failed` (stages with a failed
  step), `names` and `tone="inverse"`, and draws one continuous bar past twelve
  stages.
- **`TraceInspector`** gains a Summary tab (`notes`, `history` on a step), facts
  by step kind, and `actions`, `statusLabel` and `context`. A `TraceCall` can be
  `failed`.
- **`WorkflowStepCard`** takes `layout="panel"` with `stage` and `actions`.
- **`DecisionForm`** takes `noteRequiredFor`, so Request changes can need a note.
- **`MENU_STATUS_DOT`** is exported from the side menu.

## 2026-11-28 — DataTable: a visible "Actions" header, and row actions as a list

- **DataTable: `actionsHeader`** (`'hidden'` by default, or `'visible'`). The
  row-actions column's header has always been named "Actions" for screen
  readers only, so a column of icon buttons looked unlabelled. `visible` draws
  the word in the other headers' small caps, right-aligned so it ends over the
  last button, as the Finals 2.0 Tenants and Runs boards do. The header is the
  same real column header either way, named "Actions". `DataGrid` passes it
  through. Nothing changes for a table that does not ask for it. New stories:
  Components/DataTable › Actions Header Visible, Actions Header Hidden, and a
  dark one of each.
- **DataTable: `rowActions` as a list, and `showVisible`.** Besides a function
  that draws a row's controls, `rowActions` takes a list of `RowAction`s
  (`id`, `label`, optional `icon`, `onSelect(row)`, and `hidden`, `disabled`
  and `hint` as a value or a function of the row, `tone: 'danger'`,
  `separatorBefore`). The table draws the first `showVisible` (default `2`) as
  buttons, an icon button with an icon and a small text button without, and puts
  the rest in a ⋯ menu that is ready to use: it opens below its button and
  flips upward near the foot of the screen, closes on Escape or a choice and
  returns focus to the ⋯, works from the keyboard, and never toggles an
  expandable row. Enough room to show them all leaves no ⋯; `0` leaves only
  the ⋯. The column's width follows from `showVisible` for icon actions, so
  `actionsWidth` is only needed for a text button. A hidden action is left out
  before counting, so the next one moves up. `DataGrid` passes both through.
  New labels: `rowAction` ("Edit for Bayshore Foods") and `moreActions`. With
  `rowActionsVisible="hover"` the ⋯ now stays showing while its menu is open.
  New stories: Row Action List, Row Action List On Hover, Show Visible Three,
  Show Visible None, Show Visible All, Text Buttons, Row Action Menu Open and
  its dark one.
- **Recipes/Tenants** opts in and uses the list: View details and Edit, then
  the ⋯ with Switch to this tenant (not on the tenant you are in), Copy tenant
  ID, Manage people, a rule and Delete tenant… (disabled on the tenant you are
  in). Its hand-built menu is gone, and its menu now flips by what fits on
  screen, not by being among the last three rows. Its buttons' names read "Edit
  for …". The Workflows recipe's runs list will opt in when it is built;
  Ingestion stays as it is until a decision is made.
- **Tests:** unit tests for the split, the width and the height estimate; for
  both header settings, the list form, the menu and its focus, and `DataGrid`
  passing them on; e2e for the header (visible, in the header style, ending
  where the last button does, still the column header), for the list in every
  `showVisible` case, the menu's placement above and below, the keyboard, and
  the hover behaviour, and for the Tenants page.

## 2026-11-27 — DataTable: row tones

- **`DataTable` and `DataGrid` take `rowTone(row)`.** It returns `'error'`,
  `'warning'`, `'info'`, `'success'` or `undefined`, the tone names `Alert`
  takes, and a toned row gets a 3px edge down its full height on the left. Red
  for a failed step, amber for a row that needs someone. Return `undefined` and
  the row renders exactly as before; leave `rowTone` out and nothing changes.
- **The edge takes no layout.** It is an inset shadow on the row, so the cells
  sit where an untoned row puts them. It holds through hover, focus and
  selection: a selected warning row keeps its edge. An open row's rail takes
  the tone too, down through its expanded detail; an open row with no tone keeps
  the brand rail.
- **Colours are `Alert`'s edge colours**, with their dark values: info
  `--brand-fg`, success `--success-fg`, warning `--caution`, error
  `--danger-fg`. Say the state in a cell as well; colour is reinforcement.
- **`RowTone` and `ROW_TONE_EDGE`** are exported from `components/data-table`
  for rows a table draws itself.
- **`WorkflowRunsTable` gains `rowTone(run)`** with the same tones and edge.
- **Stories:** Components/DataTable: Row Tones, Row Tones Dark, Runs List and
  Runs List Dark (one failed run, three waiting on someone, the rest plain, with
  a selected warning row). Workflows/Components/Workflow runs table: Needs
  Attention and Needs Attention Dark.

## 2026-11-27 — Recipes: Chat, Chat history and Settings from Finals 2.0

Three new recipes inside the shared app shell. The old Chat/Recipes stories stay
until the cleanup PR.

- **Recipes/Chat** is the shell's `chat` route. Before the first message, a
  centred `PageBand` greeting with the composer lifted over its edge, today's
  suggestions and "Pick up where you left off". Once a chat begins, a slim band
  with its title, New chat and Share over the thread; follow-ups on the circle
  rail; the AI notice as an `Alert variant="bar"` docked over the composer; and
  quotes in the subtle, italic, snug blockquote style. The Chat panel lists the
  chats under Pinned, Today, Yesterday and Previous 7 days, with search, a
  History row and New chat in its heading. A past chat opens at
  `/chat/c/<id>`. Stories: Default, Dark, Tablet, Portrait, Conversation,
  ConversationDark, Answering.
- **Recipes/Chat history** at `/chat/history`: a `PageBand` with New chat;
  search; Any time / Today / This week / Custom range, with a date popover that
  checks its dates; label pills with counts; the chats grouped by day beside a
  preview with Continue, Pin, Share, Rename and Delete (with undo), the last
  answer, sources, and follow-ups that start a new chat. Below 900px the list
  and preview take turns. Stories add Loading, LoadError and Empty.
- **Recipes/Settings**: the one Settings dialog over the chat page, opened from
  the rail's Settings item (Profile and look) and the account menu (Answer
  features). Stories: Default, Features, Dark, FeaturesDark, Tablet, Portrait.
- **Conversation**: `landing` lays out the page before the first message
  around the composer it is handed; `notice` docks a standing notice over the
  composer and hides the disclaimer while it shows; `quote` passes a
  blockquote style to each message. New stories: Landing, WithNotice.
- **InSideMenu**: `action` puts a page's own button at the end of the panel's
  heading, for something only the page can do (the chat's New chat).
- **PageBand**: `align="center"` centres the title and line over a centred
  page body, keeping the trail at the start. New story: Centred.
- **Fixtures**: `fixtures/platform/conversations.ts`, one list of past chats
  for the panel, the pick-up list and the history page.
- **Tests:** e2e for each recipe and for the three component additions; unit
  tests for `InSideMenu`'s action and `PageBand`'s alignment.

## 2026-11-27 — Recipes: Ingestion and Tenants from Finals 2.0

- **Recipes/Ingestion** (new), the shell's `/t/<tenant>/ingestion` page.
  `PageBand` with "1 failing · Show details" and its figures (Documents,
  Sources syncing, Added this week, Last sync), and Schedule a sync, Connect an
  API and Upload documents in the band. Upload documents opens the Add a source
  wizard. Below it, one card holds the sources `DataGrid`: a Filters panel
  (Status, Type), chips in the search box, Export (CSV, JSON), a bulk bar
  (Sync now, Pause), pagination, and Sync now / Edit / More on every row.
- **Recipes/Tenants** (new) replaces the shell's old `/tenants` page. Status
  means the tenant you are in: Alderfinch Group shows **Active**, every other
  row a muted dash.
  - `PageBand` with Show details. The figures are Tenants ("You are in
    Alderfinch Group"), Seats in use, Plans (6 · 6 · 3) and New in the last 90
    days. Import from CSV and Add a tenant sit in the band.
  - The grid shows plan · region under each name, the primary contact, a seats
    bar that says "nearly full" at 90%, and the created date.
  - Every row has **View details**, **Edit** and **More actions**: Switch to
    this tenant (not on the one you are in), Copy tenant ID, Manage people, a
    rule, then Delete tenant… in red, disabled on the tenant you are in ("You
    are in it"). On the last three rows of a page the menu opens upward.
  - Filters: Plan, Region, Created (Last 30 days, Last 90 days, Over a year ago)
    and Has active seats. Bulk: Change plan, Export, Delete. `/tenants?q=…`
    starts with a search and `/tenants?details` with the strip open.
  - The Home panel reads "15 tenants · 1,204 people" under Tenant Admin and
    "Every organisation, and the one you are in" under Tenants.
- **DataTable: `rowActionsVisible`** (`'hover'` by default, or `'always'`).
  `always` draws the row actions on every row instead of on hover, for a list
  whose action is the point of the row. `DataGrid` passes it through. New story:
  Components/DataTable › Row Actions Always.
- **Popover: `align="above-end"`** rises from the anchor, lined up with its
  right edge — for a row menu near the foot of a list. Story: Above End.
- **`MenuSeparator`**: a rule between groups of menu items; the arrow keys pass
  over it. Story: Primitives/Menu › With Separator.
- **Icons:** `UsersIcon` and `SwitchIcon`.
- Each recipe has Default, Dark, Details open, Tablet (1024), Portrait (834,
  dark), Empty and No match stories; Tenants adds Row Menu Open and Row Menu
  Open Dark. Fixture dates move with today, so date
  filters always find something.
- **Tests:** e2e for both pages (Details, filters, sorting, paging, bulk
  select, row actions and the row menu, export, empty and no-match states, and
  nothing cut off at 1024 and 834), and for `rowActionsVisible`, `above-end`
  and `MenuSeparator`. The shell's
  older tenants-table tests are gone with that page.

## 2026-11-27 — Recipes: Overview and Insights from Finals 2.0

- **Recipes/Overview** is the new landing page, and the shell's Home page
  (`app-shell/pages/HomePage.tsx`) is gone. It has:
  - a greeting band with an "Ask Acme, or jump" search. It asks Chat, or jumps
    to an action in any section, and ⌘K focuses it;
  - floating section tabs grouped Use · Build · Automate · Measure · Govern,
    each with a count of what waits in it. Number keys 1–8 open a tab;
  - quick actions and a Hide numbers switch;
  - Answer quality, the Sections list, Needs you, and Pick up where you left
    off with a filter;
  - a view of one section when you pick its tab.
    Only the sections the tenant has are shown.
- **Recipes/Insights** renders for the shell's `insights` route. It has:
  - a PageBand with the date range (14 days, 7 days, Today, or a custom range
    in a popover) and Export;
  - four large and six small StatTiles, Questions per day and Top topics;
  - three sections: Evaluation scores (score lines you can hide, low-scoring
    sources, test suites that open), User feedback (ratings, reasons that
    filter the comments) and Errors in responses (by day and by type, with an
    examples drawer).
    Every figure is worked out from the range and the range before it. The
    charts use one hue, the accent; the score lines differ by dash.
- **SegmentedControl** `tone="inverse"` and **Omnibox** `tone="inverse"` are
  for controls on the navy band. **PageBand** `footer` is a row along the
  band's bottom.
- Stories: Default, Dark, Tablet (1024), Portrait (834, dark), plus Overview's
  Chat-only tenant, and Insights' Today and no-earlier-data ranges.
- Tests: e2e tests for the tabs, keys, search, Hide numbers and filters; the
  range switch, the custom range, the section links, the score toggles,
  comment filters, the drawer and the suites; and the new tones and footer.
  There are unit tests for the Insights figures and the PageBand footer.

## 2026-11-27 — App shell: the Finals 2.0 frame

The first step of moving every recipe onto the Finals 2.0 designs.

- **Home's panel lists every area.** Recipes/App shell's Home app now opens
  the panel from the Finals 2.0 pages, using the SideMenu destinations that
  landed with the panel rows:
  - Overview, then Use (Chat), Build (Ingestion, Chat Config), Automate
    (Workflows Studio), Measure (Insights, Evaluations Manager) and Govern
    (Audit & Compliance, and Tenant Admin with Tenants, People and roles, and
    Usage and plans under it);
  - each row has a line on how it is doing and a status dot.
    `buildHomePanel(tenant)` in the platform fixtures builds it, listing only the
    areas the tenant has.
- **Ingestion, Insights and Tenants are Home's pages.** Opening one keeps the
  Home panel up with its row marked, rather than leaving you in an app with no
  panel. Chat, Workflows and Tasks stay apps of their own. All apps still lists
  Ingestion and Insights.
- **The top bar matches Finals 2.0.** The tenant switcher moves beside the logo,
  and the pinned tabs leave the shell. The `PinnedPages` component itself is
  unchanged.
- **Tests:** the shell's e2e tests cover the Home panel, Ingestion and Tenants
  marking their rows, Chat keeping its own panel, and where the switcher sits.

## 2026-11-27 — SideMenu: destinations in the panel, and an overlay below 1200px

- **A panel can list destinations: `SideMenuPanel.sections`** (grouped like the
  menu's own `sections`). The menu draws each one as a `MenuPanelRow`, marks the
  page you are on, and puts them above the panel's `content`. A page listed only
  in a panel (Tenants, under Home) still makes that panel's app the one you are
  in.
- **`MenuDestination.description`**: a second line under the label where a
  panel lists it ("13 of 14 sources syncing").
- **`MenuDestination.status`** (new type `MenuStatus`): a small dot before the
  label. The tone names `Alert` takes — `warning` (the attention orange),
  `error`, `info` (blue, for running work), `success` — plus `idle`, a hollow
  ring. Drawn with `StatusDot`; the label or description says what it means.
- **Children** of a listed destination sit indented under it behind one
  continuous 1px rule, as a group named after the parent. Their pills stand 6px
  clear of the rule, and a child's label starts 20px right of its parent's. The
  current child is marked; its parent is not. Any depth works.
- **Below 1200px the panel slides over the page** (absolute, beside the rail,
  with a shadow) instead of pushing it, and starts closed whatever
  `defaultPanelOpen` says. The active rail icon (now with `aria-expanded`) and
  the collapse button open and shut it; Escape shuts it and returns focus to the
  rail, and picking another page shuts it. Crossing 1200px either way starts
  over: open beside the page, shut over it. `onPanelOpenChange` hears each
  change, so a host that controls `panelOpen` can follow.
- `flattenMenu`, `matchDestination` and `parentOf` now reach grandchildren.
- **`MenuPanelRow`** is one 8px-radius pill for hover, current and keyboard
  focus (it was 7px), at the top level and in a sub-list. Its focus ring is
  drawn inside the row, so a panel's scroll area never cuts it off; the All
  apps tiles do the same. Its `dot` is drawn with `StatusDot` and looks the
  same as before.
- **Stories:** Home Panel, Home Panel Dark, Tablet. The older stories' sample
  rows use neutral names.

## 2026-11-27 — Settings: one dialog for profile, look and answer features

- **New `SettingsDialog`** (Components/Settings → Dialog): a centred dialog,
  about 980×640, built on `Modal`.
  - On the left is a list of sections. Below 900px the list becomes a row of
    tabs above the pane, and the arrow keys move between sections either way.
  - The pane shows the open section's title, a line under it, and its content.
  - The footer has the section's own reset button, a "Saved" note and a
    primary Done button.
  - Sections are data: `sections` takes `id`, `label`, `icon`, `description`,
    `content` and `reset`. The open section can be left to the dialog
    (`defaultSection`) or controlled (`section`, `onSectionChange`).
  - Focus opens on the pane, so the close button no longer opens with a focus
    ring.
- **New pieces for the dialog**, all in `components/settings`:
  - `ProfileCard`: avatar, name, a plan pill, the email and a "Manage
    account" link.
  - `ThemeModePicker`: Light / Dark / Match system on the `SegmentedControl`.
  - `AnswerPreview`: a small sample answer that shows or hides reasoning, tool
    calls, citations and the source strip, message actions, turn details and
    follow-ups (on the follow-up circle rail), driven by `show`.
- **New `useThemeMode`** (`lib/settings`) returns `mode`, `setMode` and `dark`.
  It stores `light`, `dark`, or an empty value for "match system", which is
  the shape `brand/head.html` already reads. It applies the `dark` / `light`
  class when the choice changes, but not on mount.
- **`PalettePicker`** now draws cards with a check on the chosen one, and a
  one-line note about it under them. Its default title is "Dark palette". The
  shipped palette notes are rewritten.
- **`HighlightPicker`** now draws named swatch chips, plus a preview line
  whose `<mark>` takes the chosen highlight (`preview`; `null` hides it).
- **`FeatureToggles`** rows now use the `Switch` primitive, with the label on
  the left and the switch on the right. Sections are divided by hairlines.
- **Demo recipes:** the two side panels (User settings, Feature toggles) are
  replaced by one Settings dialog (Chat/Recipes/Settings dialog). The account
  menu's two entries open it on "Profile and look" or "Answer features". The
  demo state gains `themeMode`, `setThemeMode` and `dark`, and the top bars'
  theme buttons now follow the same setting. "Reset appearance" also returns
  the theme to Match system.
- **Stories:** Components/Settings gains Theme mode, Profile, Preview and
  Dialog. Chat/Recipes/Settings dialog has Profile And Look, Answer Features,
  Dark, Dark Profile And Look and Narrow.

## 2026-11-27 — StatTile: the Insights tile

- **`StatTile` takes `size`: `'large'` or `'small'`.** With it, the tile is a
  card with the label above the value, as at the top of an Insights page. Leave
  it out and the tile is the bare figure it was before (value above label,
  styled with the class props), so existing uses don't change.
- **`unit`**: set after the value, smaller and in soft ink ("92.4 %",
  "371 of 500", "1.4 s").
- **`change`** (`StatTileChange`: `text`, `direction`, `upIsGood`): the line
  under the value. The tile draws the arrow and colours the line by whether the
  move is good news, never by its sign: `upIsGood: false` makes "↑ 14%" red for
  an error count and "↓ 0.1 s" green for a wait time. Without a `direction` the
  line is muted and has no arrow ("No change", "24 people"). Screen readers hear
  "Up" or "Down" in words.
- **`sparkline`**: an array of numbers, oldest first, drawn as a 2px accent line
  over a soft fill of the same hue, with no axes. It is decorative (hidden from
  assistive tech) and takes the dark accent in dark mode. Fewer than two
  numbers draw nothing.
- **`footer`**: the tile's last line, usually a `Link` to the section behind
  the figure ("Evaluation scores ↓").
- **Stories:** Large, Small, Changes, Large Without Sparkline, Playground,
  Dark. The Compact story's label is now "Median response".

## 2026-11-27 — PageBand: the navy title band

- **New `PageBand`** (Components/Page band), exported next to `PageHeader`. It
  is the band at the top of every Finals 2.0 page:
  - an optional trail (`breadcrumbs`, drawn in Breadcrumbs' `inverse` tone);
  - the title as the page's one `h1`, and a `description` line under it;
  - the page's `actions` on the right, wrapping under the title on narrow
    screens;
  - `details`: a "Show details" link at the end of the description, with an
    optional `summary` before it in an attention colour ("5 need a look"). It
    opens a strip of up to four figures (`stats`: label, value, note); a figure
    with `onSelect` is a button, say to filter the list below. Open state can be
    left to the band (`defaultOpen`) or controlled (`open`, `onOpenChange`).
  - `children`: the page body, whose top edge lifts 44px over the band so the
    first card overlaps it.
    In dark mode the band is a dark panel with a hairline under it, like the top
    bar. Inside the band `--on-brand-solid` is pinned to white, so Button's
    `inverse` stays legible in dark mode too. `PageBandProps`, `PageBandDetails`
    and `PageBandStat` are the types.
- **`Button` gains `variant="inverse-solid"`**: a white fill with brand ink, the
  one primary action on a brand band. It stays white in dark mode. Secondary
  actions on the band use the existing `inverse`.
- **New brand token `--on-brand-attention`** (`text-on-brand-attention`): a light
  amber that reads on the navy band and on the dark panel. Only for counts set
  on a brand band.
- **Stories:** Default, Details Open, Nothing Needs Anyone, Title Only, Dark.

## 2026-11-27 — Alert: a square status-bar look

- **`Alert` takes `variant`: `'panel'` (default) or `'bar'`.** Leave it out and
  the alert looks as it did before: a rounded card with the glyph in a tile.
  `bar` is the look for a live status strip docked to a page or a composer:
  - square corners;
  - a 3px edge down the left in the tone colour, drawn as an inset shadow so
    nothing shifts;
  - the glyph plain and inline in the tone colour, with no tile behind it;
  - a hairline border and a faint shadow instead of the lifted card shadow.

  The bold lead, the copy, the tone-coloured actions and the dismiss × are the
  same in both looks. It works with every tone. In dark mode the edge and glyph
  take the dark tone values (warning is a lighter amber). No new tokens: the
  edge uses `--brand-fg`, `--success-fg`, `--caution` and `--danger-fg`.
  `AlertVariant` is the type. The rule of thumb: live status bars are square,
  content cards stay rounded.

- **Stories:** Primitives/Alert gains a Variant control, Looks and Looks Dark
  (every tone in both looks), and Docked Above Composer (light and dark), the
  "Acme can make mistakes" notice on a bar above the chat composer.

## 2026-11-25 — Markdown: blockquote options

- **`Markdown` takes four blockquote options.** Each one works alone, and with
  none set the quote looks as it did before.
  - `quoteRail`: `'subtle'` (the 2px turn rail) or `'accent'` (3px, in the new
    `--rail-accent`).
  - `quoteFont`: `'italic'` (soft ink) or `'regular'` (upright, full ink).
  - `quoteSpacing`: `'snug'` (16px left) or `'roomy'` (12px above and below,
    14px either side).
  - `quoteTint`: a light `--quote-tint` wash behind the quote.
- **`ChatMessage` gains `quote`**, which passes those four options to the
  answer's `Markdown`. `MarkdownQuoteStyle` is the type for that group.
- **New brand tokens:** `--rail-accent` (`brand-200`) and `--quote-tint`
  (`brand-600` at 3% in light, `brand-200` at 6% in dark), with
  `border-rail-accent` and `bg-quote-tint` utilities. `.turn-rail-accent` is the
  3px modifier for `.turn-rail`. The plain `.turn-rail` that reasoning, tool
  payloads and the trace use is unchanged. The accent rail is decorative: on a
  light panel it is under 3:1, so pair it with the tint or with italic when a
  quote has to stand out by itself.
- **Stories:** Chat/Components/Markdown: Quote Looks and Quote Looks Dark, with
  Controls for each option. Chat/Components/ChatMessage: With Quote and With
  Accent Quote.

## 2026-11-14 — DataGrid: the table, its filters and export in one

- **New `DataGrid`** (Components/DataGrid). It takes everything `DataTable` takes,
  plus the search box, the filter panel and export, so a list page is one
  component. It replaces `FilterBar`, which is gone along with `FilterStyle`,
  `filterStyle` and the Components/FilterBar stories: put the `FilterBar` props on
  `DataGrid` (`label` becomes `searchLabel`, `showHeader` becomes `showSearch`,
  `title` becomes `panelTitle`), drop `filterStyle`, and move the `DataTable` props
  onto it. `FilterTerm` and `FilterTermField` now come from `components/data-grid`.
- **One search box, no styles.** Click it while empty for the quick picks. Type
  for values from the data first ("bay" offers Bayshore Foods in Name), then
  the filters and dates that match, then search every field or narrow to one.
  Enter picks the top one and the menu closes; click again for the quick picks.
  A value picked from the data is an exact term (`exact: true`, chip "name is");
  hosts should match it exactly. `findMatches` sets where the values come from
  (the rows in hand by default).
- **The docked panel is the grid's first column**, in the table's frame and
  always as tall as the table. Its fields scroll inside, with a fade, instead of
  stretching the page. Below `lg` it sits above the table. `FilterPanel` gains
  `layout="fill"` for this.
- **Export** sits right of the search box: `exportFormats` (`'csv'`, `'json'` or
  your own) and `onExport(format, scope)`. One format is a plain "Export CSV"
  button; two, or any selection, open a menu that also asks for selected or all
  matching rows. `toCsv`, `toJson` and `downloadFile` build the file for rows in
  hand; `toCsv` keeps text that looks like a formula from running in a spreadsheet.
- **`DataTable` gains `maxSelections`.** `1` draws radio buttons, and a new pick
  (or a click on the row) replaces the old one. Above 1, a pick past the limit
  drops the oldest. Select-all only shows when the page fits under the limit.
  `rowLabel` names rows for the checkboxes and the bulk bar ("Crestview
  Builders selected").
- **Empty, error and loading keep one height.** The rows area is never shorter
  than `minBodyHeight` (`22rem`, about seven rows; `none` turns it off). The
  empty state has an icon and an `emptyAction`; `error` with `onRetry` draws a
  Try again state, never "nothing to show". In a `DataGrid` with filters on, no
  rows shows "Nothing matches" with the filters as removable chips and Clear all.
  The default empty title is now "Nothing here yet".
- **Pagination is built in.** `DataTable` and `DataGrid` take `pagination`: the
  same props as `Pagination` (page, size, `totalElements`, `onPageChange`, and
  `onSizeChange` with `sizeOptions` for rows per page). `totalPages` is worked
  out when left out, the controls dim while `loading`, and the bar hides while
  there are no rows at all. `footer` is still there for anything else.
- **`Omnibox`** closes its menu when a suggestion is chosen.
- **Shared pieces.** `StateMessage` (data-table) draws every empty, no-match and
  error message; `IconTile` gains a `danger` tone for it. The no-match chips are
  `FilterChip`s, the export menu's row choice is a `RadioGroup`, and `RADIO_CLASS`
  (radio-group) is the one radio look, used by the table's pick-one column too.
  `termMatches` and `downloadRows` (data-grid) replace the filtering and export
  code each host repeated.
- **Stories, trimmed to everyday references.** Components/DataGrid: Simple list,
  Everything, Pick one, States, with docs naming the parts it is built from.
  DataTable keeps Basic, Selection, Expandable rows, Loading, Empty, Paged and
  Sorting. FilterPanel keeps Pinned, Floating and Several dates. Omnibox keeps
  Empty, With chips, Many chips (now with a long one) and Quick picks.
  Pagination keeps Default, Compact and Custom labels.
- **Stories:** Components/DataGrid: Everything, Pick one, Up to three, States.
  The Tenants page and the Runs list are built on `DataGrid`.

## 2026-10-27 — Breadcrumbs: one component for every trail

- **`Breadcrumb trail` is part of `Breadcrumbs`.** Pass `items` (`BreadcrumbEntry`:
  `label`, optional `href`) and `Breadcrumbs` draws the trail; pass children and
  you compose `BreadcrumbList`, `BreadcrumbItem`, `BreadcrumbLink`,
  `BreadcrumbPage` and `BreadcrumbSeparator` yourself, as before. The
  `BreadcrumbTrail` component, its `BreadcrumbTrailItem` and `BreadcrumbTrailProps`
  types and the Components/Breadcrumb trail stories are gone. It was never in the
  package entry points, so only a deep import of `components/breadcrumb-trail`
  breaks: use `<Breadcrumbs items={…} />`, and `aria-label` in place of `label`.
- **Links go through `NavigateProvider`.** `BreadcrumbLink` is now a `Link`, so a
  client-side router takes the click wherever a trail is drawn. Ancestors read
  in the soft ink colour, as the trail did, rather than full ink.
- **A step without an `href` is plain text.** The old trail marked it as the
  current page; only the last step is, now.
- **New `tone="inverse"`** for a trail on a dark brand band. The focused flow's
  "Ingestion › Add a source" in the top bar (Components/Top bar → Focused flow,
  Recipes/Top bar, App shell → Wizard) is now a real breadcrumb landmark with
  the last step as the current page, instead of text with a hand-drawn arrow.
  It is 13px, not 14px semibold.
- **Stories:** Primitives/Breadcrumbs gains Three levels, Long last item, Step
  without a link, On a brand band, With a router and Composed by hand.

## 2026-10-26 — FilterBar: the quick picks are the default

- **`simple` and `advanced` swap places.** `simple`, still the default, is now
  the style with quick picks: focus the omnibox while it is empty and every date
  and small filter is one click away. `advanced` is the style for typing: the
  omnibox suggests search, field narrowings, and the dates and values that match,
  and offers no quick picks. The Filters button and panel are the same in both,
  and switching never loses a filter. Anyone who passed `filterStyle="advanced"`
  for the quick picks should drop it or pass `"simple"`; anyone who relied on the
  old default for typing should pass `"advanced"`. The placeholders and the
  switch links follow: the quick picks now offer "Switch to advanced", and the
  panel offers "Use simple filters". The Tenants page and the Runs list use the
  default.

## 2026-10-26 — Workflows: the workflow detail page, the run detail page, and one list

- **New recipe: Workflow detail** (Workflows/Recipes/Workflow detail), from the
  Workflow Agents to Live View design. A header with a live-run banner, then
  Overview, Runs and Versions tabs. Overview shows the shape, what a run needs
  and hands back, what each stage does, and who decides, which systems it reaches
  and how the last month went. Runs open a run's trace; "Start a run" opens the
  start form. Stories: Overview, Runs, Versions, No live run, Running, Long description, In
  app shell.
- **New components, all under Workflows/Components:** `WorkflowShape`,
  `WorkflowStageList` (with `WorkflowStepCard`), `WorkflowApprovers` / `WorkflowSystems` / `WorkflowStats` (Workflow side
  cards), and `WorkflowRunsTable`. The page's header is part of the recipe, and
  `WorkflowVersions` is a recipe beside it. `FlowBlueprint` gains
  `appearance="definition"`: numbered lanes, one pale fill, dashed for a step
  that only sometimes runs.
- **New contract: `WorkflowSpec`** (`WorkflowStageSpec`, `WorkflowStepSpec`,
  `WorkflowRunRow`, …) with `shapeOf` and `shapeLine`. Its sample spec reuses the
  sample run's own step ids and typed inputs and outputs.
- **New recipe: Run detail** (Workflows/Recipes/Run detail). One run's trace: a
  row of stage tiles, the steps of the chosen stage, and one step opened up with
  its calls against the clock, the agent's reasoning, its input and output, and
  the raw record. It opens on the stage and step the run is waiting at. The
  workflow's Runs tab opens it, and its trail goes back to the workflow.
- **New components for it:** `TraceStageStrip`, `TraceStepList`, `TraceInspector`,
  `TraceSequence` and `TraceStatusIcon` / `TraceKindTag` (Trace status). Each has
  a status shape as well as a colour.
- **New contract: `RunTrace`** with `summarizeStages`, `currentStageId`,
  `currentStepId`, `formatDuration` and `spanRecord`. Nothing in it is on the run
  wire protocol yet. Its sample trace is a run waiting on its reviewer, with a
  second copy in which one lookup timed out and was carried on past.
- **Shared pieces, not repeats.** New **Breadcrumb trail** and **Section card**
  components (Components/) replace markup the workflow pages each wrote by hand,
  and the pages now use `pageColumn`, `DescriptionList` and the `STEP_KIND_LABEL`
  vocabulary. That vocabulary lives in one place for the step node, its badges,
  the workflow's step cards and the trace page; the trace page's kind tag now
  says **Approval** and **System call** like the canvas does, not Person and Tool
  call.
- **The RFP response example is gone**, from the table's summaries and the stories
  and tests that used it, in favour of more of the one review example: the
  table's tenth workflow became a second ten-stage run, waiting on a
  committee. The wire protocol's `rfp-response` variant id
  stays, since a server may still send it.
- **The Runs list is the workflows table, in one place.** The Workflows table
  and Runs list recipes are merged into **Workflows/Recipes/Runs list**
  (`RunsListPage`, was `WorkflowsTablePage`). A row opens to the run's blueprint,
  "Open live view" still goes to the live page, and **Workflow details** goes to
  the workflow's page where there is one (`detailHrefFor`). Stories: Runs, **In
  app shell**, Empty, Needs a person, Start a workflow. The page title is
  **Workflows**, not Runs. The shell's own `RunsPage` is gone, so `AppShell`
  shows a placeholder for Workflows until a host gives it a page through
  `renderSpace`; the app shell's **Runs** story is removed. The Workflows
  menu's first view and its pinned label read **All workflows**.

## 2026-10-23 — Workflows: one worked example, a review run

- **The incident triage, employee onboarding and RFP response examples are
  gone:** their stories, e2e tests and scripted runs (`incidentTriage`,
  `onboarding`, `rfpResponse` in `fixtures/`), and the fixture-run harness only
  they used (`FixtureWorkflow`, `createFixtureRunSource`, `RunScript`). The
  review is the one run the stories, tests and `npm run test:static-workflows`
  walk through; that script now checks its approve, decline and request-changes
  paths.
- **Kept as data, not examples:** the table's twenty workflow summaries, and the
  wire protocol's variant ids, which a server may still send. `RUN_CONTRACTS`
  now holds that review's contract only. The step-node "With content" story
  carries a few steps of its own, since the RFP run was where its content came
  from.

## 2026-10-23 — The standard side menu: an app rail and a panel you can drag

- **`SideMenu` is now a rail of the apps and a panel for the one you are in.**
  The rail (68px, always there) has an icon and a short name for each app, a
  badge on Tasks, and Settings at the foot. Pressing the icon of the app you
  are in folds its panel away and brings it back; with the panel folded,
  resting on the icon opens a card with the short version, and **Pin panel**
  brings the panel back. The grid at the top opens **All apps**: every
  destination as a tile, a search, and pages visited lately. The panel's edge
  is a handle: drag it, use the arrow keys, or double-click to reset (200 to
  420px). Its props changed: `sections` and `activeId` stay; `rail`, `panels`,
  `appsHeading`, `places`, `footLinks`, `panelOpen` are new; `mode`, `openIds`
  and `onOpenIdsChange` are gone.
- **New pieces for what a panel holds:** `MenuPanelSearch`, `MenuPanelLabel`
  and `MenuPanelRow`, so the panels of different apps read alike. `MenuBadge`
  is removed. `MenuDestination` gains `shortLabel`.
- **`AppShell` docks that menu on every page.** The Workflows panel has a
  search, Views and Recently viewed. The Chat panel is filled by the chat page
  through `InSideMenu` (children only now; the `rail` prop is gone): New chat,
  search, filters and recent chats, from the new **`ChatMenuBody`**, which the
  standalone `ChatMenu` frames in its own sidebar. `ChatMenu` loses `embedded`.
  The shell's top-bar button opens the menu only on a narrow screen.
  `initialMenuMode` is now `initialPanelOpen`. On a run's canvas the app panel
  starts folded, because the run has a panel of its own.
- **The run's panel is back beside the rail** and has no brand: **`RunSidebar`**
  loses `appName`, and its header reads "Run". This reverses the previous
  entry's move of the outline into the menu: **`RunOutline`**, **`RunOutlineRail`**
  and `InAppShell` are removed.
- **New icons:** `AppsIcon`, `HelpIcon`, `PanelCollapseIcon`.

## 2026-10-22 — One side menu: the run outline moves into it

- **The live run page no longer has a side panel of its own.** Its run card,
  workflow picker, stages and "Needs you" are now a **This run** section of the
  platform's side menu, under the destinations, so the page uses the same menu
  as every other. Folded to the rail, the section is the stage markers and a
  badge for what needs you. The shell docks the menu on workflow pages (they
  are no longer in its `FOCUSED` list) and starts it folded below 1280px.
- **`SideMenu` takes a page's own section.** New **`InSideMenu`** (children for
  the expanded menu, `rail` for the rail) and **`SideMenuSlotProvider`**; the
  section is a portal, so it keeps the page's state. `AppShell` provides the
  slot. `MenuBadge` is now exported.
- **Breaking for hosts:** `RunSidebar` is gone, replaced by **`RunOutline`** and
  **`RunOutlineRail`** (no `appName`, no `onCollapse`). `WorkflowDemoPage` has to
  sit inside a `SideMenuSlotProvider` to show its outline, which `AppShell` is.
  `RunTopBar` loses `runPanelOpen` and `onShowRunPanel`: the menu's own button
  folds and opens it. The tablet "Run outline" dialog is gone with it.
- **Stories:** the whole-run stories now render inside the shell
  (`InAppShell`), so the outline has a menu to be drawn in.

## 2026-10-22 — Workflows: inputs and outputs

- **Steps say what they read and produce.** The Step details panel and the
  full-width step view show a step's **Inputs** (each with where it came from)
  and **Outputs**, with this run's values. A value the run has not reached reads
  "Not ready yet", "Waiting on this step", "Being produced" and so on, by
  status. New component **`StepInputsOutputs`**; `StepInspector` and
  `StepDetail` take an optional `io`.
- **Starting a run asks for its inputs.** New **`RunInputsForm`** (one field per
  input, by type; it will not submit with a required field empty) and
  **`StartRunDialog`** (the form in a modal, with a workflow picker when there
  is a choice, a refusal notice, and a "Run started" state). The run page's
  workflow switcher goes through the form when a workflow asks for inputs.
- **New component: `RunContract`,** a workflow's inputs (required or optional)
  and outputs (and where each goes), for the workflow detail page.
- **New component: `IoTypePill`,** the mono type tag beside a field's name.
- **Engine: `resolveStepIO`, `validateIO`, `PENDING_OUTPUT`.** An input's value
  is read off its source's output once that step is done, never stored twice.
  `RunGraph` gains `io` and `inputs`; `StepChange` gains `io`;
  `RunSource.start` and `useRun().start` take the start values.
- **Wire protocol** (coordinate with `workflow-ws-server` and
  `chat-workflow-mock-api`): `WireStep.io`, `StepPatch.io`, `WireRun.inputs`,
  `VariantInfo.inputs`/`outputs`, `run.start` `inputs`, and the `IoType`,
  `StepInput`, `StepOutput`, `RunInputSpec` and `RunOutputSpec` types. All
  optional on read.
- **Fixtures.** Every step of the review, RFP, onboarding and incident runs has
  I/O, written one line each way through the new `io()` helper; each run
  declares its start inputs and outputs. The fixture source holds output values
  back until a step finishes.
- **Recipes:** a **Start a workflow** story on Workflows table.
- **Tests.** Unit tests for `resolveStepIO`, `validateIO`, the reducer's `io`
  patch, and the wiring of all four fixtures; browser tests for each new
  component, the RFP run's panel before and after approval, and starting a
  workflow from the table.

## 2026-10-21 — Chat: the humanized assistant, a marble bust

- **The Marble bust won the avatar review.** The humanized assistant is
  Aristotle as a marble bust, wherever the assistant appears; otherwise it is
  the Orb. Apps turn humanized on for super admins.
  It blinks at rest, tilts its head while thinking and nods while talking,
  and reduced motion stills it.
- **`AssistantAvatar` takes a `kind`:** `orb` or `marble-bust`. Without one it
  draws what the nearest **`AssistantAvatarProvider`** sets, and the Orb when
  there is none. The library doesn't know who is signed in, so the host sets
  it; **`assistantAvatarFor({ humanized })`** turns the flag into a mark. Avatars
  for individual agents can join the list later.
- **The assistant's mark now goes through `AssistantAvatar` everywhere it
  speaks:** beside each answer in `ChatMessage` (thinking until the first
  words, then talking while they stream), in the widget's header and empty
  panel, and in the empty-state composer.
- **Widget: `assistantAvatar` on `WidgetContent`.** With the bust, the closed
  launcher shows it in place of the sphere.
- **Recipes:** a **Humanized** story on Full chat app and on Widget on a
  host page; both take a `humanized` flag.
- **Tests.** Unit tests for `assistantAvatarFor`; browser tests for the bust's
  size and motion, the provider, and both recipes plain and humanized.

## 2026-10-21 — Chat: the Ghost prompt greeting

- **The empty conversation is the Ghost prompt.** The greeting, then the
  composer, then today's suggestions, all left-aligned. While the box is empty
  the assistant types each suggestion into it in turn; once a question is
  whole, Tab or → puts it in the draft (it never sends by itself), and typing
  anything hides it. With reduced motion each question appears whole and
  changes every six seconds. Screen readers hear the finished question as the
  box's description, not each character.
- **`Greeting` is a two-tone headline:** "Good morning, Joe." then the
  assistant's question, "What are we working on?", in a quieter colour, as one
  `h1`. New `question` prop. The Orb is no longer drawn here, and "How can I
  help you today?" is gone.
- **`SuggestedQuestions` are rows, not cards:** the question, its reason on the
  right and an arrow, under a "Suggested for today" label. New `activeIndex`
  marks the row being typed into the composer. Reasons drop out when `compact`
  and below `sm`.
- **`Composer`: `ghostPrompt` and `leading`.** `ghostPrompt` takes what
  `useGhostPrompt` returns and draws it where the placeholder would be, with a
  "Tab to use" hint once whole; `leading` puts a mark at the start of the text
  line. Both are optional and change nothing when omitted.
- **New hook: `useGhostPrompt`** (exported with `GHOST_TIMING`), headless:
  type, hold, erase, next. Pauses while disabled and carries on with the next
  question.
- **New component: `AssistantAvatar`,** the assistant's mark with an `idle`,
  `thinking` or `talking` state. It draws the Orb today; the chosen avatar goes
  in here. New `animate-orb-talk` motion token.
- **New icon: `ArrowRightIcon`.**
- **Tests.** Eight unit tests for `useGhostPrompt`; browser tests for the
  ghost prompt (typing, Tab, typing over it, reduced motion), the rows (reason,
  active row, phone width, compact), the two-tone heading and the empty
  state's order.
- **Design.** Built from `designs/assistant-greeting/greeting.html`, section
  "As its own page".

## 2026-10-09 — Workflows: a table of workflows, foldable stages, richer steps

- **New recipe: Workflows table.** Every workflow in a tenant and where its
  live run stands, on the library's own `FilterBar`, `DataTable` and
  `Pagination` — none of the three changed. Status is the one filter: its three
  values are quick picks the moment the search field is focused, and it is in
  the Filters panel too. Sorting goes through `sortRows`. Opening a row shows
  who the run is waiting on and the run's shape. Ten mocked workflows; nothing
  on the page loads React Flow.
- **New component: `StageProgress`.** One segment per stage, sharing the width
  equally, so five stages and ten line up in a column. Filled for done and
  current, outlined for not reached; orange only when the run is waiting on a
  person.
- **New component: `FlowBlueprint`.** A run's whole shape with nothing to read:
  one bar per step, one column per lane, lines for what feeds what. Plain DOM
  and one SVG.
- **Any stage folds.** A folded stage is a narrow column of bars, one per step,
  coloured by status (new node: `FoldNode`). Fold from the eye on a lane header
  or the eye beside the stage in the run panel; unfold from either, or from the
  folded bars. A run of more than six stages opens with the stages away from the
  current one already folded, and a stage the run reaches is unfolded for you.
  New icons: `EyeIcon`, `EyeOffIcon`.
- **The Compact view and the Normal / Compact toggle are gone.** There is one
  view. `StageNode`, `buildStageNodes`, `buildStageEdges`, `StageLayout` and the
  `View` type are removed; `WorkflowCanvas` and `RunTopBar` no longer take
  `view`.
- **Steps can carry `content`:** facts, a decision's branches, section progress,
  the tools an agent called and a one-line note, drawn under the result line.
  Such a step is 248px wide, and its column is spaced by a computed height
  (`stepHeight`). Runs without content are placed exactly as before.
- **A sixth step kind, `flow`:** a step that runs another workflow and waits
  for it.
- **Run panel.** Given `recent`, it splits into Stages and Recent tabs; Recent
  is the new `RecentRuns` list, grouped by what each run needs. The user card at
  the bottom is removed, and so is the `actor` prop.
- **Theme switch.** Removed from the run page's bar and added to the platform
  shell's top bar, left of Notifications.
- **Wire protocol (additive).** `WireStep.content`, `StepPatch.content`, the
  `flow` step kind and the `rfp-response` variant id. `workflow-ws-server` needs
  the same additions before it can send them.
- **New fixture and stories.** "RFP response" is a ten-stage run with content
  on its steps, and a review whose inspector has the recommendation, the open
  risk and the trail. Stories for every new component.
- **Tests.** 19 new unit tests (layout, builders, the summaries fixture) and
  five new browser tests (four for the table, one for a folded stage). The
  stage-node tests went with the component.
- **Design.** Built from the "Workflow Agents to Live View" design canvas.

## 2026-10-08 — DataTable sorting by type, and FilterBar header and panel switches

- **FilterBar: `showHeader` and `showPanel`,** both `true` by default. `showHeader={false}`
  drops the search box and the Filters button; a panel that is still on becomes a
  docked rail that is always open, with nothing to close or pin. `showPanel={false}`
  drops the panel and its button, and the omnibox stays the way to filter, minus the
  quick picks' "Custom" range, which opened the panel. Both off draws only the table.
  New stories: `NoPanel`, `NoHeader`, `TableOnly`.
- **DataTable: sort by type.** A column says how its values compare with `sortType`:
  `text` (case-blind, "Suite 2" before "Suite 10"), `number` (88 before 412) or
  `date` (ISO strings, `Date`s and timestamps). New `sortRows(rows, sort, columns)`
  orders rows in the browser by those types. A row with no value goes last either way,
  equal rows keep their order, and `sortValue` reads a derived value.
- **DataTable: turning sorting off.** `sortable: false` on a column keeps its `sortKey`
  but takes it out: no button, no arrows, never in a request. `sortable={false}` on the
  table turns every column off. A sort in the host's state that names a column that is
  off is ignored.
- **A request that cannot fail on a field the backend does not support.**
  `toSortParam(sort, columns)` writes the `sort=` value from enabled columns only and
  returns `undefined` when none is sorted, so the call is made with no `sort` rather
  than a bad one. `isColumnSortable` is exported too.
- **Fixes the tests found.** The twelve-column test table lost the end of "Duration" and
  "Priority" once sort arrows took room, so they are wider. The Tenants recipe sorts with
  `sortRows` and its Created column is typed as a date.
- **Tests.** 26 unit tests for the sort rules; 6 browser tests for sorting by type in
  `DataTable`, 5 for the switches and 4 for sorted columns in `FilterBar`, and 1 for the
  Tenants page; the cut-off checks now cover four more stories. 3 + 4 new stories.

## 2026-10-08 — FilterBar (new): one list of filters, three ways to see it

- **New component.** `FilterBar` is the toolbar above a table: a Filters button,
  the omnibox, and the panel the button opens. All three read one list of
  `fields` — the same list `FilterPanel` already took — so a filter set in one is
  set in all of them. The host still owns every value, the typed terms and the
  style.
- **Every filter is a chip in the omnibox,** dates included. A date chip names its
  field and the dates its preset stands for: `started: Last 90 days  Jul 11 – Oct 8,
2026`. Backspace in the empty field takes the last chip off, as before.
- **Typing suggests more than search.** "Search every field" and "Narrow to a
  field" still come first, so Enter does what it did. After them, matching dates
  and values: typing `renew` lists the Renewal presets, `30` lists every "30 days"
  by the date it belongs to. A value that starts with what you typed (`act` is
  Active) comes ahead of dates.
- **Two styles, one set of filters.** `simple` is the button, the panel and the
  suggestions. `advanced` adds quick picks to the omnibox: focus it while empty
  and get a row of presets per date and a row of values per small filter, a click
  apiece. Arrow keys walk them, Escape returns to the field. Switching never loses
  a filter. The style is the host's (`filterStyle`, `onFilterStyleChange`).
- **The pin stays.** The panel floats over the table or docks beside it, and
  `open` and `pinned` are separate, so the pin survives closing the panel. A docked
  panel taller than the screen scrolls by itself and follows you down the table.
- **FilterPanel** groups two or more `dateRange` fields under one "Dates" heading,
  as rows that say what each is set to, one open at a time. `presets` becomes a
  grid of toggles above the exact range, and `direction: 'future'` swaps in picks
  that look ahead ("Overdue", "Next 7 days") for a due or renewal date. New props:
  `footer`, `expandedDate`, `onExpandedDateChange`. The exact-range field drops its
  day-count badge in the panel: in a narrow rail it pushed the dates into an ellipsis.
- **Omnibox** chips wrap onto more lines instead of running off the edge, and a
  chip never grows past its field: a long one ends in an ellipsis and keeps its
  remove button. New props: `quick`, `shortcut` (⌘K or Ctrl+K actually focuses the
  field now), `onMenuChange`; chips take `removeLabel` and `title`. Clicking a
  field that kept focus after its menu was dismissed now reopens it.
- **Date presets.** `dateRangePresets()` gains "Last 90 days" and a `short` label
  on four picks (`7D`, `30D`, `90D`, `YTD`). New `upcomingRangePresets()` for dates
  that lie ahead. `formatRange` and `formatDisplay` are exported.
- **Tenants page** now uses `FilterBar`, with a Renewal date that looks ahead. Its
  columns are sized so every header and date fits beside a docked panel; before,
  headers read `ST…` and the last digit of a date was cut.
- **DataTable fix.** Its scroll box is now `relative`. The visually hidden
  "Actions" header was placed against the page, so a table wider than the screen
  made the whole page scroll sideways on a phone.
- **A way to find what is cut off.** `tests/layout.ts` walks a screen and reports
  anything hidden by a container, text chopped with no ellipsis, and anything off
  the edge of the page; `findTruncated` lists what an ellipsis shortens so a test
  can judge it (a cell may be, a column header may not). It is checked against
  pages with known faults in `tests/layout.e2e.ts`, then run on seven `FilterBar`
  stories at 1280, 820 and 390 px, each with the omnibox focused and while typing.
- **Tests.** 34 unit tests: 24 for the filter logic, 8 for the panel's date helpers, 2 for
  the new date presets.
  59 browser tests for `FilterBar`, 21 of them the cut-off checks across three
  widths; 5 that check the checker; 11 new ones for `Omnibox` and `FilterPanel`;
  8 for the Tenants page. 14 new stories.

## 2026-10-07 — PillList (new primitive): tags with a limit and a count

- **New primitive.** `PillList` draws `items` as pills on one line, shows `max`
  of them and folds the rest into a count. `max` runs from `0` (only the count)
  to `Infinity` (all of them). Tone, variant and size are the list's; an item
  can set its own tone and leading icon.
- **The count** reads `+12`, and `99+` once the hidden number passes
  `overflowCap` (99 by default), so a list of hundreds says "a lot" and never
  draws a four-digit pill. It is outlined beside soft tags and soft beside
  outlined ones, so it is never mistaken for a tag.
- **The hidden pills open on hover.** Hovering the list, focusing the count or
  tapping it opens them in a `HoverCard` — portalled, so a table cell's
  `overflow-hidden` cannot clip it. Hover and focus come from `useHoverCard`
  (stays open under the pointer, Escape closes). A tap pins the card open until
  a press elsewhere or Escape, since touch has no hover.
- **Narrow cells.** The list stays on one line. Pills give up width before the
  count does, to a floor of three rem each, so a long tag truncates and the
  count stays inside its cell.
- **Accessibility.** A real `<ul>`; the count is a button named "N more" with
  `aria-expanded`, and the hidden labels are its description when they are plain
  text. `label`, `overflowLabel` and `empty` are props.
- **Tests.** Eight browser tests; six stories.

## 2026-10-07 — DataTable: no expand caret, outlined pills, quieter rows

- **The expand caret is gone.** Its column went with it, and so did the squeeze
  it put on the last data column. The name is still the real button with
  `aria-expanded`. An open row now has a rail down its edge and a filled
  `Avatar`; a closed row underlines whatever its first cell marks
  `data-row-title` on hover and keyboard focus.
- **Sort shows a pair of arrows.** On the sorted column the arrow for its
  direction is dark and the other is slightly grey; other sortable columns show
  the pair, grey, on hover. New icon: `ArrowUpIcon`.
- **Row actions show when wanted:** on hover, on keyboard focus, on an open row
  and on a selected row, and always on touch. The "Actions" header label is now
  screen-reader-only. New prop `actionsWidth` (default `128px`) sizes the
  column, so it no longer splits the leftover width with an unsized column.
- **Rows that span the table follow the visible columns.** The open panel, the
  empty state and the loading rows used to count columns that `hideBelow` had
  hidden, which left the header band short of the frame. The skeleton now hides
  the same columns the header does.
- **The open panel** sits on the canvas tone and starts at the table's left
  edge, not at a fixed 64 px.
- **Status pills in the tenants stories and both tenants pages** are
  `variant="outline" size="sm"`. `Pill` itself is unchanged.
- **`Avatar`** renders a `data-avatar` attribute so a container can restyle it.
- **Tests.** Four new browser tests: no caret column, hover/focus/open actions,
  the arrow pair, and the outlined pill.
- **The Tenants page's Spaces column is a `PillList`:** two spaces as pills and
  the rest behind a count, instead of one comma-joined line.
- **Design.** `designs/data-table/data-table-no-caret.html` is the mockup this
  was built from.

## 2026-10-07 — Chat history page and LoadMore

- **Recipes / Chat history page.** Conversation cards (a title, when it was
  last updated, when it was created) fetched a page at a time as the reader
  scrolls. Stories cover a slow connection, a page that fails once, an
  unreachable service, an empty history, a single short page and
  button-only loading.
- **Search and a date filter on that page.** A `SearchField` searches titles
  across the whole history, sent 300ms after typing stops or at once on Enter.
  `Tabs` in the `segmented` variant choose when a conversation was last
  updated: any time, the last 7 days, the last 14 days, or a custom range,
  which reveals a `DateRangeField`. Both are part of the request, so they
  restart the list from page one and an answer to an earlier query is
  discarded. The bar stays in reach while the list scrolls, and changing it
  returns to the top.
- **Components / LoadMore.** The tail of a list that grows. It reports that
  the end is near through `onLoadMore` and draws the four states of that end:
  more to come, a page in flight, a failure with Retry, the end. Loading starts
  `lead` pixels early and works inside any scroll container. The button stays
  while more exists, so a keyboard or a browser without the observer can still
  load; a failure is never retried by scrolling.
- **`useInfinitePages`**, beside the recipe, is the host half: one request at a
  time, a failed page asked for again rather than skipped, and rows already
  shown dropped when the list shifts between requests. It reads the existing
  `Page<T>`, so the simulated endpoint answers in the Django envelope through
  `djangoPageAdapter`.
- **Fixture.** `fixtures/platform/chatHistory.ts` holds sixty conversations
  with created and updated timestamps, relative to the day it is loaded.

## 2026-10-07 — ReferencePanel: open the original in a pop-up

- **`popOut`.** An optional button beside the Excerpt / Original switch opens
  the source's original in a dialog — the existing `Modal`, with its expand
  button, so it can take most of the window. Off by default; it needs
  `renderOriginal` and shows only on a source that has an original. It is
  offered from the excerpt as well as the original.
- **The dialog has its own zoom and page count.** Zooming it leaves the panel
  as it was, and each opening starts at 100%. Escape closes the dialog alone;
  arrow keys in it do not reach the panel.
- **Whatever `renderOriginal` draws works in it** — PDF, Word, a deck, or an
  article — since the dialog calls the same function.
- **New icon.** `PopOutIcon`.
- **Inside the panel.** The zoom stepper and the per-source view state moved
  into `zoom-controls/` and `useOriginalView.ts` so the panel and the dialog
  share them. No change to the panel's behaviour.
- **Full chat app.** Both of its panels turn `popOut` on.
- **Tests.** Five browser tests; new story `WithPopOut`.

## 2026-10-07 — ArticlePreview (experimental): a knowledge article drawn from its fields

- **Experimental.** It has been drawn from sample data only, and the Salesforce
  mapping is written from documentation, never run against a real org. Props,
  the `Article` shape and the field kinds may change without a deprecation
  step. The code says so where it is exported.
- **New component.** `ArticlePreview` draws a knowledge article — a record,
  not a file — as a sheet: title, number, version and publish date, then each
  field under its label in the article's own order. Short facts share a grid;
  a passage or rich text takes the full width. It takes an `Article` as data
  and fetches nothing. `zoom`, `showEmpty`, `formatDate` and `labels` are props.
- **Field kinds.** `text`, `richText`, `boolean`, `date`, `dateTime` and
  `link`. A field with no kind, or one this version doesn't know, is read for
  what its value holds — HTML, a lone URL, or text — so a field type nobody
  planned for still shows.
- **Rich text is sanitised** with DOMPurify (already a dependency): scripts,
  handlers, `javascript:` addresses, frames, style sheets and form controls are
  dropped, an inline `position` is removed, and links open in a new tab. Inline
  colour and alignment are kept. The sheet is white in both colour modes, as a
  PDF page is, because an author's colours assume a light page.
- **`articleFromSalesforce`.** Maps a Salesforce Knowledge response
  (`GET …/support/knowledgeArticles/{id}`) onto `Article`. Built from
  Salesforce's documented shape, not from a real org: the documentation doesn't
  list the field `type` values, so only `CHECKBOX` and date types are mapped by
  name and everything else is left to the preview to read.
- **Not handled here.** Images in Salesforce rich text need a Salesforce
  session; a backend has to fetch them and rewrite each `src`. File fields are
  dropped, since the API sends no value for them.
- **Sample file.** `public/docs/sample.article.json`, at
  `/docs/sample.article.json`, beside the sample PDF, Word file and deck.
- **Full chat app.** The first reference of the second canned answer is a
  knowledge article; its Original view fetches the sample file and draws it.
  The fetching lives in the recipe (`article-original.tsx`), as it would in an
  app.
- **Tests.** 35 unit tests (the sanitiser, the Salesforce mapping, the
  component) and 12 browser tests.

## 2026-10-07 — DocumentPreview draws PowerPoint decks; sample files by URL

- **`kind: 'pptx'`.** A deck is drawn as a column of slides, fitted to the
  panel's width and multiplied by `zoom`, with the same sheets and spacing as a
  PDF. Slides are HTML and SVG, so text stays selectable and sharp at any zoom.
  `onLoad` reports the slide count as `pageCount` and `onPageChange` the slide
  in view. `documentKindOf` reads `PPTX`, the MIME type and `.pptx`.
- **New dependency: `@aiden0z/pptx-renderer`** (Apache-2.0). Like the other two
  renderers it loads only when a deck is first opened. It brings ECharts with
  it for charts, so that chunk is the largest of the three.
- **Only slides near the view are mounted,** and a slide's shapes and pictures
  are parsed when it is first drawn. Zip limits are applied on open.
- **Not drawn.** Animations, transitions, speaker notes, and EMF pictures that
  carry only a PDF preview. Fonts the browser doesn't have fall back, so line
  breaks can differ from PowerPoint. Links on shapes and jumps between slides do nothing;
  links in text open in a new tab.
- **PDF layout is shared.** The page column — sizing, windowing, keeping the
  reader's place through a zoom or resize — moved out of the PDF renderer into
  `page-column.tsx`, and the deck renderer uses the same one. No change to how
  a PDF behaves.
- **Sample files.** `public/docs/sample.pdf`, `sample.docx` and `sample.pptx`
  are served at `/docs/sample.*` (Storybook `staticDirs`). Replace a file with
  a real one of the same name to preview it. New stories `Pptx`,
  `SamplePdfFile`, `SampleDocxFile`, `SamplePptxFile` and `MissingFile`.
- **Canned chat.** Reference 5 of the first canned answer is now the sample
  deck, so the full chat app shows all three formats. The PDF and Word
  references there had pointed at `/docs/…` files Storybook didn't serve; they
  load now.
- **Seen, not changed.** The reference panel's counter reads "Page 2 of 5" for
  a deck as well; it has no way yet to know the unit is a slide.
- **Tests.** Five browser tests for the deck, the sample URLs and a missing
  file, and unit tests for `documentKindOf`.

## 2026-10-05 — Consumer configuration and complete search focus outlines

- **FacetFilters controls.** Hosts can hide search, active chips, totals, row
  counts, reset/clear actions, bulk selection, unavailable-option controls,
  selection hints, and loading helpers. Zero-count row visibility is separate
  from toggle visibility; groups can override the panel defaults.
- **Configurable presentation and copy.** Density limits, chip budgets, lookup
  debounce, count/name formatters, and helper labels are optional props.
  Loading cost warnings now come from the host rather than a fixed byte estimate.
- **Focus.** Facet searches use inset outlines that stay visible in scrolling
  panels. SearchField marks its shell; TextInput offers an inset focus ring.
- **Other library surfaces.** Optional labels, calendar locales/formatters,
  panel/popover widths, Card keyboard movement, and controlled ThemeToggle
  state/storage make the existing defaults replaceable. Undefined optional
  overrides retain defaults.
- **FilterPanel preserves multiple choice.** Large multi-select option sets
  scroll instead of silently switching to a single-choice select.
- **Controlled facet cleanup.** Reset reaches query/custom callbacks, read-only
  chips have no inert remove buttons, and two mounted panels have unique IDs.
- **Documentation and coverage.** Docs/Configuration, MinimalControls and
  ConsumerConfigured stories, consumer behavior tests, and four light/dark
  focused-search snapshots document and verify the API.

## 2026-10-05 — FacetFilters at 3,000–10,000 values

- **Long lists are virtualized.** Above 40 rows a group mounts only its scroll
  window, in both list and lookup mode, using `@tanstack/react-virtual` (a new
  dependency). Holding 10,000 options in memory no longer means 10,000 rows in
  the page.
- **A fully loaded group stays a local list, whatever its size.** Cardinality
  no longer switches a group to lookup. Lookup is chosen with `mode: 'lookup'`
  or by passing paging metadata (`loaded`, `matchCount`, `hasMore`).
  `FACET_LOOKUP_THRESHOLD` is deprecated and kept for existing hosts.
- **Rows keep the host's order.** Selecting a value or refreshing counts no
  longer moves rows, so selected values do not jump to the top.
- **Active filters hold their height.** The chip region is a fixed, scrolling
  area. A group's summary expands to at most 20 chips and the whole region to
  100; these are display limits and never truncate the selection.
- **Bulk selection is capped in every group.** `selectAllCap` (500) now
  applies to local groups as well as remote ones. A larger search offers
  "Filter by this search instead" when the host supplies `onAddQuery`.
- **Keyboard.** A virtual list is one tab stop: arrows, Page Up/Down and
  Home/End move through every option, including rows not currently mounted.
- **New stories.** `Local3000`, `Local10000`, `Compact10000`,
  `ThousandSelected` and `SixAccounts`.
- **Tests and notes.** `facet-scale.e2e.ts` (eight browser tests, four
  screenshots), `useFacetRows.test.tsx`, and a README in the module folder
  describing the contract for hosts.

## 2026-10-05 — Chat recipes over a simulated network

- **New stories.** The chat recipes can now stream over the real WebSocket
  responder with no server behind it. `Chat/Recipes/Conversation` gains
  `Healthy server`, `Slow connection`, `Server unreachable`, `Retry succeeds`
  and `Connection drops`; the full chat app, the chat page in the shell and the
  widget on a host page gain two each. Every one has a `network` control.
- **Tool calls in a recipe.** On a healthy server, asking about the "market"
  runs three tool calls; "quote", "degraded" and "error" show a failed tool, an
  answer with reported problems, and a server that gives up. The canned
  responder never sent tool events, so recipes had not shown them before.
- **`createWsResponder(url, connect?)`.** The responder takes the function
  that opens its socket. It defaults to the browser's `WebSocket`; the stories
  pass a simulated server, and an app can pass its own to add auth.
- **Recipes take a responder.** `Chat`, the full app, and the widget's `init`
  accept `responder`; without one they stream the canned turns as before.
- **Tests.** 16 browser tests across the four recipes, and 11 unit tests for
  the WebSocket responder.
- **Seen, not changed.** When the server closes mid-answer without an error,
  the client ends the turn as though it were complete: the cut-off answer gets
  the usual actions and no Retry. And the "server not reachable" message tells
  the reader to run `npm run dev` in chat-ws-server, which is advice for this
  demo rather than for an app's users.

## 2026-10-05 — Unit tests with Vitest; browser tests renamed to `.e2e.ts`

- **Renamed.** The Playwright tests are now `<name>.e2e.ts` (were
  `<name>.spec.ts`), and their scripts are `npm run test:e2e`,
  `test:e2e:components`, `test:e2e:stories` and `test:e2e:ui`.
- **`npm test` now runs the unit tests.** Vitest in jsdom, with Testing
  Library. It picks up `src/**/*.test.{ts,tsx}` only, and Playwright picks up
  `*.e2e.ts` only, so neither runs the other's files.
- **First ten unit-test files, 177 tests.** Button, Switch, Tabs, Link and
  Pagination as components; `pageWindow`, the date field's `date-text`,
  `facetRules`, the diff viewer's `diff`, and the workflow `runReducer` as
  logic.
- **Fixed — DocumentPreview.** A PDF never left "Loading the original
  document": the viewer suspended to a boundary above the component, which
  threw the file away and started the load again, forever. It no longer
  suspends, so a PDF draws, and scrolling to a later page no longer blanks the
  document. The test that was marked `fixme` now runs, with two more beside it.
- **Fixed — FacetFilters.** A group's label was made singular by dropping one
  trailing "s", so "Categories" and "Status" came out as "categorie" and
  "statu". That showed in two places: the default "No …" row of a nullable
  group, and the note under a fully ticked group ("Items with no categorie stay
  excluded"). Both now read "category" and "status". A label the rules still
  get wrong takes `nullLabel`.

## 2026-10-05 — Tests for every component, and at least three stories each

- **Playwright tests.** Every component has a browser test beside it that
  drives its stories: 115 files, 518 tests. A whole-library test adds a render
  check for every story and fails if a component has fewer than three. (Since
  renamed; see the entry above for the file names and scripts.)
- **Stories.** 122 new stories across the 49 components that had one or two.
  Storybook goes from 456 stories to 578. No existing story changed.
- **Fixed — DateField.** With reduced motion on, opening the calendar a second
  time left focus on its button, where Escape is not handled, so the calendar
  could not be closed from the keyboard. The popover is now hidden with opacity
  rather than `visibility` until it is placed, so it can take focus at once.
- **Known, not fixed — DocumentPreview.** The PDF path never finishes loading
  in Storybook; its test is marked `fixme`. The Word path is fine. (Fixed in
  the entry above.)

## 2026-10-05 — Prepare the completed library for review

- Organized the generic public exports by tier and exposed the missing workflow
  canvas prop types, keeping recipe helpers outside the package entry points.
- Normalized cross-module workflow imports to module barrels while preserving
  the canvas kit's separation from the run engine.
- Updated workflow documentation to the package API, current paths, notification
  tokens, static recipe behavior, and tablet panels. Documented Card's muted
  default and explicit warning tone.
- Retired the completed migration handoff; maintained usage and validation live
  in the README, contracts, workflow docs, and release notes.

## 2026-10-04 — Apply the selected muted Card icon

- Card now uses the shared IconTile with a soft neutral background and muted
  glyph by default. Its 34px icon tile, spacing, and other styling are preserved.
- Added `Card.iconTone="warning"` for an explicit caution, using the existing gold
  foreground and tinted surface tokens. Warnings still need meaningful text.
- Added muted/warning IconTile stories and a warning Card story. The comparison
  now shows the applied treatment alongside its previous look and a plain option.

## 2026-10-04 — Retire the old catalog and add workflow fixtures

- Removed the legacy library packages, Storybook workspace, and duplicate app
  stories from `chat-interfaces`. Its catalog and tablet commands forward to this
  package; the demo and widget build using this sole library dependency.
- Added nine static incident-triage and employee-onboarding recipe states from the
  authored mock API scripts. Human approvals, declined branches, restart, and
  verification retry remain interactive; machine work completes immediately.
- Added `test:static-workflows` to verify both onboarding approval orders, decline
  handling, incident decisions, and resuming failed/retrying verification.
- Added a review-only Card icon comparison without changing the Card primitive.
- The local file dependency remains by the owner's choice; no changes were pushed.

## 2026-10-04 — Complete the reusable library migration

- Finished shared platform chrome, fixtures, state stories, and public exports.
- Added skeleton, empty state, icon tile, square avatars, status dot, orb,
  search field, segmented control, description list, stat tile, keyboard hint,
  stepper, page header, record list, side dialog, and slide-over modules.
- Added three platform recipes, the workflow canvas/panels/run engine and static
  review fixture, and controlled conversation/chat-menu/greeting components.
- Added full chat, embedded chat/workflow, widget, settings, loading, unavailable,
  and runs-list recipes. Stories use static responders without a server.
- The demo app now consumes this package locally. React runtime and React types
  are resolved consistently across the file-linked package.
- Intended visual changes: platform pill actions use Button/ButtonLink; Home's
  activity filter uses SegmentedControl; the chat account pop-up shares the
  platform account menu. The Card icon remains unchanged pending an owner choice.
- Uppercase labels that differ in size/weight, bespoke popover positioning in
  Tooltip/HoverCard/DatePopover, and differing Card/Modal icon tiles remain separate.
- Screenshot capture now isolates storage per story, avoiding cross-story state.

## Initial library move and earlier history

### Moved — everything

The library now lives in `ai-platform-lib`, a single package with one
Storybook. It was three packages (`@chat/tokens`, `@chat/ui`, `@chat/chat-ui`)
and a Storybook app inside `chat-interfaces`. Nothing was restyled in the move:
every story was screenshotted before and after and compared.

- **Layout.** `brand/` (was `packages/tokens`), `src/primitives/` and
  `src/components/` (were `packages/ui/src/core` and `.../components`, re-sorted
  by what each module is), `src/chat/` (was `packages/chat-ui`),
  `src/workflows/` and `src/recipes/` (were inside the demo app).
- **Sidebar.** Titles follow the folders: `Primitives/…`, `Components/…`,
  `Recipes/…`, `Chat/Components/…`, `Chat/Recipes/…`, `Workflows/Components/…`,
  `Workflows/Recipes/…`. The old `Primitives/Core`, `Primitives/Components`,
  `Data Table` and `Recipes/Chat` groups are gone.
- **Imports.** `ai-platform-lib` (generic), `ai-platform-lib/chat`,
  `ai-platform-lib/workflows`. Stylesheets: `styles.css`, `chat.css`,
  `workflows.css`, `widget.css`, `brand/tokens.css`.
- **DocumentPreview** and **MermaidBlock** are generic components now; neither
  imported anything from chat.
- **Navigation** is removed. The side menu and pinned pages replace it.

Entries below this one were written before the move and name the old paths.

### Changed — Alert · Added — Notice

- **Alert** (`packages/ui/src/core/alert`): redrawn as the combined A + B
  direction from the "Alert & Card" canvas — a quiet panel with the tone in a
  tile around the glyph, and the action as a button in the tone's own colour
  (Retry in red, Review in amber). New `secondaryAction` (a tone-coloured text
  link) and `layout="inline"` for one-line page banners. `bordered` is
  deprecated and no longer drawn. New stories: _Actions_, _InlineBanner_,
  _Retry_ (with a `play` test); _Bordered_ is gone.
- **Notice** (`packages/ui/src/core/notice`, new): the one-line tinted band for
  message flows — the chat especially. A glyph, one line of copy, an optional
  `label` tag that names the state in words, one inline `action`, dismissible.
  **InlineTip** now renders a Notice. Stories: _Primitives / Core / Notice_,
  including _InConversation_.

### Changed — Card

- **Card** (`packages/ui/src/core/card`): redrawn as the _Open_ direction from
  the "Alert & Card" design canvas — no rules between parts, a brand-coloured
  `eyebrow` above a 17px title, and spacing doing the separating. New props:
  `eyebrow`, `description`, `icon` (in a tinted tile), `headerAction`,
  `footer` (pinned to the bottom edge), `headingLevel`, and `href`, which makes
  the whole card one native link that lifts on hover. The actions disclosure
  now opens under its own button. Existing `title` / `actions` / `draggable`
  usage is unchanged. New stories: _Anatomy_, _AsLink_ (with a `play` test),
  _EmptyState_, _WithFooterActions_, _Grid_.

### Changed — Tabs

- **Tabs** (`packages/ui/src/core/tabs`): `line`, still the default, is
  redrawn — a rounded 3px brand bar grows from the centre under the selected
  tab, and its label steps up to extra-bold without shifting its neighbours.
  Vertical lists put the bar on the leading edge. New `segmented` variant: a
  tinted track with the selected tab raised, for switching views of one thing.
  `contained` still works as a deprecated alias of `segmented`. Triggers take
  `icon` and `count`. Stories: _WithIconsAndCounts_ (with a `play` test),
  _Segmented_, _Vertical_, _VerticalSegmented_.

### Changed — DateField

- **DateField** (`packages/ui/src/core/date-field`): typed or picked. The field
  shows "Sep 30, 2026", accepts `Sep 30, 2026`, `9/30/2026` and `2026-09-30`,
  and names an impossible day ("February has 28 days in 2027"). The calendar
  button or Alt+↓ opens the branded `DatePicker` in a popover that escapes
  clipping containers and stays inside open dialogs; the calendar is loaded on
  first open. `DateRangeField` picks both ends in one calendar, then Apply, and
  reads "Sep 6 – Sep 15, 2026 · 10 days". `presets` (`true` or your own list)
  swaps typing for quick picks and shows the matching pick as a chip — for
  narrow spaces like the FilterPanel rail, whose date fields now pass it
  through. On phones the picks wrap above the calendar.
- **DatePicker**: the range header reads "Aug 31, 2026 → Sep 29, 2026" instead
  of ISO.

### Fixed — Pagination

- **Pagination** (`packages/ui/src/core/pagination`): a narrow footer no longer
  strands "Next" on a line of its own. The controls (Previous, the numbered
  rail, Next) now wrap as one group, and the footer is its own size container:
  below 28rem the numbered rail steps aside, leaving the readout and
  Previous/Next. New story: _Data Table / Pagination / NarrowContainer_.

### Added — Accordion

- **Accordion** (`packages/ui/src/core/accordion`): stacked show/hide sections
  drawn as a _parting list_ — closed items form one joined list, each row
  showing its current value (`summary`); opening one lifts it out as a raised
  card and the list parts around it. `rail` adds the chat's reasoning rail (a
  node per row, a line down the open item). `step` / `status` number items as
  a wizard's steps, and with `rail` the markers become the rail's nodes.
  Single or multiple, controlled or uncontrolled, disabled per item or whole.
  Same compound shape as `Tabs`; triggers sit in headings; ↑ ↓ Home End move
  between them; closed panels are `inert`. Styled by `accordion.css`, imported
  from `ui.css`. Chosen from three branded directions on the "Accordion
  directions" design canvas. Stories: _Primitives / Core / Accordion_,
  including a full setup _Wizard_ built from the other primitives.
- **MailIcon** added to the icon set.

### Added — Navigation

- **Primitives / Components / Navigation**: pinned destination rail, contextual
  section links, and a searchable All apps dialog with pin controls. Routing and
  persistence belong to the host; native links preserve modified-click behavior.
  Colocated stories cover the quick menu, empty pins, other sections, unpinned
  routes, narrow layouts, search and pin interactions, and no search results.

### Added — Card and DatePicker

- **Card** (`packages/ui/src/core/card`): a branded content surface with an
  optional action disclosure and an opt-in drag handle. The parent owns
  position and order; `onMoveStart` / `onMoveEnd(cancelled)` bracket a pointer
  gesture so a sortable list can commit on drop and cancel on Escape. Stories:
  _Primitives / Core / Card_ — Playground, WithActions, Draggable,
  SortableColumn, SortableVariableHeight.
- **DatePicker** (`packages/ui/src/core/date-picker`): an inline calendar on
  `react-datepicker`, skinned entirely by `date-picker.css` (the vendor sheet
  is not imported). Single or range, `commitMode="immediate" | "apply"`, same
  `YYYY-MM-DD` contract as `DateField`. New dependency: `react-datepicker@^9.1.0`
  in `@chat/ui`. Stories: _Primitives / Core / DatePicker_.

Both ship `play` interaction tests, as Navigation does; they run whenever the
story renders.

### Added — Storybook (`apps/storybook`)

- **One Storybook for the whole repo.** `npm run storybook` from the root, or
  `npm run start` inside `apps/storybook`. Storybook 10.6 on the Vite builder,
  with `@storybook/addon-docs` and `@storybook/addon-a11y`.
- **Stories live beside their modules.** Each module folder is now
  `index.ts` · `types.ts` · `<name>.tsx` · `<name>.stories.tsx`, with an optional
  `<name>.css`, `README.md` and story-only `<name>.example.tsx`. See
  _Docs / Module anatomy_.
- **Theme toolbar.** Mode, palette (`chat-theme-*`), highlight
  (`chat-highlight-*`) and density (`UiSizeProvider`), applied to `<html>` so
  portalled cards and dialogs follow.
- **Lazy per story.** Each story file is its own chunk, and the preview imports
  deep paths rather than package barrels, so `beautiful-mermaid` and
  `@xyflow/react` load only for the stories that use them.
- **Props tables from `types.ts`.** `react-docgen-typescript` reads each
  module's contract, limited to the props a module declares itself.
- **Handbook pages:** Introduction, Module anatomy, Theming, Contracts, and
  these notes.

### Stories

- **Primitives / Core** (21): Alert, Avatar, Breadcrumbs, Button +
  AdaptiveButton, Card, Checkbox, ChoiceCard, CodeEditor, DateField +
  DateRangeField, DatePicker, DiffViewer, Field (form composition), Modal, Pill,
  RadioGroup, Select, Slider, Switch, Tabs, TextInput, Textarea.
- **Primitives / Components** (15): CopyButton, CountBadge, FacetFilters,
  FilterChip, HoverCard, IconButton, Icons (searchable gallery), InlineTip,
  Navigation, ResizableColumn, ResizeHandle, ScrollToBottomButton, Settings
  (FeatureToggles, PalettePicker, HighlightPicker), SideTabs, Tooltip.
- **Data Table**: DataTable (sorting, selection + bulk bar, expansion, row
  actions, loading, empty, narrow), Pagination, FilterPanel (every field type,
  pinned and floating), Omnibox, the Paging model (MDX contract + adapter
  explorer), and the full Tenants page recipe.
- **Recipes / Chat**: every `@chat/chat-ui` component in each state its
  `Message` can take — thinking, streaming, recovered, stopped, failed, scoped —
  plus a live **Conversation** on `useChat` + a canned responder, the
  **ChatWidget** rendered in-page, the **Widget on a host page** (shadow root),
  and the **Full chat app**.
- **Recipes / Workflows**: the review run on React Flow, its skeleton,
  and the top bar and run log in each phase.

### Added — fixtures

- `packages/ui/src/__fixtures__/` — `code.ts`, `tenants.ts`, `facets.ts`.
- `packages/chat-ui/src/__fixtures__/chat.ts` — sources, highlights, tool
  calls, traces, messages, personas, suggestions and canned turns.

### Changed

- `InlineTip`'s `icon` JSDoc wraps `<BulbIcon />` in backticks — autodocs
  renders JSDoc as Markdown, and the bare tag rendered as an unknown element.
- `packages/ui` and `packages/chat-ui` tsconfigs exclude `*.stories.tsx`, as
  does `apps/chat`'s app tsconfig; `apps/storybook` typechecks all stories, so
  `npm run typecheck` still covers them.

### Known gaps

- `EditorOptionsMenu` and `FindReplaceBar` (new in `core/`) have no stories of
  their own; they are exercised through CodeEditor and DiffViewer (⋯ menu,
  ⌘F / ⌘H).
- Stories are not yet run in CI. `play` functions run in the browser when a
  story renders; `@storybook/addon-vitest` would run every story and `play`
  function headlessly on each push.
- No deployment is configured. `npm run build-storybook` writes a static site
  to `apps/storybook/storybook-static`.

---

## Template for the next entry

```md
## YYYY-MM-DD — short title

### Added | Changed | Fixed | Removed

- **Module** (`path/to/module`): what changed, from a consumer's point of view.
  Link the story: _Primitives / Core / Button → Adaptive_.
```
