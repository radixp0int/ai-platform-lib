// ai-platform-lib — the generic tiers: primitives, components, hooks and the
// settings plumbing. Nothing here knows about chat or workflows, and nothing
// here may import from either; they build on this, never the reverse. Their
// own entry points are `ai-platform-lib/chat` and `ai-platform-lib/workflows`.
//
// A module listed name by name also shares things with the library's own
// parts, which apps do not get: add a new public export to its list here.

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
export { RadioGroup, RadioGroupItem } from './primitives/radio-group'
export type {
  RadioGroupItemProps,
  RadioGroupOrientation,
  RadioGroupProps,
} from './primitives/radio-group'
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
export {
  ChartEmpty,
  ChartKey,
  ChartLive,
  OTHER_COLOR,
  SERIES_COLORS,
  Swatch,
  TipRow,
  TipTitle,
  chartTooltipClass,
  seriesColor,
} from './components/chart-kit'
export type {
  BoxSize,
  ChartEmptyProps,
  ChartHeight,
  ChartKeyItem,
  ChartKeyProps,
  Dash,
  GapMaskProps,
  LabelProbeProps,
  SwatchProps,
  SwatchShape,
  TipRowProps,
} from './components/chart-kit'
export * from './components/code-editor'
export * from './components/collapsible-panel'
export * from './components/column-chart'
export * from './components/data-grid'
export {
  BulkBar,
  DEFAULT_TABLE_LABELS,
  DataTable,
  DataTableView,
  EmptyRow,
  ROW_TONE_EDGE,
  SkeletonRows,
  StateMessage,
  StateRow,
  isColumnSortable,
  sortRows,
  toSortParam,
} from './components/data-table'
export type {
  Column,
  ColumnAlign,
  DataTableLabels,
  DataTablePagination,
  DataTableProps,
  PerRow,
  RowAction,
  RowTone,
  SortType,
} from './components/data-table'
export { DiffViewer } from './components/diff-viewer'
export type {
  AlignedRow,
  DiffBlock,
  DiffEditable,
  DiffOp,
  DiffView,
  DiffViewerLabels,
  DiffViewerProps,
} from './components/diff-viewer'
export * from './components/document-preview'
export {
  ActiveFacetChips,
  AddFacetRow,
  FACET_DENSITY,
  FACET_NULL_VALUE,
  FACET_PAGE_SIZE,
  FACET_SELECT_ALL_CAP,
  FacetFilters,
  FacetGroupSection,
  FacetRow,
  LoadControls,
  toRows,
} from './components/facet-filters'
export type {
  ActiveFacetChipsProps,
  AddFacetRowProps,
  CustomFacet,
  FacetDensity,
  FacetDensitySpec,
  FacetFiltersLabels,
  FacetFiltersProps,
  FacetGroup,
  FacetGroupMode,
  FacetGroupSectionProps,
  FacetQuery,
  FacetRowModel,
  FacetRowProps,
  FacetScope,
  FacetSelection,
  FacetValue,
  LoadControlsProps,
} from './components/facet-filters'
export { FilterPanel, hasRange } from './components/filter-panel'
export type {
  BooleanFilterField,
  DateFilterField,
  DateRangeFilterField,
  FilterField,
  FilterOption,
  FilterPanelLabels,
  FilterPanelProps,
  OptionsFilterField,
  StringFilterField,
} from './components/filter-panel'
export * from './components/footer'
export * from './components/grid-card'
export * from './components/heatmap'
export * from './components/histogram'
export * from './components/line-chart'
export * from './components/load-error'
export * from './components/load-more'
export * from './components/mermaid-block'
export * from './components/omnibox'
export { PageBand, PageHeader } from './components/page-header'
export type {
  PageBandDetails,
  PageBandProps,
  PageBandStat,
  PageHeaderProps,
} from './components/page-header'
export * from './components/page-section'
export * from './components/pagination'
export * from './components/paging'
export * from './components/panel'
export { MAX_SLICES, PieChart } from './components/pie-chart'
export type { DrawnSlice, PieChartLabels, PieChartProps, PieSlice } from './components/pie-chart'
export * from './components/pinned-pages'
export * from './components/platform-banner'
export * from './components/range-picker'
export * from './components/record-list'
export * from './components/refresh-button'
export * from './components/resizable-column'
export * from './components/scatter-chart'
export * from './components/section-card'
export * from './components/session-screens'
export * from './components/settings'
export * from './components/side-dialog'
export {
  InSideMenu,
  MenuPanelLabel,
  MenuPanelRow,
  MenuPanelSearch,
  SideMenu,
  SideMenuSlotProvider,
  flattenMenu,
  matchDestination,
  parentOf,
  useSideMenuHeadingShown,
} from './components/side-menu'
export type {
  InSideMenuProps,
  MenuDestination,
  MenuPanelRowProps,
  MenuPanelSearchProps,
  MenuSection,
  MenuStatus,
  SideMenuAction,
  SideMenuFootLink,
  SideMenuPanel,
  SideMenuPlace,
  SideMenuProps,
} from './components/side-menu'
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
export {
  CONTENT_WIDTHS,
  CONTENT_WIDTH_KEY,
  CONVERSATION_MAP_STYLES,
  CONVERSATION_MAP_STYLE_KEY,
  QUEUE_STYLES,
  QUEUE_STYLE_KEY,
  SHIPPED_HIGHLIGHTS,
  SHIPPED_PALETTES,
  THEME_MODES,
  useContentWidth,
  useFeatureFlags,
  usePaletteClass,
  useStoredChoice,
  useThemeMode,
} from './lib/settings'
export type {
  ContentWidth,
  ContentWidthValue,
  ConversationMapStyle,
  FeatureCatalogue,
  FeatureDescriptor,
  FeatureFlags,
  FeatureFlagsValue,
  FeatureSection,
  HighlightOption,
  PaletteOption,
  QueueStyle,
  StorageLike,
  ThemeMode,
  ThemeModeValue,
  UseContentWidthOptions,
  UseFeatureFlagsOptions,
  UseStoredChoiceOptions,
  UseThemeModeOptions,
} from './lib/settings'

// Overlay stacking, sizing, key names
export * from './lib/keyLabels'
export { OVERLAY_ROOT_ATTR, OverlayContainerProvider } from './lib/overlay'
export type { OverlayContainer } from './lib/overlay'
export * from './lib/uiSize'
