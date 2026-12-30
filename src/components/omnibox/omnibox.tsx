import { useEffect, useId, useRef, useState } from 'react'
import { focusBoxInput } from '../../lib/focusBoxInput'
import { matchesShortcut, parseShortcut, shortcutAria } from '../../lib/keyLabels'
import { SearchIcon, XIcon } from '../../primitives/icons'
import type { OmniboxProps, OmniboxSuggestion } from './types'
import { SectionLabel } from '../../primitives/section-label'
import { useOutsidePress } from '../../hooks/useOutsidePress'

const hintsFor = (removes: boolean) => (
  <>
    <span>
      <kbd className="font-bold text-ink">↑↓</kbd> move
    </span>
    <span>
      <kbd className="font-bold text-ink">↵</kbd> apply
    </span>
    {removes && (
      <span>
        <kbd className="font-bold text-ink">⌫</kbd> remove last chip
      </span>
    )}
  </>
)

/**
 * One field that both searches and filters.
 *
 * The active filters live *inside* the border as chips, so the control reads
 * as one idea rather than a search box that happens to have a filter bar
 * stuck under it. Typing offers two things at once: the free-text search
 * across every field, and the same text narrowed to one field — which is the
 * whole point, because "search for cres" and "name contains cres" are
 * different questions that every other filter UI makes you decide between
 * before you start typing.
 *
 * Each suggestion names the query parameter it produces. That is what makes
 * the control learnable instead of magic: after a few uses you know what
 * `?search=` does differently from `name__icontains`, and the ones who never
 * look have lost nothing.
 *
 * Chips wrap onto further lines rather than running off the edge, so a long
 * list of filters grows the field instead of hiding some of them.
 *
 * Inert about data — it never filters anything. `groups` are supplied by the
 * host, already matched against `value`, and `onSelect` is the host's.
 */
const TONES = {
  default: {
    field:
      'min-h-[42px] rounded-surface border-line bg-panel-solid px-3 py-1.5 focus-within:border-accent focus-within:ring-3 focus-within:ring-accent/20',
    icon: 16,
    glyph: 'text-ink-soft',
    input: 'text-sm text-ink placeholder:text-ink-soft',
  },
  // On the navy band, in both modes: literal whites and the brand ramp.
  inverse: {
    field:
      'min-h-[54px] rounded-xl border-white/24 bg-white/8 pr-2.5 pl-[18px] focus-within:border-brand-200 focus-within:bg-white/12 focus-within:ring-4 focus-within:ring-brand-200/20',
    icon: 20,
    glyph: 'text-brand-200',
    input: 'text-base text-white placeholder:text-brand-200',
  },
}

/** A search box with a menu of grouped destinations under it. The host does the matching; this
 * draws the results and reports the choice. */
