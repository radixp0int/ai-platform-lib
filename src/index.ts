// ai-platform-lib — the generic tiers: primitives, components, hooks and the
// settings plumbing. Nothing here knows about chat or workflows, and nothing
// here may import from either; they build on this, never the reverse. Their
// own entry points are `ai-platform-lib/chat` and `ai-platform-lib/workflows`.

// Primitives — one control or one visual atom each
export * from './primitives/accordion'
export * from './primitives/alert'
export * from './primitives/ambient-glow'
export * from './primitives/avatar'
export * from './primitives/breadcrumbs'
export * from './primitives/button'
export * from './primitives/card'
export * from './primitives/checkbox'
export * from './primitives/choice-card'
export * from './primitives/copy-button'
export * from './primitives/copy-menu-button'
export * from './primitives/count-badge'
export * from './primitives/date-field'
export * from './primitives/date-picker'
export * from './primitives/description-list'
export * from './primitives/download-button'
export * from './primitives/empty-state'
export * from './primitives/field'
export * from './primitives/filter-chip'
export * from './primitives/glass-dots'
export * from './primitives/heading'
export * from './primitives/hover-card'
export * from './primitives/icon-button'
export * from './primitives/icon-tile'
export * from './primitives/icons'
export * from './primitives/info-label'
export * from './primitives/inline-tip'
export * from './primitives/kbd'
export * from './primitives/link'
export * from './primitives/menu'
export * from './primitives/meter'
export * from './primitives/modal'
export * from './primitives/notice'
export * from './primitives/orb'
export * from './primitives/pill'
export * from './primitives/pill-list'
export * from './primitives/popover'
export * from './primitives/progress-line'
export * from './primitives/radio-group'
export * from './primitives/resize-handle'
export * from './primitives/scroll-to-bottom-button'
export * from './primitives/search-field'
export * from './primitives/section-label'
export * from './primitives/segmented-control'
export * from './primitives/select'
export * from './primitives/skeleton'
export * from './primitives/split-bar'
export * from './primitives/slider'
export * from './primitives/stat-tile'
export * from './primitives/status-dot'
export * from './primitives/stepper'
export * from './primitives/switch'
export * from './primitives/tabs'
export * from './primitives/text-input'
export * from './primitives/textarea'
export * from './primitives/theme-toggle'
export * from './primitives/toast'
export * from './primitives/tooltip'

// Components — primitives assembled around a data contract
export * from './components/account-menu'
// Experimental — see the note in its index.ts.
export * from './components/article-preview'
export * from './components/bar-list'
export * from './components/chart-block'
export * from './components/chart-kit'
export * from './components/code-editor'
export * from './components/collapsible-panel'
export * from './components/column-chart'
export * from './components/data-grid'
export * from './components/data-table'
export * from './components/diff-viewer'
export * from './components/document-preview'
export * from './components/facet-filters'
export * from './components/filter-panel'
export * from './components/footer'
export * from './components/grid-card'
export * from './components/heatmap'
export * from './components/histogram'
export * from './components/line-chart'
export * from './components/load-error'
export * from './components/load-more'
export * from './components/mermaid-block'
export * from './components/omnibox'
export * from './components/page-header'
export * from './components/page-section'
export * from './components/pagination'
export * from './components/paging'
export * from './components/panel'
export * from './components/pie-chart'
export * from './components/pinned-pages'
export * from './components/platform-banner'
export * from './components/range-picker'
export * from './components/record-list'
export * from './components/resizable-column'
export * from './components/scatter-chart'
export * from './components/section-card'
export * from './components/session-screens'
export * from './components/settings'
export * from './components/side-dialog'
export * from './components/side-menu'
export * from './components/side-tabs'
export * from './components/slide-over'
export * from './components/source-figure'
export * from './components/status-screen'
export * from './components/tenant-switcher'
export * from './components/top-bar'
export * from './components/wizard'

// Hooks
export * from './hooks/useAutoGrowTextarea'
export * from './hooks/useDismissableTip'
export * from './hooks/useGlassLight'
export * from './hooks/useHoverCard'
export * from './hooks/useMediaQuery'
export * from './hooks/useOverlayLayer'
export * from './hooks/useResizablePanel'
export * from './hooks/useResizableWidth'
export * from './hooks/useSpeechRecognition'
export * from './hooks/useStickToBottom'
export * from './hooks/useWheelToHorizontal'

// Settings — feature catalogue, persistence, palettes and highlight swatches
export * from './lib/columns'
export * from './lib/settings'

// Overlay stacking, sizing, key names
export * from './lib/keyLabels'
export * from './lib/overlay'
export * from './lib/uiSize'

