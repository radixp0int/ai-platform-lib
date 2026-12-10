# Card

A content surface drawn _open_: no rules between its parts. A brand-coloured `eyebrow` names the kind of card, the title leads at 17px (15px in compact UI size), `description` and `icon` sit with it, and spacing does the separating. `footer` pins to the bottom edge, so cards in a grid row line their footers up. Static by default. Empty actions omit the ellipsis.

```tsx
<Card
  eyebrow="Security"
  title="Single sign-on"
  description="How members sign in"
  footer={<><span>Last saved Sep 28</span><Button className="ml-auto">Save changes</Button></>}
>
  <SsoForm />
</Card>
<Card eyebrow="Guide" title="Data retention policy" href="/guides/retention">
  How long questions and files are kept.
</Card>
<Card title="Recently visited" actions={[{ id: 'refresh', label: 'Refresh', onSelect: refresh }]}>
  <RecentLinks />
</Card>
<Card title="Recently visited" draggable onMove={({ x, y }) => moveCardBy(x, y)}>
  <RecentLinks />
</Card>
```

`icon` uses a 34px muted neutral IconTile. Use `iconTone="warning"` for a caution described by the card's title or text; it uses the shared gold caution tokens.

`href` makes the whole card one link: the title renders as a native `<a>` stretched over the card (modified clicks open a new tab), the card lifts on hover and shows the focus ring when the link has focus. `headerAction` and the actions disclosure stay clickable above it; keep other controls out of a link card. `headingLevel` (default 3) fits the card into the page outline.

`download` is a file name. It puts a button in the header, before `headerAction` and the actions disclosure, that saves the card as a PNG: its title, description and content, drawn in the browser at twice their size on the card's own surface, in the current theme and the page's font. The card's controls (that button, `headerAction`, the actions menu and the drag handle) are left out of the picture, as is anything else marked `data-export-skip`. `download={false}` is no button, so a card can switch it on a condition. `downloadLabel`, `downloadedLabel` and `downloadFailedLabel` set its words, and `downloadDisabled` keeps it visible but off for a card with nothing drawn yet. The host controls what happens to the picture: `onDownload(file, { name, fileName, target })` is called once it is made and before it is saved, and returning `false` keeps the browser from saving it (a promise is waited for, and a rejection counts as a failure); `onDownloadError(error)` hears of a failure; `downloadScale` (default 2), `downloadBackground` (a CSS colour, or a function that picks one) and `downloadExclude(el)` change how it is drawn. It draws only HTML and SVG, so a `<canvas>`, `<video>` or cross-origin image inside the card would be missing from it. The button is also a primitive of its own, `DownloadButton`, for a surface that is not a card.

`draggable: true` requires `onMove`. The handle emits incremental viewport CSS pixels for pointer movement and ten-pixel steps for arrow keys. The parent owns position, bounds, ordering and persistence. A scaled canvas should convert these deltas to its coordinate system. The card never positions itself or implements a sortable grid. The content and action buttons remain independent of the drag handle. Actions are a simple disclosure of native buttons (Tab to navigate, Escape to close), not an ARIA menu requiring custom arrow navigation.

Storybook follows `Primitives/Card`: Playground, Downloadable, WithActions, Draggable, SortableColumn, SortableVariableHeight, Anatomy, AsLink, EmptyState, WithFooterActions, Grid and WarningIcon. The column examples keep stable IDs and parent-owned order, measure card centers for drop targets, and commit on release. Optional `onMoveStart` / `onMoveEnd(cancelled)` bracket pointer gestures; Escape or lost capture cancels. Keyboard moves call `onMove` directly. `dragDescription` lets the parent describe its sorting behavior accurately.