export function Omnibox({
  label,
  value,
  onValueChange,
  placeholder,
  autoFocus,
  menuPlacement = 'overlay',
  chips = [],
  chipsHidden = false,
  groups = [],
  onRemoveLast,
  suffix,
  quick,
  shortcut,
  onMenuChange,
  // Chips shown elsewhere are not ones to delete from here.
  hints = hintsFor(!chipsHidden),
  tone = 'default',
  className = '',
}: OmniboxProps) {
  const look = TONES[tone]
  const baseId = useId()
  const wrapRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const quickRef = useRef<HTMLDivElement>(null)
  // Escape inside the quick picks hands focus back to the field. The field
  // opens its menu on focus, so that one focus must not open it again.
  const skipOpen = useRef(false)
  const [open, setOpen] = useState(false)
  const [highlight, setActive] = useState(0)

  const flat: OmniboxSuggestion[] = groups.flatMap((g) => g.items)
  const showQuick = open && quick != null && value === '' && flat.length === 0
  const showMenu = open && (flat.length > 0 || showQuick)
  const menuPosition =
    menuPlacement === 'inline' ? 'mt-1.5' : 'absolute top-[calc(100%+6px)] left-0 z-30'

  useEffect(() => {
    if (!autoFocus) return
    // A popover can mount hidden while it measures its anchor. Focus after
    // that layout pass, when the field is visible and can accept focus.
    const frame = requestAnimationFrame(() => inputRef.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [autoFocus])

  // Clamp rather than reset: the list reflows on every keystroke, and snapping
  // the highlight back to the top each time makes arrowing down impossible.
  const active = Math.min(highlight, Math.max(0, flat.length - 1))
  // Where each group's first item sits in `flat`, for the ids and the highlight.
  const starts = groups.map((_, gi) => groups.slice(0, gi).reduce((n, g) => n + g.items.length, 0))

  // Pointer-down, not click: a click on a suggestion would otherwise blur the
  // input and close the menu before the selection landed.
  useOutsidePress(
    open,
    () => [wrapRef.current],
    () => setOpen(false),
  )

  useEffect(() => {
    onMenuChange?.(showMenu)
  }, [showMenu, onMenuChange])

  useEffect(() => {
    const keys = shortcut ? parseShortcut(shortcut) : null
    if (!keys) return
    const onKey = (e: KeyboardEvent) => {
      if (matchesShortcut(e, keys)) {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [shortcut])

  // A choice is done: the menu closes, and a click on the field opens it again.
  const choose = (s: OmniboxSuggestion) => {
    s.onSelect()
    setActive(0)
    setOpen(false)
  }

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' && showQuick) {
      e.preventDefault()
      quickRef.current?.querySelector<HTMLElement>('button:not(:disabled)')?.focus()
      return
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      if (!showMenu) return setOpen(true)
      e.preventDefault()
      setActive(
        e.key === 'ArrowDown'
          ? (active + 1) % flat.length
          : (active - 1 + flat.length) % flat.length,
      )
      return
    }
    if (e.key === 'Enter' && showMenu && flat[active]) {
      e.preventDefault()
      choose(flat[active])
      return
    }
    if (e.key === 'Escape' && open) {
      // Claim the press only for a list laid over the page: a popover around the field skips
      // a claimed one. With no list, or one inline in the host's panel, the host gets it too.
      if (showMenu && menuPlacement === 'overlay') e.preventDefault()
      setOpen(false)
      return
    }
    if (e.key === 'Backspace' && value === '' && chips.length > 0) {
      onRemoveLast?.()
    }
  }

  // Arrows walk the quick picks in reading order; Up from the first goes back to the field.
  const onQuickKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      setOpen(false)
      skipOpen.current = true
      inputRef.current?.focus()
      return
    }
    const forward = e.key === 'ArrowDown' || e.key === 'ArrowRight'
    if (!forward && e.key !== 'ArrowUp' && e.key !== 'ArrowLeft') return
    const buttons = [...e.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled)')]
    const at = buttons.indexOf(e.target as HTMLElement)
    if (at === -1) return
    e.preventDefault()
    if (!forward && at === 0) {
      skipOpen.current = true
      inputRef.current?.focus()
      return
    }
    buttons[forward ? Math.min(buttons.length - 1, at + 1) : at - 1]?.focus()
  }

  return (
    <div
      ref={wrapRef}
      // Focus moving on, as by Tab, closes the menu. With nowhere named it stays: a press
      // on the menu's own padding blurs the field, and `useOutsidePress` has the rest.
      onBlur={(e) => {
        const next = e.relatedTarget
        if (next && !e.currentTarget.contains(next)) setOpen(false)
      }}
      className={['relative min-w-0', className].filter(Boolean).join(' ')}
    >
      <label htmlFor={`${baseId}-input`} className="sr-only">
        {label}
      </label>

      <div
        data-tone={tone}
        data-omnibox-field=""
        // A press on the border's padding, the icon or a chip goes to the input, and opens
        // the menu as a press in the input does.
        onMouseDown={(e) => {
          if (focusBoxInput(e)) setOpen(true)
        }}
        className={`relative flex min-w-0 cursor-text flex-wrap items-center gap-x-2 gap-y-1.5 border transition ${look.field}`}
      >
        <SearchIcon width={look.icon} height={look.icon} className={`shrink-0 ${look.glyph}`} />

        {chips.map((chip) => (
          <span
            key={chip.id}
            title={chip.title}
            data-omnibox-chip=""
            // Hidden chips take no room but keep their size, for a host measuring them.
            className={`inline-flex max-w-full min-w-0 items-center gap-1 rounded-control bg-chip py-0.5 pr-1 pl-2 text-ui-xs font-bold text-chip-fg ${chipsHidden ? 'invisible absolute top-0 left-0 w-max' : ''}`}
          >
            {chip.prefix && <span className="shrink-0 font-semibold">{chip.prefix}</span>}
            <span className="min-w-0 truncate">{chip.label}</span>
            {chip.onRemove && (
              <button
                type="button"
                onClick={chip.onRemove}
                aria-label={
                  chip.removeLabel ??
                  `Remove ${chip.prefix ?? ''}${typeof chip.label === 'string' ? chip.label : 'filter'}`
                }
                className="inline-grid size-[18px] shrink-0 place-items-center rounded transition hover:bg-chip-hover"
              >
                <XIcon width={10} height={10} />
              </button>
            )}
          </span>
        ))}

        <input
          ref={inputRef}
          id={`${baseId}-input`}
          type="text"
          role="combobox"
          aria-expanded={showMenu}
          aria-controls={`${baseId}-list`}
          aria-activedescendant={showMenu && !showQuick ? `${baseId}-opt-${active}` : undefined}
          aria-autocomplete="list"
          aria-keyshortcuts={(shortcut && shortcutAria(shortcut)) || undefined}
          autoComplete="off"
          autoFocus={autoFocus}
          value={value}
          placeholder={placeholder}
          onChange={(e) => {
            onValueChange(e.target.value)
            setOpen(true)
          }}
          onFocus={() => {
            if (skipOpen.current) {
              skipOpen.current = false
              return
            }
            setOpen(true)
          }}
          // A click on a field that already has focus fires no focus event, so after the menu
          // was dismissed it is the only way back besides typing.
          onClick={() => setOpen(true)}
          onKeyDown={onKeyDown}
          className={`min-w-24 basis-24 grow bg-transparent py-0.5 outline-none ${look.input}`}
        />

        {suffix && (
          <span data-omnibox-suffix="" className="ml-auto flex shrink-0 items-center">
            {suffix}
          </span>
        )}
      </div>

      {showQuick && (
        <div
          id={`${baseId}-list`}
          ref={quickRef}
          role="group"
          aria-label={label}
          onKeyDown={onQuickKeyDown}
          // Clicking a pick must not take focus from the field, or the menu closes under it.
          onPointerDown={(e) => e.preventDefault()}
          className={`${menuPosition} w-full rounded-surface border border-line bg-panel-solid p-2 shadow-[0_12px_32px_var(--shadow-raised)]`}
        >
          {typeof quick === 'function' ? quick({ close: () => setOpen(false) }) : quick}
        </div>
      )}

      {showMenu && !showQuick && (
        <div
          id={`${baseId}-list`}
          role="listbox"
          aria-label={label}
          className={`${menuPosition} w-full overflow-hidden rounded-surface border border-line bg-panel-solid p-2 shadow-[0_12px_32px_var(--shadow-raised)]`}
        >
          {groups.map((g, gi) => (
            <div key={g.id} className="flex flex-col">
              <SectionLabel size="sm" className="px-2.5 pt-2 pb-1.5">
                {g.label}
              </SectionLabel>
              {g.items.map((item, ii) => {
                const i = starts[gi] + ii
                return (
                  <button
                    key={item.id}
                    id={`${baseId}-opt-${i}`}
                    type="button"
                    role="option"
                    aria-selected={i === active}
                    onPointerDown={(e) => e.preventDefault()}
                    onPointerEnter={() => setActive(i)}
                    onClick={() => choose(item)}
                    className={[
                      'flex w-full items-center gap-2.5 rounded-control px-2.5 py-2 text-left transition',
                      i === active ? 'bg-chip' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    {item.icon && (
                      <span className="inline-grid size-[22px] shrink-0 place-items-center rounded-control bg-chip text-2xs font-extrabold text-chip-fg">
                        {item.icon}
                      </span>
                    )}
                    <span className="grow truncate text-ui text-ink">{item.label}</span>
                    {item.hint && (
                      <span className="shrink-0 text-label font-semibold text-ink-soft">
                        {item.hint}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          ))}

          {hints && (
            <div className="mt-1.5 flex items-center gap-3.5 border-t border-line px-2.5 pt-2 pb-1 text-label text-ink-soft">
              {hints}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