// Retiring. The library's own parts share these, and an app has no use for them.
// They work for one more release, then leave the package.
export {
  /** @deprecated Internal to the library. Goes after one release. */
  RADIO_CLASS,
} from './primitives/radio-group'
export {
  /** @deprecated Internal to the library. Goes after one release. */
  AXIS_GAP,
  /** @deprecated Internal to the library. Goes after one release. */
  CHART_SURFACE,
  /** @deprecated Internal to the library. Goes after one release. */
  DASH,
  /** @deprecated Internal to the library. Goes after one release. */
  DEFAULT_SIZE,
  /** @deprecated Internal to the library. Goes after one release. */
  GapMask,
  /** @deprecated Internal to the library. Goes after one release. */
  LabelProbe,
  /** @deprecated Internal to the library. Goes after one release. */
  XAxisTitle,
  /** @deprecated Internal to the library. Goes after one release. */
  Y_TITLE_ROOM,
  /** @deprecated Internal to the library. Goes after one release. */
  YAxisTitle,
  /** @deprecated Internal to the library. Goes after one release. */
  drawnHeight,
  /** @deprecated Internal to the library. Goes after one release. */
  flushPitch,
  /** @deprecated Internal to the library. Goes after one release. */
  labelled,
  /** @deprecated Internal to the library. Goes after one release. */
  useAxisGutter,
  /** @deprecated Internal to the library. Goes after one release. */
  useBox,
  /** @deprecated Internal to the library. Goes after one release. */
  useCompact,
  /** @deprecated Internal to the library. Goes after one release. */
  useGapId,
  /** @deprecated Internal to the library. Goes after one release. */
  useLabelStep,
} from './components/chart-kit'
export {
  /** @deprecated Internal to the library. Goes after one release. */
  DEFAULT_SHOW_VISIBLE,
  /** @deprecated Internal to the library. Goes after one release. */
  MIN_BODY_HEIGHT,
  /** @deprecated Internal to the library. Goes after one release. */
  actionsColumnWidth,
  /** @deprecated Internal to the library. Goes after one release. */
  canSelectAll,
  /** @deprecated Internal to the library. Goes after one release. */
  clampSelection,
  /** @deprecated Internal to the library. Goes after one release. */
  directionFor,
  /** @deprecated Internal to the library. Goes after one release. */
  menuHeight,
  /** @deprecated Internal to the library. Goes after one release. */
  selectionLabel,
  /** @deprecated Internal to the library. Goes after one release. */
  splitRowActions,
  /** @deprecated Internal to the library. Goes after one release. */
  toggleAll,
  /** @deprecated Internal to the library. Goes after one release. */
  toggleSelection,
  /** @deprecated Internal to the library. Goes after one release. */
  toggleSort,
} from './components/data-table'
export {
  /** @deprecated Internal to the library. Goes after one release. */
  alignChange,
  /** @deprecated Internal to the library. Goes after one release. */
  changedRanges,
  /** @deprecated Internal to the library. Goes after one release. */
  diffBlocks,
  /** @deprecated Internal to the library. Goes after one release. */
  myersDiff,
} from './components/diff-viewer'
export {
  /** @deprecated Internal to the library. Goes after one release. */
  FACET_CHIP_COLLAPSE_AT,
  /** @deprecated Internal to the library. Goes after one release. */
  FACET_LOAD_ALL_HEAVY_BYTES,
  /** @deprecated Internal to the library. Goes after one release. */
  FACET_OPTION_BYTES,
  /** @deprecated Internal to the library. Goes after one release. */
  FACET_ROW_HEIGHT,
  /** @deprecated Internal to the library. Goes after one release. */
  FACET_SEARCH_THRESHOLD,
  /** @deprecated Internal to the library. Goes after one release. */
  FACET_VIRTUALIZE_THRESHOLD,
  /** @deprecated Internal to the library. Goes after one release. */
  isHeavyLoad,
  /** @deprecated Internal to the library. Goes after one release. */
  remainingOf,
  /** @deprecated Internal to the library. Goes after one release. */
  resolveMode,
  /** @deprecated Internal to the library. Goes after one release. */
  triState,
  /** @deprecated Internal to the library. Goes after one release. */
  useVirtualRows,
  /** @deprecated Internal to the library. Goes after one release. */
  weightOf,
  /** @deprecated Internal to the library. Goes after one release. */
  windowHeight,
} from './components/facet-filters'
export {
  /** @deprecated Internal to the library. Goes after one release. */
  activePreset,
  /** @deprecated Internal to the library. Goes after one release. */
  presetsOf,
  /** @deprecated Internal to the library. Goes after one release. */
  sameRange,
} from './components/filter-panel'
export {
  /** @deprecated Internal to the library. Goes after one release. */
  pageColumn,
  /** @deprecated Internal to the library. Goes after one release. */
  pageTitle,
  /** @deprecated Internal to the library. Goes after one release. */
  sectionTitle,
} from './components/page-header'
export {
  /** @deprecated Internal to the library. Goes after one release. */
  pieSlices,
} from './components/pie-chart'
export {
  /** @deprecated Internal to the library. Goes after one release. */
  MENU_STATUS_DOT,
} from './components/side-menu'
export {
  /** @deprecated Internal to the library. Goes after one release. */
  OVERLAY_LAYER_ATTR,
  /** @deprecated Internal to the library. Goes after one release. */
  TOOLTIP_LAYER_ATTR,
  /** @deprecated Internal to the library. Goes after one release. */
  overlayThemeClasses,
  /** @deprecated Internal to the library. Goes after one release. */
  resolveOverlayParent,
  /** @deprecated Internal to the library. Goes after one release. */
  useOverlayContainer,
} from './lib/overlay'
export {
  /** @deprecated Internal to the library. Goes after one release. */
  readJSON,
  /** @deprecated Internal to the library. Goes after one release. */
  readString,
  /** @deprecated Internal to the library. Goes after one release. */
  resolveStorage,
  /** @deprecated Internal to the library. Goes after one release. */
  write,
} from './lib/settings'
