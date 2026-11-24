// The chat's A2UI catalog: each component name an agent may send, drawn with a
// library primitive. An agent can only place what is listed here.
//
// Props follow the A2UI v1.0 basic catalog where this library has a match,
// simplified for the spike; check them against the catalog JSON before relying
// on them. DescriptionList, Notice and Pill are ours — the agent learns about
// them from CHAT_CATALOG_ID in the capabilities.

import { Fragment, type ReactNode } from 'react'
import { ChoicePickerEntry, DateTimeInputEntry, TextFieldEntry } from './inputs'
import { Button } from '../../../primitives/button'
import { Checkbox } from '../../../primitives/checkbox'
import { DescriptionList } from '../../../primitives/description-list'
import { Notice, type NoticeTone } from '../../../primitives/notice'
import { Pill, type PillTone } from '../../../primitives/pill'
import type { Catalog, CatalogEntryProps } from './types'

/** Our catalog: the v1.0 basic components we draw, plus our own. The id is
 *  ours to version — a breaking prop change means a v2. */
export const CHAT_CATALOG_ID = 'urn:ai-platform:a2ui:catalog:chat:v1'

const str = (v: unknown) => (v === undefined || v === null ? '' : String(v))

const JUSTIFY: Record<string, string> = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
  spaceBetween: 'justify-between',
}

const TEXT: Record<string, string> = {
  h1: 'text-xl font-bold tracking-tight text-ink-strong',
  h2: 'text-lg font-bold tracking-tight text-ink-strong',
  h3: 'text-base font-bold text-ink-strong',
  h4: 'text-sm font-bold text-ink-strong',
  h5: 'text-sm font-semibold text-ink',
  body: 'text-sm leading-relaxed text-ink',
  caption: 'text-xs text-ink-soft',
}

function children({ component, draw }: CatalogEntryProps): ReactNode {
  const list = Array.isArray(component.children) ? component.children : []
  return list.map((id) => <Fragment key={String(id)}>{draw(id)}</Fragment>)
}

/** The visible text of a component, for a button's receipt. */
function labelOf(p: CatalogEntryProps, id: unknown): string {
  const child = p.surface.components[String(id)]
  return child?.component === 'Text' ? str(p.read(child.text)) : ''
}

export const chatCatalog: Catalog = {
  // --- Layout (basic) ---
  Column: (p) => <div className="flex min-w-0 flex-col gap-3.5">{children(p)}</div>,
  Row: (p) => (
    <div
      className={`flex min-w-0 flex-wrap items-center gap-2 ${JUSTIFY[str(p.component.justify)] ?? ''}`}
    >
      {children(p)}
    </div>
  ),
  Card: (p) => (
    <div className="rounded-surface border border-line bg-panel-solid p-4 text-ink shadow-sm shadow-(color:--shadow-soft) sm:p-5">
      {p.draw(p.component.child)}
    </div>
  ),
  Divider: () => <hr className="my-0.5 border-0 border-t border-line" />,

  // --- Content (basic) ---
  Text: (p) => {
    const variant = str(p.component.variant) || 'body'
    const Tag = variant.startsWith('h') ? (variant as 'h3') : 'p'
    return (
      <Tag className={`m-0 whitespace-pre-wrap ${TEXT[variant] ?? TEXT.body}`}>
        {str(p.read(p.component.text))}
      </Tag>
    )
  },
  Image: (p) => (
    <img
      src={str(p.read(p.component.url))}
      alt={str(p.read(p.component.alt))}
      className="max-w-full rounded-control"
    />
  ),

  // --- Inputs (basic) ---
  Button: (p) => {
    const { component: c } = p
    const label = labelOf(p, c.child)
    return (
      <Button
        type="button"
        variant={c.variant === 'primary' ? 'primary' : 'secondary'}
        disabled={p.locked}
        onClick={() => p.press(c, label)}
      >
        {/* The label as plain text, so it takes the button's own colour. */}
        {label || p.draw(c.child)}
      </Button>
    )
  },
  TextField: (p) => <TextFieldEntry {...p} />,
  CheckBox: (p) => (
    <Checkbox
      label={str(p.read(p.component.label))}
      checked={p.read(p.component.value) === true}
      disabled={p.locked}
      onChange={(e) => p.write(p.component.value, e.target.checked)}
    />
  ),
  ChoicePicker: (p) => <ChoicePickerEntry {...p} />,
  DateTimeInput: (p) => <DateTimeInputEntry {...p} />,

  // --- Ours ---
  DescriptionList: (p) => {
    const items = (Array.isArray(p.component.items) ? p.component.items : []) as {
      label: string
      value: unknown
    }[]
    return <DescriptionList rows={items.map((it) => [it.label, str(p.read(it.value))] as const)} />
  },
  Notice: (p) => (
    <Notice tone={(str(p.component.tone) || 'info') as NoticeTone}>
      {str(p.read(p.component.text))}
    </Notice>
  ),
  Pill: (p) => (
    <Pill tone={(str(p.component.tone) || 'neutral') as PillTone} size="sm">
      {str(p.read(p.component.text))}
    </Pill>
  ),
}
