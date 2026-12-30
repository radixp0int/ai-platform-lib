/**
 * Where focus goes when the bulk bar's Clear takes itself away: select all, or with no select
 * all (one row at a time, or a short page), the picked row's control or the first one. With no
 * row to pick, the table, which its caption names.
 */
export function focusSelection(root: HTMLElement | null) {
  const table = root?.querySelector('table')
  if (!table) return
  const control = ['[data-select-all]', '[data-select-row]:checked', '[data-select-row]']
    .map((selector) => table.querySelector<HTMLElement>(selector))
    .find(Boolean)
  if (control) return control.focus()
  table.tabIndex = -1
  table.focus()
}
