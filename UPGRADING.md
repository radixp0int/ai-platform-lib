# Upgrading a copy of the library

For a repository that forked `ai-platform-lib`, or copied components out of it,
at an earlier point. This page says **what you have to change** to take the
current code. What was added, and how it looks, is in the release notes
(`RELEASE_NOTES.md`; **Docs / Release notes** in Storybook).

The lists of removed exports and props were checked by comparing the public API
of the three entry points at every merge to `main`.

## Upgrade notes added 2026-12-16

Use the original change dates below if you copied individual components.
For a whole fork, also follow the version table below.

- **2026-12-16 · v1.22.0 · [PR #87](https://github.com/radixp0int/ai-platform-lib/pull/87).** Pass
  `onEditingQueued={chat.setEditingQueued}` to `Conversation` or
  `QueuedComposer`, or `onEditing={chat.setEditingQueued}` to `QueueDock`.
  Keep the existing edit callback to save the text. Without the new callback,
  the queue can still send the saved version while the editor is open.
  Compact menu tests should expect **Send now** first and **Edit** second.
- **2026-12-15 · v1.18.0 · [PR #79](https://github.com/radixp0int/ai-platform-lib/pull/79).** If your search results depend on the
  current query, capture it before closing the panel. The bar calls
  `onQueryChange('')` and then `onClose` before the selected item's handler.
- **2026-12-07 · included in v1.8.0 · [PR #58](https://github.com/radixp0int/ai-platform-lib/pull/58).** When a page uses both the
  top bar search and a grid, both can listen for `mod+k`. Give one a different
  shortcut, set `searchShortcut={false}` on the grid, or set `shortcut: null`
  in the bar's `search` object. A standalone `Omnibox` has no default shortcut.
- **2026-12-03 · included in v1.6.0 · [PR #52](https://github.com/radixp0int/ai-platform-lib/pull/52), [PR #53](https://github.com/radixp0int/ai-platform-lib/pull/53) and [PR #54](https://github.com/radixp0int/ai-platform-lib/pull/54).**
  Copy the typography definitions from both `brand/brand.css` and
  `brand/tokens.css` with the updated headings, alerts, notices and form
  controls. A custom theme needs the rem sizes and the Tailwind utilities
  that reference them. To expose `Heading` in a copied library, take
  `src/primitives/heading` and its export from `src/index.ts`. Check compact
  controls at the root font size your app uses.
- **2026-10-22 · [PR #3](https://github.com/radixp0int/ai-platform-lib/pull/3).** Alongside the `options` and `onChange` changes under
  **Before 22 Oct**, change a `Select` ref from `HTMLSelectElement` to
  `HTMLButtonElement`. Tests can open the combobox and choose an option by
  role. Supply `name` for form submission through the hidden input.

### When the tag and package version differ

- **v1.33.2** and **v1.33.1** (2026-12-21) report v1.33.0. Both change code:
  follow **v1.33.0 to v1.33.3**.
- **v1.27.1** (2026-12-18) reports v1.27.0. Follow the row for that package
  version, which covers it.
- **v1.22.1** (2026-12-16, [PR #88](https://github.com/radixp0int/ai-platform-lib/pull/88)) has the v1.22.0 package and **v1.18.2**
  (2026-12-15, [PR #81](https://github.com/radixp0int/ai-platform-lib/pull/81)) has the v1.18.0 package. Both updates only changed
  screenshots or their documentation. Follow the row for the package version.
- **v1.18.1** (2026-12-15, [PR #80](https://github.com/radixp0int/ai-platform-lib/pull/80)) also reports v1.18.0. Only a fork importing
  directly from `components/facet-filters/facetRules.ts` needs to check for
  `orderRows` or `filterRows`. Use the input rows directly for `orderRows`.
  If you called `filterRows`, keep selected rows and match the trimmed query
  case-insensitively against either the label or the value.
- **v1.3.1** (2026-12-02, [PR #45](https://github.com/radixp0int/ai-platform-lib/pull/45)) reports v1.3.0 but already includes the glass
  band. If you took that tag, start at **v1.4.0 to v1.5.0**. [PR #47](https://github.com/radixp0int/ai-platform-lib/pull/47) changed
  only version metadata and documentation.

## Find your starting point

Take the first row that is true of your copy.

| Your copy                          | Taken            | Do these sections                   |
| ---------------------------------- | ---------------- | ----------------------------------- |
| `Select` takes `<option>` children | before 22 Oct    | all of them, from **Before 22 Oct** |
| `SideMenu` takes `mode`            | before 23 Oct    | from **Before 23 Oct**              |
| `src/components/filter-bar` exists | before 14 Nov    | from **Before 27 Oct**              |
| `package.json` says `0.0.0`        | before v1.0.0    | from **14 to 29 Nov**               |
| `package.json` says `1.0.0`        | before v1.1.0    | from **v1.0.0 to v1.1.0**           |
| `package.json` says `1.1.0`        | before v1.2.0    | from **v1.1.0 to v1.2.0**           |
| `package.json` says `1.2.0`        | before v1.3.0    | from **v1.2.0 to v1.3.0**           |
| `package.json` says `1.3.0`        | before v1.4.0    | from **v1.3.0 to v1.4.0**           |
| `package.json` says `1.4.0`        | before v1.5.0    | from **v1.4.0 to v1.5.0**           |
| `package.json` says `1.5.0`        | before v1.5.1    | from **v1.5.0 to v1.5.1**           |
| `package.json` says `1.5.1`        | before v1.5.2    | from **v1.5.1 to v1.5.2**           |
| `package.json` says `1.5.2`        | before v1.6.0    | from **v1.5.2 to v1.6.0**           |
| `package.json` says `1.6.0`        | before v1.7.0    | from **v1.6.0 to v1.7.0**           |
| `package.json` says `1.7.0`        | before v1.8.0    | from **v1.7.0 to v1.8.0**           |
| `package.json` says `1.8.0`        | before v1.8.1    | from **v1.8.0 to v1.8.1**           |
| `package.json` says `1.8.1`        | before v1.9.0    | from **v1.8.1 to v1.9.0**           |
| `package.json` says `1.9.0`        | before v1.9.1    | from **v1.9.0 to v1.9.1**           |
| `package.json` says `1.9.1`        | before v1.9.2    | from **v1.9.1 to v1.9.2**           |
| `package.json` says `1.9.2`        | before v1.9.3    | from **v1.9.2 to v1.9.3**           |
| `package.json` says `1.9.3`        | before v1.9.4    | from **v1.9.3 to v1.9.4**           |
| `package.json` says `1.9.4`        | before v1.10.0   | from **v1.9.4 to v1.10.0**          |
| `package.json` says `1.10.0`       | before v1.10.1   | from **v1.10.0 to v1.10.1**         |
| `package.json` says `1.10.1`       | before v1.10.2   | from **v1.10.1 to v1.10.2**         |
| `package.json` says `1.10.2`       | before v1.10.3   | from **v1.10.2 to v1.10.3**         |
| `package.json` says `1.10.3`       | before v1.10.4   | from **v1.10.3 to v1.10.4**         |
| `package.json` says `1.10.4`       | before v1.11.0   | from **v1.10.4 to v1.11.0**         |
| `package.json` says `1.11.0`       | before v1.12.0   | from **v1.11.0 to v1.12.0**         |
| `package.json` says `1.12.0`       | before v1.13.0   | from **v1.12.0 to v1.13.0**         |
| `package.json` says `1.13.0`       | before v1.13.1   | from **v1.13.0 to v1.13.1**         |
| `package.json` says `1.13.1`       | before v1.14.0   | from **v1.13.1 to v1.14.0**         |
| `package.json` says `1.14.0`       | before v1.15.0   | from **v1.14.0 to v1.15.0**         |
| `package.json` says `1.15.0`       | before v1.16.0   | from **v1.15.0 to v1.16.0**         |
| `package.json` says `1.16.0`       | before v1.17.0   | from **v1.16.0 to v1.17.0**         |
| `package.json` says `1.17.0`       | before v1.18.0   | from **v1.17.0 to v1.18.0**         |
| `package.json` says `1.18.0`       | before v1.19.0   | from **v1.18.0 to v1.19.0**         |
| `package.json` says `1.19.0`       | before v1.20.0   | from **v1.19.0 to v1.20.0**         |
| `package.json` says `1.20.0`       | before v1.20.1   | from **v1.20.0 to v1.20.1**         |
| `package.json` says `1.20.1`       | before v1.21.0   | from **v1.20.1 to v1.21.0**         |
| `package.json` says `1.21.0`       | before v1.22.0   | from **v1.21.0 to v1.22.0**         |
| `package.json` says `1.22.0`       | before v1.22.2   | from **v1.22.0 to v1.22.2**         |
| `package.json` says `1.22.2`       | before v1.23.0   | from **v1.22.2 to v1.23.0**         |
| `package.json` says `1.23.x`       | before v1.24.0   | from **v1.23.x to v1.24.0**         |
| `package.json` says `1.24.0`       | before v1.24.1   | from **v1.24.0 to v1.24.1**         |
| `package.json` says `1.24.1`       | before v1.24.2   | from **v1.24.1 to v1.24.2**         |
| `package.json` says `1.24.2`       | before v1.24.3   | from **v1.24.2 to v1.24.3**         |
| `package.json` says `1.24.3`       | before v1.25.0   | from **v1.24.3 to v1.25.0**         |
| `package.json` says `1.25.0`       | before v1.26.0   | from **v1.25.0 to v1.26.0**         |
| `package.json` says `1.26.0`       | before v1.26.1   | from **v1.26.0 to v1.26.1**         |
| `package.json` says `1.26.1`       | before v1.29.0   | from **v1.26.1 to v1.29.0**         |
| `package.json` says `1.27.0`       | before v1.29.0   | from **v1.26.1 to v1.29.0**         |
| `package.json` says `1.28.0`       | before v1.29.0   | from **v1.26.1 to v1.29.0**         |
| `package.json` says `1.29.0`       | before v1.30.0   | from **v1.29.0 to v1.30.0**         |
| `package.json` says `1.30.0`       | before v1.31.0   | from **v1.30.0 to v1.31.0**         |
| `package.json` says `1.31.0`       | before v1.32.0   | from **v1.31.0 to v1.32.0**         |
| `package.json` says `1.32.0`       | before v1.32.1   | from **v1.32.0 to v1.32.1**         |
| `package.json` says `1.32.1`       | before v1.33.0   | from **v1.32.1 to v1.33.0**         |
| `package.json` says `1.33.0`       | before v1.33.3   | from **v1.33.0 to v1.33.3**         |
| `package.json` says `1.33.3`       | before v1.33.4   | from **v1.33.3 to v1.33.4**         |
| `package.json` says `1.33.4`       | before v1.33.5   | from **v1.33.4 to v1.33.5**         |
| `package.json` says `1.33.5`       | before v1.34.0   | from **v1.33.5 to v1.34.0**         |
| `package.json` says `1.34.0`       | before v1.34.1   | from **v1.34.0 to v1.34.1**         |
| `package.json` says `1.34.1`       | before v1.35.0   | from **v1.34.1 to v1.35.0**         |
| `package.json` says `1.35.0`       | before v1.35.1   | from **v1.35.0 to v1.35.1**         |
| `package.json` says `1.35.1`       | before v1.36.0   | from **v1.35.1 to v1.36.0**         |
| `package.json` says `1.36.0`       | before v1.37.0   | from **v1.36.0 to v1.37.0**         |
| `package.json` says `1.37.0`       | before v1.38.0   | from **v1.37.0 to v1.38.0**         |
| `package.json` says `1.38.0`       | before v1.39.0   | from **v1.38.0 to v1.39.0**         |
| `package.json` says `1.39.0`       | before v1.40.0   | from **v1.39.0 to v1.40.0**         |
| `package.json` says `1.40.0`       | before v1.41.0   | from **v1.40.0 to v1.41.0**         |
| `package.json` says `1.41.0`       | before v1.42.0   | from **v1.41.0 to v1.42.0**         |
| `package.json` says `1.42.0`       | v1.42.0 or later | **Since v1.42.0**                   |

Dates are 2026. Work through the sections in order; each assumes the ones above
it are done.

## How to bring code over

Add the library as a remote, so you can read exactly what changed.

```sh
git remote add library https://github.com/radixp0int/ai-platform-lib.git
git fetch library --tags
```

- **A fork:** merge or rebase onto `library/main`, then fix what the sections
  below list. `npm run typecheck` finds almost all of it.
- **Copied folders:** copy a component's whole folder again, with the folders it
  builds on (the table in `README.md`, "The recipes' pieces", lists them for
  the larger pieces). To see what changed in one since you took it:

  ```sh
  git diff v1.0.0 library/main -- src/chat/components/composer
  ```

  If you edited your copy, apply that diff by hand. Use the commit you copied
  from in place of `v1.0.0` if yours is older.

- **Styles:** if you keep your own copy of `brand/`, `src/styles.css`,
  `src/chat/chat.css` or `src/workflows/workflows.css`, take the new versions
  with the components. See the tokens under **14 to 29 Nov**.

The three entry points and stylesheet paths remain unchanged. Install the
updated dependencies after merging; the notification stack uses Sonner.

## Before 22 Oct

- **`Select`** is the library's own listbox, not a native `<select>`.
  - Pass `options` (`{ value, label, disabled?, group?, textValue? }`) in place
    of `<option>` children. `options` is required; use `group` where you used
    `<optgroup>`.
  - `onChange` receives the chosen **value**, not a change event.
  - Native `<select>` attributes are gone. Check any you passed against
    `src/primitives/select/types.ts`.
- **`RunGraph`** has two new required fields: `io` (each step's inputs and
  outputs, by step id) and `inputs` (the values the run started with). If you
  build a `RunGraph` yourself, add `io: {}` and `inputs: {}` at least.

## Before 23 Oct

The side menu became a rail of apps beside a panel.

- **`SideMenu`:** `rail` is required. `mode`, `openIds`, `onOpenIdsChange` and
  the `SideMenuMode` type are gone. `sections` and `activeId` are unchanged.
- **`ChatMenu`:** `embedded` is gone. To put the chat list in a panel of your
  own, use `ChatMenuBody`.
- **`RunSidebar`:** `appName` is gone.
- Copied on 22 Oct only: `MenuBadge`, `RunOutline` and `RunOutlineRail` no
  longer exist. Use `SideMenu` and `RunSidebar`.

## Before 27 Oct

- **`BreadcrumbLink`** is a `Link`: `href` is required, and a client-side router
  hears the click through `NavigateProvider`.
- The `BreadcrumbTrail` component is gone (it could only be imported by path).
  Use `<Breadcrumbs items={…} />`, with `aria-label` in place of `label`.
- A step without an `href` is plain text; only the last step is marked current.

## 14 to 29 Nov

Required changes:

- **`FilterBar` is replaced by `DataGrid`** (14 Nov). `FilterBar`,
  `FilterBarProps`, `FilterBarLabels`, `FilterStyle` and `filterStyle` are
  gone. Put the old `FilterBar` props on `DataGrid`, rename `label` to
  `searchLabel`, `showHeader` to `showSearch` and `title` to `panelTitle`, drop
  `filterStyle`, and move your `DataTable` props onto the same element. Import
  `FilterTerm` and `FilterTermField` from `components/data-grid`.
- **Whole label sets only:** `DataTableLabels` gained `selectedOf`,
  `selectedOne`, `errorTitle`, `retry`, `rowAction` and `moreActions`
  (`DataGridLabels` the last two). The `labels` prop takes a part of the set, so
  you only need these if your code builds all of it.
- **Tokens**, if you keep your own `brand/`: `--color-rail-accent`,
  `--color-quote-tint`, `--color-on-brand-attention` and, from 21 Oct,
  `--animate-orb-talk`, with the variables behind them in `brand/brand.css`.

Behaviour to check:

- Below 1200px the side menu's panel slides over the page, and starts shut.
- `PalettePicker`, `HighlightPicker` and `FeatureToggles` were redrawn.
- The old recipe stories were replaced by one recipe per screen under
  `src/recipes/`. Recipes were never exported. The sample data changed to vendor
  and supplier examples, so story ids and sample ids changed: this matters if
  your tests use the fixtures. The scripts `test:tablet-workflow` and
  `test:static-workflows` are gone.
- v1.0.0 (29 Nov) made the recipes' smaller pieces into exported components,
  such as `LineChart`, `ConversationPanel`, `ThreadHeader` and `RunBand`.

## v1.0.0 to v1.1.0

### Required changes

Old names that had been marked deprecated are removed. v1.1.0 is numbered as a
minor release, so check this table before taking it.

| If you have                           | Change it to                                                       |
| ------------------------------------- | ------------------------------------------------------------------ |
| `<CodeEditor lineNumbers={false}>`    | `options={{ lineNumbers: 'off' }}`                                 |
| `<CodeEditor statusBar={false}>`      | `options={{ statusBar: false }}`                                   |
| `<TabsList variant="contained">`      | `variant="segmented"`                                              |
| `<Alert bordered>`                    | delete `bordered`; it drew nothing                                 |
| an import of `FACET_LOOKUP_THRESHOLD` | delete it; for remote search give the facet group `mode: 'lookup'` |

`lineNumbers={true}` and `statusBar={true}` were the defaults: delete them.

### Behaviour to check

- **`ChatMessage`** with `showActions={false}` still shows the time of a message
  that has a `trace`. To hide it, delete `trace` from the message.
- **`Conversation`:** an empty chat opens at its top, where it used to scroll to
  the bottom. `useStickToBottom` and `useFollowedThread` take `follow: false`.
- **Icons:** every New chat control draws the pen, `ComposeIcon`, including
  `ChatMenu` and the widget's header. The composer's attach button is a
  paperclip.
- **`SideTabRail`:** its edge runs the rail's full height.

### Folders to copy again

Under `src/`:

| Area       | Folders                                                                                                                                                                   |
| ---------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chat       | `chat/components/` `asked-over`, `chat-menu`, `chat-message`, `chat-widget`, `composer`, `conversation`, `queued-composer`, `resume-list`; `chat/engine`; `chat/index.ts` |
| New        | `chat/components/source-picker`                                                                                                                                           |
| Components | `components/` `code-editor`, `facet-filters`, `page-header`, `side-menu`, `side-tabs`                                                                                     |
| Primitives | `primitives/` `alert`, `icons`, `tabs`                                                                                                                                    |
| Hooks      | `hooks/useStickToBottom.ts`                                                                                                                                               |

`chat/engine` goes with `source-picker`, `asked-over`, `conversation` and
`chat-message`: they share its `ScopeUnit` type.

### Worth taking

All optional, and nothing breaks without them.

- `SourcePicker`: choose what a question reads, from the composer.
- `tools` on `Composer` and `QueuedComposer`, and `composerTools` on
  `Conversation`, for controls of your own.
- `placement="middle"` on `PageBand`, for a page that starts on one box.
- `fit` on `ResumeList`: only the rows that fit whole.
- `InSideMenu`'s `action` can be a list of buttons, and
  `useSideMenuHeadingShown` says whether they are on screen.

## v1.1.0 to v1.2.0

### Behaviour to check

- **`ColumnChart`** is a `group` named by its `label`, no longer an `img`,
  because the plot takes focus and the arrow keys. A test that finds it with
  `getByRole('img', { name })` has to ask for `group`.

Taking the new `series` prop needs nothing else: the colours are the ones you
pass.

## v1.2.0 to v1.3.0

Nothing to change. `RunDock`, `ListIcon` and the new props on `RunTopBar` and
`StepInspector` are additions, and a `RunBand` view’s `label` is now a
`ReactNode`, which still takes a string.

## v1.3.0 to v1.4.0

### Behaviour to check

- **`PageBand` is glass by default.** It draws a gradient and a layer of dots
  where it drew a flat `brand-900` (`panel-solid` in dark). Pass
  `glass={false}` for the flat band. The `header` is now `relative isolate`, and
  has an extra child first, a `span` with `aria-hidden`, which a test that
  counts the band’s children will notice.
- **A `primary` `Button` and `ButtonLink` draw an extra first child** in light
  mode, the dots (`aria-hidden`, hidden in dark), and are `relative isolate`
  with a gradient fill. `buttonClass({ variant: 'primary' })` adds `relative`
  and `isolate`, unless the class you pass places it (`absolute`, `fixed`,
  `sticky`). A test that finds a button by its text is not affected.
- **The Composer’s send buttons** (Send, Add to the queue, Queue and the send
  menu’s button) are `group relative`, with the same gradient and dots. Stop is
  as it was.
- **`TopBar`** has a one pixel white line under it in both modes. The dark-only
  `border-line` is gone.

Taking all of it needs `primitives/glass-dots`, `hooks/useGlassLight` and
`hooks/glassLight`, and `export * from './primitives/glass-dots'` and
`export * from './hooks/useGlassLight'` in your barrel.

## v1.4.0 to v1.5.0

No exports or props were removed. Existing component calls keep working.

### Upgrade checklist

1. **A fork:** fetch the release and merge it: `git fetch library --tags`, then
   `git merge v1.5.0`. **An app pinned to a Git tag:** change its library
   reference from `v1.4.0` to `v1.5.0`, reinstall dependencies and commit the
   app's updated lockfile. **Copied components:** copy the folders listed below
   together with their imports; the top-bar features live in the recipes rather
   than the package's public exports.
2. In this library's checkout, run `npm ci`, `npm run typecheck` and
   `npm run test:coverage`. To preview the changes, run `npm run storybook` and
   open **Recipes / Overview** or **Recipes / App shell**.
3. In your app, check search navigation, notification destinations, switching
   between two favorites, tenant switching and the workflow retry view. Hosts
   that supply `onNavigate` should prevent the link's default browser navigation
   before handing the destination to their router.

### What to copy or enable

- **`Omnibox`:** `autoFocus` focuses a newly opened search, and
  `menuPlacement="inline"` keeps suggestions inside a host popover's scrollable
  panel. The default overlay spans the search field's full width.
- **`TenantSwitcher`:** `compactOnMobile` keeps the initials as its trigger on
  narrow screens. It is opt-in.
- **`TopBar`:** `onNavigate` lets the host handle its home link, overriding a
  surrounding `NavigateProvider`.
- **Recipes:** copy `recipes/app-shell` and `recipes/overview` with their
  dependencies to take the search, notifications, tenant favorites and updated
  overview sections. These remain demo compositions; queued evaluations do not
  execute a model or fabricate scores. Workflow drafts use session storage and
  favorites use local storage, scoped by tenant.
- **Workflow headers:** `RunBand`, `RunTopBar` in band mode and the workflow
  loading view use the shared glass gradient and dots.
- **Development:** run `npm ci` to take jsdom 31.0.1 from the updated lockfile.

## v1.5.0 to v1.5.1

No exports or props were removed. To upgrade a fork, fetch the tags and merge
`v1.5.1`; for an app pinned to a Git tag, update the reference and lockfile.
For copied components, take `brand/brand.css`, `primitives/glass-dots` and
`components/page-header` together with the updated Overview or workflow bands
if you use those recipes.

- `PageBand` now defaults to `glass="waves"`. Set `glass="corner"` to retain
  the previous corner pulse, or `glass={false}` for a flat band. Waves use a
  canvas and respect reduced-motion settings.
- Override `--glass-band-lift-light` (default `18%`) and
  `--glass-band-lift-dark` (default `4%`) after the brand stylesheet to adjust
  the gradient. It starts at the top bar colour in both modes.
- The Overview tab reads “Flows” but remains named “Workflows” for assistive
  technology, and its route and value do not change.
- Run `npm ci`, `npm run typecheck` and `npm run test:coverage`, then check the
  band in your palettes and in reduced-motion mode.

## v1.5.1 to v1.5.2

No application changes are needed. The default Vitest timeout is now 30 seconds
for slower CI runners; individual tests can still specify their own timeout.

## v1.5.2 to v1.6.0

Run `npm install` after merging to install Sonner. Copy `src/styles.css` and
the toast folder when bringing the component into a copied library. Mount one
`Toaster` inside the app's theme and use the exported `toast` for stacked and
promise-based notifications; set `density="compact"` where needed. The
old `Toast`, `ToastProps`, and `useToast` exports have been removed. Replace
`<Toast>{message}</Toast>` and `useToast().show(message)` with one mounted
`<Toaster />` and `toast(message)`. Set `duration` on `Toaster` or individual
calls, and pass an `action` to `toast` for Undo. Use `position="bottom-center"`
for the old bottom placement; Sonner positions it relative to the viewport,
not a containing panel. For a one-at-a-time message that replaces the previous
one, pass the same `id` to each `toast` call.

## v1.6.0 to v1.7.0

`DataTable` and `DataGrid` no longer replace the rows with skeleton rows when
`loading` is true and there are rows to show. They keep the rows and run two
orange lines, one under the header and one under the last row. Skeleton rows are
now only for a load with no rows: pass `rows={[]}` while the first page loads. A
host that passed `loading` together with the previous page's rows, and wants
skeletons there, passes `rows={[]}` too. A host that already passed no rows
while it loaded changes nothing.

A loading table is also `aria-busy`, and while it refreshes it holds two extra
`aria-hidden` rows (the lines), one at the end of `thead` and one at the end of
`tbody`. Tests that find rows by role are unaffected; a test that counts `tr`
elements during a refresh sees two more.

Copy the new tokens with the components. In `brand/brand.css`, add
`--loading-line` and `--loading-line-hi` next to `--pill-orange-line`, once in
the light block and once in the dark one. In `brand/tokens.css`, add
`--color-loading-line` and `--color-loading-line-hi` to the colours, and
`--animate-comet` with its `comet` keyframes beside `--animate-shimmer`. A fork
with its own brand files adds the same two colours and the animation there. The
component is `src/components/data-table/states/states.tsx` and
`data-table.tsx`; `DataGrid` needs no change of its own.

## v1.7.0 to v1.8.0

No export or prop was removed or renamed. These change what existing code does:

- **Chart sizes.** `ColumnChart` and `LineChart` given no height now draw
  shorter when they are narrower than 24rem, or inside
  `UiSizeProvider value="compact"` (the chat widget): 128px and 140px instead of
  160 and 180. Pass `height` to keep a size.
- **Chart labels.** `ColumnChart` and `LineChart` measure their labels and leave
  some out when they would run together, keeping the last; before, seven or
  fewer were all written. A test that reads every label of a narrow chart may
  see fewer. `LineChart`'s labels are now placed under their points rather than
  spread with `justify-between`.
- **Empty charts.** With nothing to draw, `ColumnChart`, `LineChart`,
  `BarList` and `SplitBar` show an empty state (`empty`, default "No data to
  show") instead of an empty plot. `LineChart`'s is a `group` named by `label`,
  not an `img`. A `SplitBar` whose parts are all zero is an empty dashed track.
- **Touch.** A chart's tooltip opened by a tap stays when the finger lifts, until
  a tap outside the chart.
- **Grey for the rest.** `BarList` and `SplitBar` draw their rest in
  `bg-series-other` instead of `bg-line`.
- **Search shortcut.** `DataGrid`'s badge says Ctrl+K off a Mac and is
  `aria-hidden`; the shortcut is announced by the field's `aria-keyshortcuts`.
  `Omnibox`'s `shortcut="k"` behaves as before.
- **`MermaidBlock`** is drawn in `SourceFigure`; its own `frame` folder is gone.
  A copy of `mermaid-block` takes `src/components/source-figure` with it.

Copy the new tokens with the charts. In `brand/brand.css`, add `--series-1` to
`--series-10`, `--series-other`, `--chart-surface` and `--code-block-solid`,
once in the light block and once in the dark one; in `brand/tokens.css`, add
`--color-series-1` to `--color-series-10`, `--color-series-other` and
`--color-chart-surface`. The charts share `src/components/chart-kit`,
`src/hooks/useChartTooltip.ts` and `src/lib/numbers.ts`; copy those with any
of them.

## v1.8.0 to v1.8.1

No export or prop was removed or renamed. One thing changes what existing code
does:

- **Popover focus.** `Popover` now moves focus into its panel when it opens: to
  a child marked `autoFocus`, else the first control, else the panel itself. It
  used to leave focus on the anchor. Tab past the last control closes the panel
  and carries on to whatever follows the anchor, Shift+Tab from the first
  control closes it and stops on the anchor, and a panel that closes while it
  holds focus gives it back to the anchor. Every component that opens a
  `Popover` behaves this way: `TenantSwitcher`, `AccountMenu`, `PinnedPages`,
  `RangePicker`, `SourcePicker`, the `DataGrid` export menu and the `DataTable`
  row menu. A test that opens one and then expects focus to still be on its
  button, or presses Tab to reach the next control on the page, now finds focus
  inside the panel.

A copy of any of those takes `src/primitives/popover` with it.

## v1.8.1 to v1.9.0

No export or prop was removed or renamed. Two things change what existing code
does:

- **A line while a reply waits.** From a turn's start until its first reasoning,
  tool or text arrives, `ChatMessage` (and so `Conversation` and the chat widget)
  shows "Working on it…" under the orb, after 200 ms, then "Still working on
  it…" at 5 s and "This is taking longer than usual…" at 10 s. It is a
  `<p role="status">`, and it is gone once anything arrives. Pass
  `pendingLabel={null}` to show nothing, or your own words. If you render
  `ChatMessage` yourself for a reply that has not started, pass `awaiting` (left
  out, the line shows while the message's `thinkingActive` is true). A test that
  sends a message and asserts the reply is empty, or counts `role="status"`
  regions, now finds the line.
- **Placeholder with no suggestions.** `Conversation`'s opening composer is given
  its typing suggestion only when `suggestions` has one to type, and that
  suggestion takes the placeholder's place. With none, the box now shows its
  placeholder ("Ask anything…", or `composerLabels.placeholder`); it used to be
  blank.

Everything else is new and off, or unchanged, until you use it. The label above
the sources (`sourcesLabel`, `SourceStrip`'s `label`) shows only when you pass
one, and the strip's markup is as it was without it; the wording props,
`messageLabels`, `toolLabels`, `traceLabels`, `thinkingLabels`, `composerLabels`
and `suggestionsLabels`, keep the English they had.

A copy of `chat-message` takes `src/chat/components/pending-line` with it. To use
the label, take `src/chat/components/source-strip` and `DocumentIcon` from
`src/primitives/icons/icons.tsx`; a copy of `suggestions` also takes its new
`labels.ts`.

## v1.9.0 to v1.9.1

No export or prop was removed or renamed. One thing changes what existing code
does:

- **`RecentChatsPanel` with no chats.** It used to draw nothing; it now draws
  "No recent chats yet." in small grey text. Pass `emptyLabel=""` to keep it
  blank, or your own words. A test that renders the panel with `chats={[]}` and
  expects an empty element now finds the line.

Everything else is new and off until you use it. A list that grows takes
`paging` (`RecentChatsPanel`) or `recentPaging` (`ChatMenu`, `ChatMenuBody`);
left out, the chat menu's Recent still stops at six chats. `Conversation` shows
placeholders only for `loading`, and `QueuedComposer` is disabled only for
`disabled`.

A copy of `recent-chats-panel` or `chat-menu` takes `src/components/load-more`
with it (`ListPaging` is new in its `types.ts`, and `useInfinitePages` returns
`paging`). A copy of `conversation` takes its new `conversation-skeleton.tsx`,
and one of `queued-composer` takes the `disabled` prop on both files.

## v1.9.1 to v1.9.2

No export or prop was removed or renamed. One thing changes what existing code
does:

- **Chart text follows the root font size.** The charts' small text was a fixed
  11px; it is now `text-label` (0.6875rem), which is 11px at a 16px root and
  scales with the root like the rest of the type scale. A host whose root font
  size is not 16px sees chart labels change with it. In the Insights recipe the
  "Last six runs" labels went from 10.5px to 11px. A test that expects the
  `text-[11px]` class on a chart key now finds `text-label`.

A copy of `chart-kit`, `column-chart`, `line-chart`, `scatter-chart`, `heatmap`
or `pie-chart` needs the `text-label` utility. `brand/tokens.css` has had it
since v1.7.0; a copy older than that takes `--text-label` from it and
`--font-label` from `brand/brand.css`, or its chart text falls back to the size
around it.

## v1.9.2 to v1.9.3

No export or prop was removed or renamed. Four things change what existing code
does or what it has to type:

- **Chart blocks have a download button.** `ChartBlock` shows a "Download chart
  as PNG" button beside Copy on every drawn chart, so a chart in an answer has
  one more button in its header. Leave it out with `download={false}` on
  `ChartBlock`, or `chart={{ download: false }}` on `Conversation` or
  `ChatMessage`. A test that lists the buttons in a chart block's header, or
  counts them, finds one more.
- **A column's hover target is the drawn column.** `data-column` moved from the
  full-height slot to an element as tall as the column (never under 24px, and as
  tall as the line's point when a line is over it), and the tooltip is now a
  child of that element. A test that hovers `[data-column]` works as before; one
  that measures its height, or expects the tooltip next to the slot, does not.
- **A little more room around chart titles.** The scatter's y title is 8px
  above its top tick label (was 0), its x title 12px from the tick labels (was
  8), and a chart block's title 16px above its chart (was 12). A screenshot
  test of a scatter plot or a chart block is a few pixels different.
- **Two label types gained keys.** `SourceFigureLabels` and `ChartBlockLabels`
  have `download`, `downloaded` and `downloadFailed`. A `labels` prop takes a
  partial object, so passing one is unaffected; a host that builds a whole
  `SourceFigureLabels` or `ChartBlockLabels` object, typed as the full type,
  must add the three.

A copy of `chart-block` or `source-figure` takes the new `download*` props with
`primitives/download-button` and the three files it draws with, `src/lib/elementToPng.ts`,
`src/lib/embedFonts.ts` and `src/lib/saveBlob.ts`. A copy of `card` takes the
same, and the `data-export-skip` marks on its header tools and drag handle. A
copy of `markdown`, `chat-message` or `conversation` takes the `chart` prop
(`MarkdownChartOptions`, in `markdown/types.ts`) and passes it down to
`ChartBlock`. A copy of `column-chart` or `scatter-chart` takes the whole file,
since the hover target changed the markup. A browser test of the download takes
`tests/png.ts`.

## v1.9.3 to v1.9.4

No export or prop was removed or renamed. Three things change what existing code does:

- **A chart block's title is centred.** It was at the start. Set `titleAlign="start"` on
  `ChartBlock` (or `chart={{ titleAlign: 'start' }}` on `Conversation`, `ChatMessage` or
  `Markdown`) to keep it there. A screenshot test of a chart block differs.
- **The scatter plot's y title is up the side.** It was a line above the plot (with an 8px
  gap under it) and is now a vertical title left of the y labels, reading bottom to top, with
  the plot inset 20px for it. A test that looks for the title above the plot, or measures the
  plot's left edge, finds it moved. A plot with no y title is not inset.
- **The plot's left edge follows its labels.** In `ColumnChart`, `LineChart` and `ScatterChart`
  the plot sits right of the widest y label: 30px (40px for a line and a scatter plot) when the
  labels are short, as before, and further right when one is wider, so a test that sets wide
  y labels and expects the old `30px`/`40px` finds more. The y labels are `whitespace-nowrap` and
  sized by their own measure in place of `w-6` / `w-[34px]`. A chart with no key over it gains
  8px at its top (`pt-2`).

A copy of `chart-block` takes `spec.ts`, `types.ts` and `chart-block.tsx` for the `x` and `y`
titles of a fence and `titleAlign`; a copy of `markdown` takes `types.ts`, which adds
`titleAlign` to `MarkdownChartOptions`. A copy of `column-chart`, `line-chart`, `scatter-chart`
or `heatmap` takes the whole file, since the markup changed, and with it `chart-kit`'s
`axis-title.tsx`, `use-gutter.ts`, `label-probe.tsx`, `label-step.ts` and `index.ts` (all of
`chart-kit` is simplest). A browser test of the axes takes `chart-kit.e2e.ts` and its
**Wide axis labels** story.

## v1.9.4 to v1.10.0

No export or prop was removed or renamed. Content width is new and starts at Standard, which
looks as before. Three things to know:

- **Columns answer to the content width.** `PageBand`, `PageSection`, `pageColumn` and the
  chat's thread lose their cap under `data-content-width="wide"` on `<html>`. Nothing changes
  until something sets it.
- **A chat answer's width cap** is on the same element as before and reads the same in
  Standard. Under Wide the answer takes the column and only its paragraphs, lists, quotes and
  headings stop at 880px.
- **`PalettePicker`'s cards** are drawn by a shared tile group. Each is still a `radio` named
  by its label, now through `aria-labelledby`.

A copy takes `brand/tokens.css` (the `wide` variant), `brand/head.html`, `lib/columns.ts`,
`lib/settings` and `components/settings`, with `WidenIcon` and `NarrowIcon` from
`primitives/icons`. For its pages to widen it also takes `components/page-header`,
`components/page-section`, and `conversation` and `chat-message` from `chat/components`. Add
`export * from './lib/columns'` to your barrel.

## v1.10.0 to v1.10.1

No export or prop was removed or renamed. Under Wide, pages keep 16px at their sides (it was
12px) and the chat's column 24px (20px); Standard looks as before. A test that measures a Wide
column against the window finds it 8px narrower. A copy takes `lib/columns.ts`. It has three new
exports, `centredColumn`, `wideAnswer` and `wideBubble`, which `page-header`, `chat-message` and
the Overview recipe now import, so take it whenever you take one of those.

## v1.10.1 to v1.10.2

Nothing to change. Only the accordion's browser test differs.

## v1.10.2 to v1.10.3

No export or prop was removed or renamed. `--ink-soft-light` is darker in the Navy, Classic and
Graphite palettes. A copy takes `brand/brand.css`. A brand that sets its own `--ink-soft-light`
keeps it, so check that value against your tinted panels. A screenshot comparison, or a test that
expects the old grey, will differ.

## v1.10.3 to v1.10.4

Nothing to change in code that uses the library. A copy that wants the accessibility report takes
`playwright.a11y.config.ts`, `tests/a11y.scan.ts`, `tests/a11y-reporter.ts`,
`tests/built-storybook.ts`, the `test:a11y` script and the `accessibility` job in `ci.yml`. A copy
that takes the paged chat stories also takes `src/chat/fixtures/waitForFirstChats.ts`.

## v1.10.4 to v1.11.0

The palettes are now `navy`, `deep`, `graphite` and `indigo`.

- **`default` is renamed `navy`.** Change `chat-theme-default` to `chat-theme-navy`,
  `data-chat-theme="default"` to `"navy"`, and a palette id of `'default'` to `'navy'`. A palette a
  viewer had stored as `default` falls back to Navy by itself.
- **`classic` is removed.** Choose `navy`, which has the same blue. A copy that needs Classic keeps
  its block from the old `brand.css` in its own stylesheet. Either old class still draws Navy,
  because Navy is also what `:root` holds.
- **`indigo` is new.** A copy takes `brand/brand.css`, `brand/head.html`,
  `lib/settings/appearance.ts` and `components/settings/palette-picker/`. An app that keeps its own
  list of allowed palette ids adds it, to offer it.
- **The palette picker is titled "Palette"** (it was "Dark palette"), with a new description. A test
  that finds the group by its name needs the new one, and `title` still sets your own.
- **Workflow lines follow the palette.** `--workflow-edge-done` and `--workflow-edge-active` in
  `brand/tokens.css` now read the brand ramp, on the same selectors as the theme's own tokens. A copy
  takes `brand/tokens.css`. To keep fixed colours, declare the two yourself after it, on those
  selectors.
- **A contrast test.** A copy that wants it takes `tests/palette-contrast.e2e.ts`, `tests/story.ts`,
  the `test:contrast` script and the contrast step of the `accessibility` job in `ci.yml`.

## v1.11.0 to v1.12.0

- **The copy button under a cited answer opens a menu.** A press no longer copies by itself: the
  reader picks **Copy with citations** or **Copy without citations**. A test of yours that presses
  **Copy response** and reads the clipboard now has to pick one too. **Copy with citations** also
  adds the source list under the answer, which the button did not do before.
- **A whole `ChatMessageLabels` object** needs three more fields: `copyWithCitations`,
  `copyWithoutCitations` and `copiedSourcesHeading`. The `messageLabels` prop takes any of them,
  so what you pass there is fine as it is.
- **A copy of `ChatMessage`** also takes `citation-text.ts` beside it,
  `primitives/copy-menu-button`, all of `primitives/copy-button` (it has two new files),
  `primitives/menu` and `primitives/popover`.

## v1.12.0 to v1.13.0

- **`createWsResponder` yields one more event:** `{ type: 'server-id', serverId }`, the response's
  `streamId`, ahead of the first. Code that switches over every `ChatEvent` needs a case for it,
  and a test that lists the events a turn yields needs it at the front. `useChat` handles it.
- **Nothing else has to change.** `onFeedback`, `question` and `Message.serverId` are all
  optional, and without `onFeedback` the thumbs behave as before. To get an id with each thumb
  from a responder of your own, yield `server-id` in it.
- **A copy of the chat** also takes `chat/engine/thread.ts`, with `useChat.ts`, `chatEngine.ts`,
  `wsResponder.ts`, `types.ts` and the `chat-message`, `conversation` and `chat-widget` folders.

## v1.13.0 to v1.13.1

Nothing to change in code that uses the library. A copy that keeps the browser tests takes
`tests/story.ts` and the three `.e2e.ts` files that changed with it: accordion, chat menu body and
recent chats panel. A test of its own that looks at a story before its play function ends passes
`{ whilePlaying: true }` as the third argument of `story.open`.

## v1.13.1 to v1.14.0

- **`TopBar` draws its hairline only when it has `children`.** A bar with nothing after the logo
  used to show one. To keep it, pass it in `trailing` or give the bar `children`.
- **A copy of `DataTable`** now also takes `primitives/progress-line`, and a copy of `LoadError`
  takes `components/status-screen`, `primitives/progress-line`, `primitives/copy-button`,
  `primitives/icon-button` and `primitives/icons`.

## v1.14.0 to v1.15.0

- **Nothing has to change.** `Source.used`, `filterMinSources` and `MenuItem`'s `checked` are
  optional. Without `filterMinSources` the reference panel has no filter button.
- **A copy of the chat** takes the `reference-panel` folder (two new files, `filter.ts` and
  `source-filter.tsx`), `chat/engine/citations.ts` and `types.ts`, the `chat-message`,
  `conversation` and `chat-widget` folders, and `primitives/menu` and `primitives/popover`, which
  the panel now uses.

## v1.15.0 to v1.16.0

- **One behaviour changed.** A `Link` with `target="_blank"` (any target but `_self`) is no longer
  handed to `onNavigate` or to `NavigateProvider`; the browser opens it. If your router relied on
  catching a new-tab link, handle it in the link's own `onClick`. `followLink` does the same.
- **Nothing else has to change.** `Footer` is new and every prop is optional but `appName` and
  `copyright`.
- **A copy of the footer** takes the `footer` folder, the `glass-dots`, `icons`, `link`, `modal`
  and `orb` primitives, `hooks/useMediaQuery`, and `lib/columns.ts` and `lib/navy.ts`. A copy of
  `PageBand`, `ThreadHeader` or `TopBar` takes `lib/navy.ts` too; it holds the navy they share.

## v1.16.0 to v1.17.0

- **Nothing has to change.** `PlatformBanner`, `SparklesIcon`, `Button size="xs"` and
  `IconButton inverse` are optional. Nothing that exists changes how it looks.
- **A copy of the banner** takes the `components/platform-banner` folder, and with it
  `primitives/alert` (the new `tone.tsx`), `primitives/icon-button` (the new `dismiss-button.tsx`
  and `inverse`), `primitives/button` (`xs`) and `primitives/link`. A copy that only has `Alert`
  or `Notice` takes `primitives/alert` and `primitives/icon-button`, because they now share
  `tone.tsx` and `dismiss-button.tsx`.

## v1.17.0 to v1.18.0

No export or prop was removed or renamed; the new props are optional. Four things change what
existing code does:

- **The logo's name folds at `md`, not `sm`.** Between 640px and 767px the bar now shows the
  mark alone. A browser test of the bar at a width in that range, or a screenshot, differs.
- **`PinnedPages` keeps its pin button on a small screen, and the manager's rows are links.**
  The button was `max-lg:hidden` with the tabs, so the pinned pages could not be reached below
  `lg`. A test that expects the button to be hidden there finds it; a test that looks for a
  pinned page's link by name while the manager is open finds two (the tab and the row), so
  scope it to the `Pinned pages` navigation or to the dialog.
- **The app shell no longer hides the logo on a phone.** It passed
  `max-sm:[&>a]:hidden max-sm:[&>span[aria-hidden]]:hidden` as the bar's `className`, which
  assumed the bar's markup. A shell of your own that copied it should drop it, or it hides the
  home link and the divider as before; the bar folds the logo itself.
- **The shell's search is the bar's.** `PlatformSearchButton` is now a few lines that feed
  `TopBar`'s `search` panel. The button's title reads "Search pages (Ctrl+K)" or "(⌘K)" for the
  platform, where it read "(⌘K / Ctrl+K)" on both, and it now carries `aria-keyshortcuts`.

A copy of `top-bar` takes the whole folder: `top-bar.tsx`, `types.ts`, `index.ts` and the new
`environment-badge.tsx` and `top-bar-search.tsx`. It imports `pinned-pages` and `omnibox`, so a
copy that has neither needs them, or leaves out `favorites` and `search` and the two imports
with them. A copy of `pinned-pages` takes `pinned-pages.tsx`. A copy of the shell takes
`app-shell.tsx` and `platform-search-button.tsx`. A browser test of the bar takes
`top-bar.e2e.ts` and its stories (**Environments**, **Uat**, **Production**, **Compact**, **With
favorites**, **With search**; **With tabs** is gone).

To show the environment, pass it from your build: `<TopBar environment={import.meta.env.VITE_ENV} … />`
with `VITE_ENV` one of `local`, `rnd`, `uat`, `qa` or `prod`. The library does not read it.

## v1.18.0 to v1.19.0

No export or prop was removed or renamed, and the new ones are optional. Two things change what
existing code does:

- **Every message carries `data-message-id`.** `ChatMessage` puts the message's `id` on its
  root element, for both the question and the answer. A snapshot test of a thread, or a test
  that compares a message's attributes, differs. A host that renders its own message component
  inside `Conversation` and wants the map should put the same attribute on each message.
- **`Conversation` wraps its thread and composer in one more flex row.** It makes room for the
  map's outline on the right. The thread and the composer are the same size as before with no
  map, but a copy that styled `Conversation`'s direct children, or tests its DOM depth, finds
  one more `div`.

The map is off unless you pass `conversationMap`, so nothing else changes. To add it:

- A copy of `conversation` takes `conversation.tsx` and `types.ts`. It imports the new
  `conversation-map` folder (all of it), `engine/conversation-map.ts` and
  `lib/settings/conversation-map.ts`; `chat-message.tsx` takes its two `data-message-id` lines.
  The map uses `icon-button` and the new `MinimapIcon` in `primitives/icons`.
- A copy of the settings recipe takes `settings-state.ts` (the `map` feature, `defaultOn: false`,
  and `mapStyle`), `settings-dialog.tsx` and the new `conversation-map-style-picker` folder with
  its entry in `components/settings/types.ts` and `index.ts`. `chat-page.tsx` passes
  `conversationMap={demo.flags.map ? demo.mapStyle : false}`.
- `useFeatureFlags` treats a feature with no `defaultOn` as on. The map's catalogue row sets
  `defaultOn: false`; a catalogue of your own that adds the row should do the same.

## v1.19.0 to v1.20.0

No export or prop was removed or renamed, and the new ones are optional. One thing changes what
existing code does:

- **Regenerate is drawn only when `onRegenerate` is passed.** It used to appear under every
  finished answer and do nothing. A `ChatMessage` or `Conversation` that passes none now has no
  regenerate button; copy and the thumbs stay. To keep one, pass `onRegenerate`, called with the
  answer's `id`: `onRegenerate={chat.retry}` with `useChat`. A test that looks for **Regenerate
  response** needs the prop. `ChatWidget` and `chat-page.tsx` already pass theirs.

The rest is new, and nothing else has to change:

- **`Message.vote`** is the verdict on record, `'up'`, `'down'` or `null`. Set it on a saved
  chat's messages and the thumb opens pressed.
- **`createWsResponder` takes `serverId`**, `(frame) => id`, for a server that names the answer on
  its `summary` frame. Without it, each frame's `streamId` is the id, as before. A responder of
  your own that yields `server-id` may yield it again; the last one wins.
- **A copy of the chat** takes `chat-message.tsx` and `types.ts`, `conversation.tsx` and `types.ts`,
  `chat-widget.tsx` and `widget-panel.tsx`, with `engine/types.ts`, `engine/wsResponder.ts` and the
  comment in `engine/chatEngine.ts`.

## v1.20.0 to v1.20.1

No export or prop was removed or renamed. One thing changes what existing code does:

- **The hover-corner map is at the top right, not the top left.** A test that hovers or measures
  the left corner, or expects the chat to move right when the map is kept open, needs the right
  edge instead: the chat now moves left. A kept-open map puts `lg:pr-[200px]` on the thread's
  scroller where it put `lg:pl-[184px]`. The outline's folded handle and the corner's handle are
  now 20px in from the edge (`right-5`), not 14px.

A copy of the map takes `conversation.tsx`, `conversation-map/corner-map.tsx` and
`conversation-map/mini-page.tsx`. A copy of Settings takes `lib/settings/conversation-map.ts`
(its hint) and `conversation-map-style-picker.tsx` (its picture). A host that draws `CornerMap`
itself puts it in the thread's top right corner; its open map and its card already face left.

## v1.20.1 to v1.21.0

No export or prop was removed or renamed. A copy takes the new `package.json` and lock file, runs
`npm install`, and changes these:

- **React Flow 13 has no `useStore`.** Read the zoom with `useViewportStore((s) => s.transform[2])`,
  as `workflows/components/zoom.ts` does. A test that mocks `useStore` from `@xyflow/react` mocks
  `useViewportStore` instead. Code of your own that uses other React Flow 12 APIs needs React
  Flow's own migration notes. A copy that took only components, not the workflow canvas, has
  nothing to change here.
- **Keep TypeScript at `~6.0.3`.** The `typescript` package at 7.0 has no compiler API, and
  `.storybook/usage-code` reads it to write the **Show code** examples.
- **Prettier replaces oxfmt.** Take `.prettierrc.json` and `.prettierignore`; in `package.json`, the
  `format` and `format:check` scripts, the two `lint-staged` entries, and the `prettier`
  devDependency (3.10.3, exact) in place of `oxfmt`; and delete `.oxfmtrc.jsonc`.
  `.storybook/usage-code/plugin.ts` imports `format` from `prettier`. Run `npm run format` once and
  expect only union types to move onto one line.
- **Lint.** Take `.oxlintrc.json`. With oxlint 1.98 and `--max-warnings=0`, `npm run lint` fails on
  the React Compiler rules and on `_` names without it.
- **Storybook 11.** Take `.storybook/main.ts` for `features: { docgenServer: false }`. Without it,
  every **Show code** example lists all the imports of its story file and writes `fn()` as it
  stands, and `tests/usage-code.e2e.ts` fails.
- **Browser tests.** Run `npx playwright install chromium` once. A test that reads `align-self` on
  Chromium 160 gets `flow-start` where older builds said `flex-start`; pass `flexStart` from
  `tests/story.ts` to `toHaveCSS`, as the toast and platform banner tests do. Take the macOS
  screenshots of `facet-scale.e2e.ts` again: the virtual list now scrolls a focused row 2px further.
- **Unit tests.** jsdom 31.3 has pointer capture, and `setPointerCapture` throws for a pointer that
  is not active, such as the one `fireEvent.pointerDown` makes. A test that presses something
  which captures the pointer stubs it with `Element.prototype.setPointerCapture = vi.fn()`, as
  `primitives/card/card.test.tsx` and `chat/components/conversation-map/conversation-map.test.tsx`
  do.

## v1.21.0 to v1.22.0

No export was removed or renamed, and the one new prop is optional. Two things change what existing
code does:

- **A queued message has no pencil, and drags by a handle.** A test that clicks `Edit queued
message N` clicks the message's text instead (`screen.getByText(...)`), or the Edit item in the
  ⋯ menu. The grip on the left of the row is gone. The handle (title `Drag to reorder`) sits where
  the pencil was, and a drag starts there, not on the row: a test that fires `dragStart` on the row
  fires it on the handle. The row's `dragOver` and `drop` are unchanged.
- **The ⋯ menu opens on Edit.** At full width it lists Edit, Move to front, Move down, Copy text
  and, on the next row, Remove. Move to front and Move down carry `pointer-fine:hidden`, so only a
  touch screen sees them; in the compact size they show always.

To have the queue wait while the next message is being edited, pass `onEditingQueued` to
`QueuedComposer` (or `onEditing` to `QueueDock`) from `useChat`'s new `setEditingQueued`. The widget
and the chat recipe do already; a host that draws `Conversation` or `QueuedComposer` itself adds
it. Without it, a reply that ends mid-edit still sends the saved text, as before.

A copy takes `queue-dock/queue-row/queue-row.tsx`, `queue-dock/queue-dock.tsx`,
`queue-dock/types.ts`, `queued-composer/types.ts`, `queued-composer/queued-composer.tsx` and
`engine/useChat.ts`.

## v1.22.0 to v1.22.2

The conversation outline has a spacing fix. If you copied the component, update
`src/chat/components/conversation-map/outline-map.tsx`. Its props and behavior are unchanged.

## v1.22.2 to v1.23.0

`ConversationPreview` shows Share only when you provide `onShare`. To offer
exports instead, pass `ConversationExport` through `actions` and include the
updated chat stylesheet. Pass the viewer’s permitted formats and visible
messages. An empty format list hides Export.

If you copied the Chat recipe, remove `ChatPage.onOpenSettings`. The shell
opens Settings from the rail and the avatar menu. Replace the sample tenant
policies with your host’s `conversationExports` callback. See **Docs /
Consumer configuration** for the policy example and authorization rules.

## v1.23.x to v1.24.0

No migration is required. If you copy `AnswerPreview`, include its new
`labels.ts` file and the updated settings types. For standalone exports,
pass the same optional `wording` object to `ConversationExport` and
`ConversationExportSettings` to keep the menu and preferences consistent.

## v1.24.0 to v1.24.1

No exports or props changed. Text sizes now come from the type scale, so take
the new tokens with the components that use them.

- **Display sizes.** Copy `brand/brand.css` and `brand/tokens.css` for the six
  `--font-display-*` variables and the `text-display-xs` to `text-display-2xl`
  classes built on them. A custom theme that replaced the size variables needs
  those six and their `--text-display-*` mappings, or the greeting, `StatTile`,
  page band, Overview page and run headings lose their size.
- **Stylesheets.** `accordion.css` and `date-picker.css` read `--font-*`
  variables, so they need `brand/brand.css` too. The accordion trigger is 14px,
  not 14.5px.
- **Your own `text-[Npx]` classes.** A component you copied earlier keeps its
  old classes, which still work. To match, use 13px `text-ui-small`, 11px
  `text-label`, 12.5px `text-ui-compact`, 12px and 11.5px `text-xs`, 15px
  `text-body`, 13.5px `text-ui`, 10px and 9px `text-2xs`, 14px and 14.5px
  `text-sm`, 17px and 19px `text-section-heading`. Tests that look for a size
  class find the step name now.
- **Avatar.** A numeric `size` sets its own font size. Drop a `style` that only
  repeats it; to change it, use `style={{ fontSize: 'var(--font-label)' }}`.
- **Check line height.** `text-xs` and `text-sm` carry their own line height
  (16px and 20px), so a line that sets none is about 2px shorter than at 11.5px
  or 12px before.

## v1.24.1 to v1.24.2

No exports or props changed. This matters to a fork that renames the product or
copies the library's tests.

- **The product name.** Storybook's preview (`.storybook/preview.tsx`), the chat
  recipe (`src/recipes/chat/chat-turns.ts` and `chat-page.tsx`) and the tests
  that look for the name now read `APP_NAME` from
  `src/fixtures/platform/user.ts`. To rename the product in a fork, change that
  constant. If you copied one of those files or tests earlier, take the new
  version, or the tests keep looking for `Acme`. A test whose story supplies
  its own name, such as Footer or Top bar, needs no change.

## v1.24.2 to v1.24.3

No exports or props changed, and the stored keys keep their values. This
matters to a fork that renames the product, the demo tenants or the package, or
that copies the library's tests. To rename each, change one place:

- **The demo viewer.** `DEMO_USER` in `src/fixtures/platform/user.ts`, and
  `DEMO_USER_FIRST_NAME` below it for the greetings ("Where to, John?"). The
  ingestion sample data (`src/recipes/ingestion/ingestion.fixtures.ts`), the
  workflow run page and its graph, the Chat and Overview greetings, and the
  account menu, Chat, Overview, Settings and top bar tests and stories read
  them. Before, they typed `John Ozzo`, `JO` or `John`.
- **The demo tenants.** `DEFAULT_TENANT_ID`, `LIMITED_TENANT_ID` and
  `OTHER_TENANT_ID` in `src/fixtures/platform/tenants.ts`, with their
  `…_NAME` twins. Keep the shapes the ids stand for: the first has every space
  and full export, the second is Chat only with a limited export policy, and
  the third has no export. The app shell, the work fixtures, the recipe stories
  and the Tenant switcher, Tenants, App shell, Overview and Chat export tests
  read them. The Tenants recipe's current organisation takes its name from
  `DEFAULT_TENANT_NAME`.
- **Storage keys.** `STORAGE_PREFIX` in `src/lib/settings/storage-prefix.ts`
  builds `acme-theme`, `acme-content-width`, `acme-brand-theme` and
  `acme-conversation-map-style`. Changing it drops anyone's saved choices
  under the old prefix. Change the three keys in `brand/head.html` to match;
  `tests/head-script-keys.test.ts` fails until you do.
- **The package name.** `name` in `package.json`. The "Show code" examples
  (`.storybook/usage-code/generate.ts`) and their browser test read it. One
  example still spells it: the `SAMPLE_CODE` string in
  `src/components/article-preview/article-preview.stories.tsx`, which has to be
  a plain string. `tests/usage-code.test.ts` names it if you forget.

If you copied one of those files or tests earlier, take the new version, or the
tests keep looking for the old names. Tests whose story supplies its own names
(Page header, Record list, Link, Breadcrumbs and the like) need no change. The
docs and README still say `ai-platform-lib` in their import examples.

## v1.24.3 to v1.25.0

`Conversation`, `QueuedComposer`, and the widget start with simple queuing.
If your app offers planned sequences, set `features.queueBuilder` to `true`,
or return `{ queueBuilder: true }` from the widget's `useFeatures` hook.

Use `features.replySendAction` to set the action while a reply runs.
A direct `Composer` can use the new `onSendNow` callback for Stop and send.
The legacy `onSubmit` flag remains supported. To enable live steering, provide
`onSteer` or use `useChat(responder).steer` with a compatible responder. See
**Docs / Configuration** for the responder contract.

## v1.25.0 to v1.26.0

`features.queue` was a boolean and still accepts one; the new values are
`'advanced'` (the same as `true`) and `'simple'`.

- **The Queue builder switch is gone.** v1.25.0 hid the Queue button unless
  `features.queueBuilder` was `true`. That prop is removed, along with the demo's
  Queue builder switch and the `queueBuilder` feature id. The button now follows
  the queue style: the Advanced style (what `queue: true` or leaving it out
  gives) shows it, and Simple does not. If you set `queueBuilder: true`, delete
  it. If you relied on the v1.25.0 default of no button, pass
  `features={{ queue: 'simple' }}`; the widget's `useFeatures` hook can return
  the same. A host that only ever wanted the button off should use Simple.

- **The next message's second line is gone.** The queue row no longer prints
  "Sends when this reply finishes", "Paused — this one is next", "Sending…" or
  "Runs first when you start the queue" under the first message. A test that
  looks for one of them should drop the check; the first row is one line, and
  the text now has the `truncate` class (it had `line-clamp-2`). If you copied
  `queue-row.tsx`, take the new file.
- **To offer the Simple queue**, pass `features={{ queue: 'simple' }}` to
  `Conversation` or `QueuedComposer`. Copy `queue-dock`, `queued-composer`,
  `composer` (it gained `insert`) and `lib/settings/queue-style.ts`. For a
  Settings choice, copy `components/settings/queue-style-picker` and its type
  in `types.ts`, keep the choice with `useStoredChoice` and
  `QUEUE_STYLE_KEY`, and pass `queue ? style : false`. The demo's wiring is in
  `recipes/settings` and `recipes/chat/chat-page.tsx`.
- **`useDemoFeatureState`** returns `queueStyle` and `setQueueStyle`, and takes
  an optional third argument, `defaultQueueStyle`.
- **Add the picker's words** to a localized Settings dialog: `copy` takes
  `queueStyleDescription` and `queueStyles`.

## v1.26.0 to v1.26.1

Words only: no props, ids or storage keys changed. What to check:

- **Tests that find a control by its name** need the new words. The Settings
  switches are now "Write while it answers", "Steps the assistant took",
  "Suggested next questions" and "Answer details"; the pane and its tab are
  "Chat features"; and the groups are "While you write" and "While it works".
- **The send button and menu** are named "Send after the reply finishes" (was
  "Queue this message"), "Add this to the reply" (was "Steer this reply") and
  "Stop and send this message" (unchanged). The menu items read "Wait for the
  reply", "Add to the reply" and "Stop and send". If you copied
  `composer.tsx`, take the new `SEND_OPTIONS`.
- **A fork that passes its own words** through `copy.catalogue` keeps them. Check
  that it does not still say "Queue" or "Steer" for the two send actions, so
  Settings and the send menu use the same words.

## v1.26.1 to v1.29.0

v1.27.0 and v1.28.0 changed nothing that existing code has to follow. v1.27.1
changed how a narrow `DataGrid` shows its filters, and v1.29.0 adds `Wizard` and
changes how a few existing pieces look. No export or prop was removed or renamed.

- **A narrow `DataGrid` opens its filters inside the table (v1.27.1,
  [PR #103](https://github.com/radixp0int/ai-platform-lib/pull/103)).** Below
  1120px of the grid's own width, the Filters button expands them above the rows,
  and `defaultOpen` and `defaultPinned` apply only to a wider grid. A browser test
  that ran narrow and expected the panel to be open should press Filters first.
  A translated app should pass `labels.filterReset` and `labels.filterDone`. If
  you copied it, take `components/data-grid` and `components/filter-panel`
  together.

- **`Stepper` looks different.** The same props work, and a plain list of labels
  still draws. A step now has a numbered marker, a check once finished, and a
  strip of equal cells below `lg` (a rail from `lg` up). A finished step's name
  gains a hidden ", completed" for screen readers, and below `sm` only the
  current step keeps its label on screen. A test that reads a step's text or
  class names should be checked. If you copied `src/primitives/stepper`, copy
  the whole folder again: `band-stepper.tsx` is new.
- **`LoadMore` shows the shared busy button.** While a page loads, its button is
  `Button loading`: the same spinner as every other button, `aria-busy`, and
  still `aria-disabled`. It no longer adds its own dimming.
- **Styles.** If you keep your own `brand/brand.css` and `brand/tokens.css`,
  take the two new colours, `--on-brand-success` and `--on-brand-danger`, and
  their `--color-on-brand-*` names. A `Stepper` with `orientation="band"` needs
  them.
- **Copied components.** `Button` now needs `spinner.tsx` beside it, and
  `PageBand` needs `band-steps.ts` and `pageContainerCompact` in
  `src/lib/columns.ts`. `Wizard` is `src/components/wizard`, and builds on
  `Stepper`, `PageBand` and `Button`.
- **The demo app.** The app shell's Add a source page is a `Wizard`, and the
  Ingestion page opens it to add or edit a source. If you copied the recipe,
  take `WizardPage.tsx`, `ingestion-page.tsx` and the route in `app-shell.tsx`
  together.

## v1.29.0 to v1.30.0

`Field` now wires its control, `TextInput` and `Textarea` can count characters,
and `pattern` does something. No export or prop was removed or renamed. Two
things change what existing code does:

- **A `pattern` is now enforced.** On a `TextInput` or `Textarea`, a value that
  does not match is marked (`aria-invalid` and the red border) once the person
  leaves the field, and a `Wizard` step with such a field will not go to Next or
  Finish until it matches. Before, `TextInput` only passed the attribute to the
  `<input>` and nothing reacted, so a pattern that was loose, out of date or only
  there as documentation was never noticed. Check each `pattern` in your code: the
  whole value has to match (it is anchored at both ends), an empty value passes,
  and a pattern that is not a valid expression is ignored. If a pattern was only
  documentation, take it off. A wizard that already checks the same rule in a
  step's `validate` now has two checks.
- **A `Field` hands its id to the control inside.** A control that has no `id` of
  its own takes the one the label points at. If one `Field` holds two controls,
  such as two inputs in a row, the second takes the same id as the first. Give
  each its own `id` and its label an `htmlFor`, or put each in a `Field` of its
  own inside a `FieldGroup`. A `FieldError`
  inside a `Field` now marks the field invalid, so the control inside gets
  `aria-invalid` and the red border. Anything you pass to the control yourself
  (`id`, `aria-describedby`, `aria-invalid`) still wins, so code that wires
  these by hand keeps working. A `Select` that has its own `label` inside a
  `Field` that also has a label is labelled twice: leave one out.

Also new, and nothing to change: `Field` takes `label`, `description`, `error`,
`optional` and `info`; `showCount` and `countLabel` on `TextInput` and `Textarea`;
`Tooltip` `tapToOpen`; and `InfoLabel`'s "i" now opens on a tap.

If you copied components:

- **`Field` is a folder of its own.** Copy all of `src/primitives/field`:
  `context.ts`, `character-count.tsx`, `useFieldControl.tsx`, `useCharacterCount.ts`,
  `usePattern.ts` and `pattern.ts` are new. `Field` draws `info` with `InfoTip`, so
  it needs `src/primitives/info-label` (`info-tip.tsx` is new).
- **Each control takes from `../field`.** `TextInput` and `Textarea` use
  `useFieldControl`, `useCharacterCount` and `usePattern`. `Select` and `Slider`
  use `useFieldControl`.
- **`src/lib/mergeRefs.ts` is new.** `usePattern` and `Accordion` use it. If you
  copied the accordion, it no longer has its own copy.
- **`Tooltip` needs `tapToOpen`**, which `InfoTip` passes. `Wizard` imports
  `patternMismatch` from `src/primitives/field` to hold a step.

## v1.30.0 to v1.31.0

A `pattern` inside a `Field` now says why, and a `Wizard` holds a broken
`pattern` on every way forward. No export or prop was removed or renamed. Two
things change what existing code shows or does:

- **A `pattern` inside a `Field` now says why.** Once the person has left a
  control whose value does not match, the field draws the control's `title` as
  its error, or "Does not match the requested format." when it has none. Before,
  the control was only marked. A `title` written to describe the format ("An
  email address") is now read as the error, so reword it as the message ("Enter
  an email address, such as name@example.com."). An `error` you pass to the
  `Field`, or a `FieldError` you composed, still takes its place, and a control
  with no `Field` around it still only marks itself. A control you wrote with
  `usePattern` passes its `message` to `useFieldControl` as `problem` to take
  part. If you copied components, take `field.tsx`, `context.ts`,
  `useFieldControl.tsx`, `usePattern.ts`, `TextInput` and `Textarea` together.
- **A `pattern` now holds picking a step and `goTo`, not only Next.** Before,
  a step with a broken `pattern` held Next and Finish, but the stepper (with
  `stepNavigation` set to `visited` or `any`) and `goTo` carried the bad value
  on, and Finish then saved it. Now going on from the step, by any of
  those, is held the same way, and a step left with a broken `pattern` is
  remembered: going on past it sends the person back to it with its fields
  marked. Going back is still free. A field that is not drawn (`hidden`,
  `display: none`) is no longer asked, where it used to hold the step with
  nothing visible to fix, and a field in a closed `<details>` opens it. A page
  that moved on with `goTo` from a step with a broken `pattern` now stays there.
  If you copied the component, take `wizard.tsx` with it.

Also new, and nothing to change: `usePattern` returns a `message`,
`useFieldControl` takes a `problem`, and the field context has a `setProblem`.

## v1.31.0 to v1.32.0

A `Wizard` can start on a step, be moved from outside, and tell the page where it
is. No export or prop was removed or renamed, and every new prop is optional. Two
things change what existing code does: a `goTo` from code is no longer held by a
broken `pattern`, and a step that goes away under the person lands on the step
after it. `goTo` also returns a boolean now, where it returned nothing; code that
ignored the result is not affected.

- **The wizard can start on a step, be moved from outside, and tell the page where it
  is.** `initialStep` opens it on a step, with the steps before it done and reachable. A
  `ref` (a `WizardHandle`) has `goTo(id, options?)` and `step`. `onStepChange(id)` says
  each change of step. `onSaveProgress` gets a third argument, `{ step }`. All are
  optional, so nothing changes until you use them. See "Starting on a step, and moving it
  from outside" in the wizard's README.
- **`goTo` says whether it moved, and takes `{ returnTo }`.** It returned nothing and
  now returns a boolean, which code that ignored the result is not affected by. With
  `returnTo: 'review'`, Next on the step jumped to goes back to the review and reads
  "Back to Review" (`returnLabel` sets the words). The workspace example's Edit buttons
  use it now.
- **A `goTo` is no longer held by a broken `pattern`.** In v1.31.0 a `goTo` from a step
  with a field that broke its `pattern` stayed on the step with the red bar. Now it
  moves, and the step it left is remembered: Next, the stepper and Finish send the person
  back to it with its fields marked, as they do after going back. Next and a pick in the
  stepper are still held by a broken `pattern` in the step in view. If you copied the
  component, take `wizard.tsx`, `types.ts` and `index.ts` together.
- **A step that goes away under the person no longer sends them to the first step.** When
  the draft starts skipping the step in view, or the `steps` you pass drop it, the wizard
  lands on the step that came after it, moves focus to its heading if focus was lost with
  the step, and does not jump back when the step returns. Before, it showed the first step
  and went back to the old one when it reappeared.

## v1.32.0 to v1.32.1

No exports or props changed, and code that only uses these components has
nothing to change. A press on the padding, an icon, a chip or a hint of a
`TextInput`, a typed `DateField` or an `Omnibox` now puts focus in the input,
where it left focus on the page.

- **If you copied `TextInput`, `DateField` or `Omnibox`,** take the new
  `text-input.tsx`, `date-field.tsx` or `omnibox.tsx` together with
  `src/lib/focusBoxInput.ts`, which all three import. A box of your own around an
  input can use it the same way: `onMouseDown={focusBoxInput}` and `cursor-text`
  on the box, and `self-stretch` on the input if it should fill the box's height.
- **Check what reads the input's size.** The input in `TextInput` and `DateField`
  is now as tall as the box inside its border (34px in a medium one), not as tall
  as its text (20px). A style or a test that measured the input, rather than the
  box, sees the new height. The text sits where it did.
- **Check tests that press the box.** A test that pressed a box's padding and
  expected focus to stay where it was now finds it in the input.
- **The browser tests have a helper.** `tests/box-click.ts` presses just inside
  an edge of a box. Take it with the new tests if you copied them.

## v1.32.1 to v1.33.0

[PR #117](https://github.com/radixp0int/ai-platform-lib/pull/117) and
[PR #118](https://github.com/radixp0int/ai-platform-lib/pull/118) keep existing
text-only integrations working. Hosts that accept attachments or save chat
history should wire the new optional fields; a few fixes also change failure and
selection behavior.

- **To send attachments, update the host responder.** `Composer` sends a
  `ChatInputOptions` object with `attachments` to `onSubmit`, `onSendNow`,
  `onSteer` and `chain.add` when files are present. `useChat` passes it as the
  optional third responder argument. Upload each `ChatAttachment.file`, or use
  the host-owned `id` / `url` of a restored attachment. A message may contain
  files with an empty prompt. The canned and mock WebSocket responders return
  `ATTACHMENTS_UNSUPPORTED` instead of silently discarding files. A custom
  steering handler that cannot deliver them should return `false` to keep the
  draft. Store durable metadata and file references yourself; do not serialize a
  browser `File` and expect its contents to survive.
- **To restore votes and other message fields, load the saved transcript.** Give
  `useChat` `initialMessages`, or call `chat.loadHistory(messages)` after an
  asynchronous fetch. Loading clears the queue and abandons the current turn.
  Pass `onVoteChange={chat.setVote}` to `Conversation` to keep subsequent votes
  in `chat.messages`, and persist `onFeedback` in your backend. Restore
  `Message.vote` and `Message.serverId` on each answer. A widget takes
  `initialMessages` or `handle.loadHistory(messages)` and records vote changes
  in its transcript. `docs/Contracts.mdx` describes the types and ownership.
- **Check socket completion handling.** A WebSocket close before a summary or
  fatal error now reports `SOCKET_CLOSED`; an error while open reports
  `SOCKET_ERROR`. Update code or tests that treated a truncated answer as a
  successful completion. A normal summary and a reader abort still end normally.
- **Check selection tests.** Select-all with a maximum keeps the current page
  selected while dropping the oldest off-page picks needed to meet the limit.
  The exported `toggleAll` takes the optional maximum as its third argument.
- **If you copied components, take their shared dependencies too.** The modal
  and PageBand use `src/lib/page-band-steps.ts`; the code editor uses the new
  `code-line`, editor-options hook and `find-replace/reveal-match` files. Take
  the corresponding component folders and chat engine changes together. Nested
  popovers, the Chat History range picker, charts, Mermaid and Wizard have
  behavior fixes; tests that expected a parent popup to close on an inner pick
  should expect it to stay open.

## v1.33.0 to v1.33.3

v1.33.1 and v1.33.2 are tags only, so a copy of either still says 1.33.0.
v1.33.3 changes how the built package loads the PDF worker, which needs nothing from
an app. No export or prop was removed or renamed.

- **Saving a queued message with no text keeps its files (v1.33.1,
  [PR #120](https://github.com/radixp0int/ai-platform-lib/pull/120)).** `onEdit`
  and `onEditQueued` with empty text remove a message only when it has no
  attachments. A test that expected the row to go should expect it to stay, named
  by its files. If you copied the chat engine or the queue, take `useChat.ts` and
  `queue-row.tsx` together. The same release fixes speed in
  `diff-viewer/diff.ts` and the code font in `mermaid-diagram.tsx`; take them if
  you copied those.
- **Two brand tokens are new: `--radius-mark` and `--shadow-float`.** `--radius-mark`
  (3px, in `brand/tokens.css`) draws `rounded-mark` on chart swatches, heatmap cells and
  progress segments. `--shadow-float` (in `brand/brand.css`) is under the side menu
  drawer, the run drawer and the run dock. If you take components but keep your own
  brand files, add both, or those corners come out square and those shadows disappear.
- **Status tints on navy now follow the brand.** The run band, run dock, environment
  badge and ingestion band use the `on-brand-*` tokens and the danger ramp in place of
  fixed hex, so the tints are a little deeper. Nothing to change.
- **One Escape closes the top bar's search again.** v1.33.0 made `Popover` skip an
  Escape that something inside it had handled, and `Omnibox` handled every one. If you
  copied `primitives/popover` from v1.33.0 or v1.33.1, copy `components/omnibox` too.
  `Omnibox` now keeps Escape for itself only when it closes a list laid over the page.
  With no list showing, or with `menuPlacement="inline"`, the key also reaches whatever
  surrounds the field.

## v1.33.3 to v1.33.4

Only documentation and the version changed. There is nothing to do.

## v1.33.4 to v1.33.5

No export or prop was removed or renamed. Under Wide, pages with a title band and the footer
keep 24px at their sides (it was 16px) and the chat's column 28px (24px). Phones and Standard
look as before. A test that measures a Wide column against the window finds a page 16px
narrower and the chat 8px narrower. A copy takes `lib/columns.ts`.

## v1.33.5 to v1.34.0

No export or prop changed. In the demo app, **Add a tenant** on the Tenants page now opens a
wizard at `/tenants/new`. If you copied the recipe, take `add-tenant-page.tsx`,
`add-tenant.model.ts`, `tenants-page.tsx` and the route in `app-shell.tsx` together.

## v1.34.0 to v1.34.1

No export or prop was removed or renamed.

- **Rows per page** no longer offers 100 by default: the list is 10, 25 and 50. To keep it, pass
  `sizeOptions: [10, 25, 50, 100]` in `pagination`. A test that picks the **100** option needs
  the same. A saved size of 100 still works, and the control shows it.
- **Optional:** set `minBodyHeight="page"` to stop a short last page moving the pager.

A copy takes `components/data-table`, `components/data-grid` and `components/pagination`.

## v1.34.1 to v1.35.0

No export or prop was removed or renamed.

- **`more`** is a new label on `PieChart` and `ChartBlock`. Code that builds a
  whole `PieChartLabels` or `ChartBlockLabels` needs to add it.
- **Tooltips** on charts wrap at 18rem, or at the chart's width.
- **`LineChart`** too narrow for a label at each end writes only the last one.
- **`ColumnChart`** draws a value above zero at least 1px tall.
- **`PieChart`** may write a large donut total short (`1.2B`) and moves a long
  custom-formatted one to the foot of the key. An "Other" tooltip names five parts
  and counts the rest.
- **`SplitBar`** with more than 40 parts has no gaps.
- **`ScatterChart`** past 300 points draws its dots without rings.
- **Screenshot tests** and tests that read a chart's tick text may need updating.

A copy takes `components/chart-kit`, `hooks/useChartTooltip.ts`, `lib/numbers.ts`
and the chart folders it uses; `components/column-chart` needs
`components/line-chart` too. `formatCompact` in `lib/numbers.ts` is gone (use
`formatShort`, or `tickFormatter` for an axis), so take that file together with
every chart that imports it. The date fix is in `components/article-preview`.
`Histogram` is new, in `components/histogram`.

## v1.35.0 to v1.35.1

No export or prop was removed or renamed.

- **`StatTile`** breaks a value, unit or change line too long for its tile
  instead of letting it spill out, with your own `valueClassName` too. The card
  values (`size="large"` or `"small"`) no longer set `whitespace-nowrap`.

A copy takes `lib/numbers.ts` together with whichever of `components/chart-block`,
`components/heatmap` and `primitives/stat-tile` it uses: all three now import
`minMax` from it, so `primitives/stat-tile` depends on that file for the first
time.

## v1.35.1 to v1.36.0

CSS names follow one set of rules. No component or prop was removed or renamed.
Nothing looks different. The old names below **still work for one release**;
change to the new ones before the release after it. If you copy components, take
`brand/brand.css` and `brand/tokens.css` with them: the components use the new
names.

| Old                                                                        | New                                                                         |
| -------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `text-ui-compact`, `text-control-compact`                                  | `text-ui-xs`                                                                |
| `text-ui-small`                                                            | `text-ui-sm`                                                                |
| `text-control`                                                             | `text-ui`                                                                   |
| `text-control-heading`                                                     | `text-ui-heading`                                                           |
| `text-label-small`                                                         | `text-label-sm`                                                             |
| `--font-control`, `--font-control-compact`                                 | `--type-ui`, `--type-ui-xs`                                                 |
| `--font-ui-small`                                                          | `--type-ui-sm`                                                              |
| `--font-control-heading`, `-heading-compact`                               | `--type-ui-heading`, `--type-ui-heading-sm`                                 |
| `--font-label`, `-body`, `-page-heading`, `-section-heading`, `-display-*` | the same name under `--type-*`                                              |
| `--caution`, `--caution-surface`, `--caution-line`                         | `--warning`, `--warning-surface`, `--warning-line` (and their utilities)    |
| `--on-brand-attention`, `-success`, `-danger`                              | `--band-attention`, `--band-success`, `--band-danger` (and their utilities) |
| `--wf-done`, `-active`, `-pending`, `-skipped`                             | `--workflow-edge-done` and friends                                          |
| `EDGE_TOKENS`                                                              | nothing: remove it. It is now an empty string                               |
| `.glass`, `.orb`, `.shimmer-text`, `.highlight-wash`                       | `.ui-glass`, `.ui-orb`, `.ui-shimmer-text`, `.ui-highlight-wash`            |
| `.turn-rail`, `.turn-rail-accent`, `.turn-rail-end`                        | `.ui-turn-rail`, `.ui-turn-rail--accent`, `.ui-turn-rail__end`              |

Three things the old names do not cover:

- **A selector that reaches into a component** must change now, because
  components carry only the new class. For example `[&_.glass]` becomes
  `[&_.ui-glass]`. The same applies to these, which have no old-name rule:
  `.message-actions` → `.ui-message-actions`, `.conversation-print` →
  `.ui-conversation-print`, `.launcher-expandable` → `.ui-launcher--expandable`,
  `.launcher-label` → `.ui-launcher__label`, `.marble-bust` and `.mb-*` →
  `.ui-marble-bust` and `.ui-marble-bust__*`, `.article-preview`,
  `.article-link` and `.article-rich-text` → `.ui-article-preview`,
  `.ui-article-preview__link` and `.ui-article-preview__rich-text`, and
  `.ui-date-picker-calendar` → `.ui-date-picker__calendar`.
- **An old variable set below the themed element** no longer reaches the
  components. Set the new name there. On `:root` or a `chat-theme-*` element,
  either name works. If your theme sets a new name, read the new name in your
  own CSS too.
- **Two classes for the same thing on one element** (two backgrounds, two text
  colours or two sizes, including one you pass in `className`): check which wins.
  That follows their order in the built CSS, and the new names sort differently.
  For example, `bg-panel-solid bg-caution-surface` showed the panel colour, but
  `bg-panel-solid bg-warning-surface` shows the amber one.

`font-sans` now follows the theme's typeface (`--font-brand-family`). It was
fixed to Nunito Sans, so a theme with its own face will see it in the printed
transcript, `Kbd`, the diff viewer and the overview's count badge.

## v1.36.0 to v1.37.0

Code that passes props to `Conversation` or `QueuedComposer` keeps working. Code
that **reads** them needs a check:

- On `QueueControls`, `ConversationProps` and `QueuedComposerProps`, `queue`,
  `held`, `chain` and the queue's callbacks can now be `undefined`. A wrapper
  that calls `props.onHold()` or reads `props.queue.length` has to allow for it.
- The queue's props go together. A type that passes some and not others no
  longer checks.

Some exports that only the library's own parts used are deprecated. They work
in v1.37.0; the release after it removes them. Stop importing these:

- From `ai-platform-lib`: `RADIO_CLASS`; the chart measuring parts `AXIS_GAP`,
  `CHART_SURFACE`, `DASH`, `DEFAULT_SIZE`, `GapMask`, `LabelProbe`,
  `XAxisTitle`, `YAxisTitle`, `Y_TITLE_ROOM`, `drawnHeight`, `flushPitch`,
  `labelled`, `useAxisGutter`, `useBox`, `useCompact`, `useGapId`,
  `useLabelStep`; the table's `DEFAULT_SHOW_VISIBLE`, `MIN_BODY_HEIGHT`,
  `actionsColumnWidth`, `canSelectAll`, `clampSelection`, `directionFor`,
  `menuHeight`, `selectionLabel`, `splitRowActions`, `toggleAll`,
  `toggleSelection`, `toggleSort`; the diff's `alignChange`, `changedRanges`,
  `diffBlocks`, `myersDiff`; the filters' `FACET_CHIP_COLLAPSE_AT`,
  `FACET_LOAD_ALL_HEAVY_BYTES`, `FACET_OPTION_BYTES`, `FACET_ROW_HEIGHT`,
  `FACET_SEARCH_THRESHOLD`, `FACET_VIRTUALIZE_THRESHOLD`, `isHeavyLoad`,
  `remainingOf`, `resolveMode`, `triState`, `useVirtualRows`, `weightOf`,
  `windowHeight`; `activePreset`, `presetsOf`, `sameRange`, `pageColumn`,
  `pageTitle`, `sectionTitle`, `pieSlices`, `MENU_STATUS_DOT`; the overlay's
  `OVERLAY_LAYER_ATTR`, `TOOLTIP_LAYER_ATTR`, `overlayThemeClasses`,
  `resolveOverlayParent`, `useOverlayContainer`; and the storage helpers
  `readJSON`, `readString`, `resolveStorage`, `write`.
- From `ai-platform-lib/chat`: `GHOST_TIMING`, `MAP_MIN_SCREENS`, `answerKind`,
  `shapesOf`.
- From `ai-platform-lib/workflows`: `EDGE_DASH`, `EDGE_STROKE`, `FOLD_BAR_GAP`,
  `FOLD_BAR_H`, `FOLD_PAD`, `TIER_LABEL`, `edgeStyle`, `tierForZoom`,
  `chainHeading`, `currentIndex`, `windowStages`, `windowSteps`, `LOG_HEIGHT`,
  `LOG_CAP`.

Nearly every component now takes `className`. A copy that declared its own
`className` on top of one of these props types can drop it. `Kbd` accepted one
before and ignored it; it applies it now.

## v1.37.0 to v1.38.0

Each idea now has one prop name across the library. The old names below **still
work for one release**; change to the new ones before the release after it.
When both are given, the new one wins.

### Props

| Component                                                                                                                                           | Old                       | New                                 |
| --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | ----------------------------------- |
| `DateField`, `DateRangeField`, `DatePicker`, `Select`, `CodeEditor`, `MenuPanelSearch`, `SourcePicker`, `ConversationExportSettings`                | `onChange`                | `onValueChange`                     |
| `PalettePicker`, `HighlightPicker`, `ThemeModePicker`, `ContentWidthPicker`, `ContentWidthToggle`, `ConversationMapStylePicker`, `QueueStylePicker` | `onChange`                | `onValueChange`                     |
| A `FilterPanel` field, and `FacetScope`                                                                                                             | `onChange`                | `onValueChange`                     |
| `Switch`                                                                                                                                            | `onChange`                | `onCheckedChange`                   |
| `FeatureToggles`                                                                                                                                    | `onChange`                | `onFlagChange`                      |
| `PersonaMenu`                                                                                                                                       | `persona`, `onChange`     | `personaId`, `onPersonaChange`      |
| `Popover`, `SideDialog`, `SlideOver`, `ChatMenu`, `RunLog`                                                                                          | `onClose`                 | `onOpenChange`, called with `false` |
| `FollowupChips`, `SuggestionsMenu`, `SuggestionList`, `SuggestedQuestions`, and `useTypeahead().list`                                               | `onPick`                  | `onSelect`                          |
| `SuggestionList`, and `useTypeahead().list`                                                                                                         | `active`                  | `activeIndex`                       |
| `TenantSwitcher`, `ConversationPanel`, `WorkflowsPanel`                                                                                             | `currentId`               | `activeId`                          |
| `RunSidebar`                                                                                                                                        | `activeRecentId`          | `activeId`                          |
| `RunSidebar`                                                                                                                                        | `onVariant`, `onOpenStep` | `onVariantChange`, `onSelectStep`   |
| `Select`, `RecentChatsPanel`                                                                                                                        | `emptyLabel`              | `empty`                             |
| `Pill`                                                                                                                                              | `leadingIcon`             | `icon`                              |
| `Pill`                                                                                                                                              | `onClose`, `closeLabel`   | `onRemove`, `removeLabel`           |
| A `PillList` item                                                                                                                                   | `leadingIcon`             | `icon`                              |
| `ActiveFacetChips`                                                                                                                                  | `onRemoveCustom`          | `onRemoveCustomFacet`               |
| `SearchField`                                                                                                                                       | `fieldSize`               | `size`                              |
| `LoadError`                                                                                                                                         | `size`                    | `variant`                           |
| `FlowBlueprint`                                                                                                                                     | `appearance`              | `variant`                           |

### Values

| Where                                                                                                | Old              | New            |
| ---------------------------------------------------------------------------------------------------- | ---------------- | -------------- |
| `StatTile` `size`                                                                                    | `small`, `large` | `sm`, `lg`     |
| `SectionLabel` `tone`                                                                                | `caution`        | `warning`      |
| `Button` `variant`                                                                                   | `destructive`    | `danger-solid` |
| `tone` on `Alert`, `Notice`, `PlatformBanner`, table rows and the run dock, and a side menu `status` | `error`          | `danger`       |
| `AccordionTrigger` `status`, `StepperStatus`                                                         | `complete`       | `done`         |
| `Toaster` `density`                                                                                  | `normal`         | `comfortable`  |
| `Footer` `density`                                                                                   | `full`           | `comfortable`  |

A value is still written to `data-tone` and `data-status` as you gave it, so a
selector on the old word keeps matching until you change the value.

### Check these now

- **`Footer`** writes `data-density="comfortable"` where it wrote `"full"`,
  whether you pass `density` or not. Change any selector or test on the old
  value.
- **The library's own failure messages** (in `Wizard`, the start-run dialog and
  the trace inspector) now write `data-tone="danger"` where they wrote
  `"error"`.
- **A wrapper that reads a callback** from a props type has to allow for it
  being `undefined`: while both names are accepted, neither is required. For
  example, `props.onClose()` becomes `props.onOpenChange?.(false)`.
- **A wrapper that overrides a bundle.** `useExportPreferences().props` and
  `useTypeahead().list` carry the new names. If you spread one and then set the
  old name over it, the bundle's new one wins. Override under the new name.
- **A `Record` keyed by one of these unions** (`AlertTone`, `NoticeTone`,
  `PlatformBannerTone`, `ButtonVariant`, `AccordionStepStatus`,
  `StepperStatus` and the rest) now needs the new key as well.
- **`SearchField` `size`** is the field's height (`sm`, `md`, `lg`). It no
  longer passes the input's own numeric `size` attribute.

### Removed exports

The 82 exports deprecated in v1.37.0 are gone. An import of one now fails to
build. They are listed under **v1.36.0 to v1.37.0**, above. They were the
library's own measuring parts, class strings and helpers, so there are no new
names for them: a copy that used one keeps its own.

## v1.38.0 to v1.39.0

**The old names are gone.** Everything listed under **v1.35.1 to v1.36.0** and
**v1.37.0 to v1.38.0** as still working has been removed:

- the old prop names and old values in the v1.38.0 tables
- the old CSS class names, variables and utilities in the v1.36.0 table,
  including `--wf-*` and `EDGE_TOKENS`
- the extra `ui-toaster--normal` class (use `ui-toaster--comfortable`)

Change to the new name in each table. Two things to watch:

- **CSS fails quietly.** A theme that sets `--caution` or `--font-control` now
  does nothing, and nothing reports it. Search your CSS for the old names.
- **So can props in an object you spread.** The type checker flags an old name
  written on an element, but not one that arrives through a spread or plain
  JavaScript.

**Copied folders need five more files.** Code that several components repeated
now lives in one place each. Take the ones your folders import:

| File                                   | What it does                                |
| -------------------------------------- | ------------------------------------------- |
| `src/lib/observeSize.ts`               | Measures again when an element changes size |
| `src/hooks/useOutsidePress.ts`         | Notices a press outside a menu or popover   |
| `src/hooks/useControllableState.ts`    | A value the host may control or leave alone |
| `src/hooks/useTimer.ts`                | One timeout at a time, cancelled on unmount |
| `src/components/chart-kit/y-ticks.tsx` | A chart's y-axis labels and gridlines       |

Nothing to change in an app that imports the library.

## v1.39.0 to v1.40.0

No names changed. If you copied these folders, or rely on how they behave:

- `markdown` now imports `rehype-sanitize`, so add that package.
- `conversation` draws only the messages near the screen past 40 of them. A test
  or script that looks for an older message has to scroll to it first.

## v1.40.0 to v1.41.0

Nothing was removed or renamed. These can break a test or a copy:

- **`LineChart`'s plot is a focusable `group` named by `label`, not an `img`.**
  Find it with `getByRole('group', { name })`. Its pointer read-out is no longer
  a `status` region; find it with `[data-tooltip]`.
- **A finished reply's words are in the page twice for a few seconds:** on screen,
  and in the hidden region a screen reader hears. A test that looks a reply up
  by its text should look inside the message.
- **`PageBand`, `ThreadHeader` and `RunBand` are not a `banner` any more.** They
  are still `header` elements, with `role="none"`. A test that used
  `getByRole('banner')` for one should find it by its heading or by `header`.
- **Put your pages in a `main`** if you have your own shell, so that a
  `PageHeader` under the top bar is not a second banner.
- **`FilterPanel`'s ids are generated.** Find a control by its label, not by
  `#<field id>-control`.
- **A radio tile is one Tab stop per group.** A test that pressed Tab from one
  tile to the next should press an arrow.
- **Escape minimizes the chat widget.** A host that handles Escape around the
  widget gets it only when `defaultPrevented` is false. Your own side panel in
  the widget should call `preventDefault()` on an Escape it uses.
- **Colours moved for contrast.** `--danger-fg-soft` is deeper in light mode, so
  copy `brand/brand.css` if you copy components that use it, and `workflows.css`
  for the React Flow credit link. Re-record screenshot tests.
- **In the recipes,** Insights download buttons are named "Download <chart> as
  PNG", and the Chat history group headings are `h2`.
- **Copying single components?** Take the new files they import:
  `src/lib/splitterKeys.ts` (`ResizableColumn`, `useResizableWidth`);
  `reply-announcer.tsx` and `spoken-text.ts` beside `conversation.tsx` (also for
  the chat widget);
  `src/lib/tabbables.ts` (`Popover`, date fields, `Conversation`);
  `src/lib/radioKeys.ts` (settings tiles and highlight picker);
  `src/hooks/useEscapeDismiss.ts` (editor options, `PersonaMenu`);
  `src/hooks/useScrollRegion.ts` (the scrolling boxes) and
  `data-grid/useResultAnnouncement.ts`. The canvas focus outline is in
  `workflows.css`.

## v1.41.0 to v1.42.0

Nothing was removed or renamed. These can break a test or a copy:

- **`DataGrid` folds its chips** into the count on Filters when they would not
  fit on one line, or in a grid under 840px. A test that looks for a chip at a
  narrow width should open the filters first.
- **In the Tenants recipe,** the card is named "Tenants" and has no "All
  tenants" heading, the line reads "15 tenants" then "Sorted by name, A to Z",
  and picked rows export through "Export 2 rows", which opens the format menu.
- **`GridCard`'s `title` may be absent,** for code that reads `GridCardProps`.
- **The grid's Export is `aria-disabled`, not `disabled`,** while there is
  nothing to export or a fetch runs, so it keeps focus. A test should check the
  attribute, not `toBeDisabled()` from jest-dom.
- **With `maxSelections={1}`,** a row picked on another page reads "1 selected",
  no longer its id.
- **Copying single components?** Take the new files they import:
  `components/refresh-button` and `primitives/toast` (`DataGrid`), and
  `data-grid`'s `grid-header.tsx`, `applied-chips.tsx`, `useChipFold.ts` and
  `useUpdatedAgo.ts`. `omnibox` and `filter-panel` changed with them.
  `data-table` and `data-grid` also take `data-table/selection-focus.ts`.
- **`Pagination`'s Previous or Next that has focus at the first or last page is
  `aria-disabled`, not `disabled`,** until focus leaves it. After pressing to an
  end, a jest-dom test should check
  `toHaveAttribute('aria-disabled', 'true')`; `toBeDisabled()` still holds for
  a button that was not pressed, and in Playwright for both.
- **A table with selection always holds the bulk bar's live region,** empty and
  out of sight until a row is picked. A test that counts `[aria-live]` elements
  finds one more. Clear now moves focus to select all, or to a row's control.
- **Select all is unchecked, not mixed, when nothing on the page is picked,**
  even with rows picked on other pages. A test that expects `mixed` there should
  expect unchecked and read the count from the bulk bar.
- **If you draw `BulkBar` yourself,** keep it mounted and pass `open`, or the
  first selection is not announced.
- **In the Tenants recipe,** columns drop by the grid's width, not the screen's:
  Created needs about 1440px with the side menu open, so a test that sorts by it
  should set that width. Focus moves to the wizard's title and back to Add a
  tenant.

## Since v1.42.0

Nothing to change yet.

## Keeping this page current

When a change removes or renames an export or a prop, or changes what existing
code does, add it under **Since v1.42.0**. At a release, give that section the
version it led to and start a new one.
