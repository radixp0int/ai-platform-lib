/**
 * Keyboard-shortcut labels, platform-aware.
 *
 * Apple's modifier glyphs (⌘ ⌥ ⌫ ↵) are how Mac software has always shown
 * shortcuts, and every Mac system font carries them. Windows and Linux have
 * no equivalent convention — there is no Option key for ⌥ to stand in for,
 * Backspace isn't drawn as a glyph in Windows menus, and a symbol a system
 * font lacks renders as a tofu box instead of silently falling back. So
 * everywhere but Apple hardware, a label spells the key out: Ctrl+Enter,
 * Alt+↑, Backspace — the convention those platforms' own apps use.
 *
 * (`aria-keyshortcuts` values are unaffected: that attribute takes token
 * names like "Alt Enter" regardless of platform or display label.)
 */
const isApplePlatform =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)

/** Key names for shortcut hints, as this platform writes them: ⌘ and ↵ on Apple hardware, words elsewhere. */
export const keyLabels = {
  /** Prefix for a Cmd/Ctrl combo: `${mod}${enter}` → "⌘↵" or "Ctrl+Enter". */
  mod: isApplePlatform ? '⌘' : 'Ctrl+',
  /** Prefix for an Option/Alt combo: `${alt}↑` → "⌥↑" or "Alt+↑". */
  alt: isApplePlatform ? '⌥' : 'Alt+',
  enter: isApplePlatform ? '↵' : 'Enter',
  backspace: isApplePlatform ? '⌫' : 'Backspace',
} as const

/** A shortcut read by `parseShortcut`: one key, and the modifiers held with it. */
export type ParsedShortcut = {
  /** The key, as `KeyboardEvent.key` names it: `k`, `/`, `Enter`. */
  key: string
  /** The platform's command key: ⌘ on Apple hardware, Ctrl elsewhere. Either is accepted. */
  mod: boolean
  ctrl: boolean
  alt: boolean
  shift: boolean
}

const MODIFIERS: Record<string, 'mod' | 'ctrl' | 'alt' | 'shift'> = {
  mod: 'mod',
  cmd: 'mod',
  ctrl: 'ctrl',
  control: 'ctrl',
  alt: 'alt',
  option: 'alt',
  shift: 'shift',
}

/**
 * Reads a shortcut written as modifiers and a key joined by `+`: `mod+k` (⌘K on
 * a Mac, Ctrl+K elsewhere), `/`, `ctrl+shift+p`, `alt+n`. `mod` is the
 * platform's command key; `ctrl`, `alt` (or `option`) and `shift` are those
 * keys everywhere.
 *
 * A lone letter or digit means `mod+` it, which is what `shortcut="k"` has
 * always meant: a bare letter would fire while someone is typing. Any other
 * single key, such as `/`, is pressed on its own. Returns `null` for anything
 * it cannot read.
 */
export function parseShortcut(spec: string): ParsedShortcut | null {
  const parts = spec.split('+').map((part) => part.trim())
  const key = parts.pop()
  if (!key || parts.some((part) => !MODIFIERS[part.toLowerCase()])) return null
  const held = new Set(parts.map((part) => MODIFIERS[part.toLowerCase()]))
  return {
    key,
    mod: held.has('mod') || (held.size === 0 && /^[a-z0-9]$/i.test(key)),
    ctrl: held.has('ctrl'),
    alt: held.has('alt'),
    shift: held.has('shift'),
  }
}

/** Where a key pressed on its own is typing, not a shortcut. */
const typingIn = (target: EventTarget | null) =>
  target instanceof Element &&
  target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])') !==
    null

/**
 * Whether a key press is the shortcut. `mod` accepts ⌘ or Ctrl, so a Mac
 * keyboard on Windows (or the other way round) still works. A shortcut with no
 * modifier, such as `/`, is ignored while focus is in a field, so the key can
 * still be typed there. Shift is only checked when the shortcut asks for it:
 * on some layouts `/` itself needs Shift.
 */
export function matchesShortcut(event: KeyboardEvent, shortcut: ParsedShortcut): boolean {
  if (event.key.toLowerCase() !== shortcut.key.toLowerCase()) return false
  const command = event.metaKey || event.ctrlKey
  if (shortcut.mod ? !command : shortcut.ctrl ? !event.ctrlKey : command) return false
  if (event.altKey !== shortcut.alt) return false
  if (shortcut.shift && !event.shiftKey) return false
  const bare = !shortcut.mod && !shortcut.ctrl && !shortcut.alt
  return !(bare && typingIn(event.target))
}

const keyName = (key: string) => (key.length === 1 ? key.toUpperCase() : key)

/**
 * The shortcut as a badge says it, for this platform: `mod+k` is "⌘K" on Apple
 * hardware and "Ctrl+K" on Windows and Linux; `/` is "/" everywhere. Pass
 * `apple` to draw it for a given platform rather than the one in use.
 */
export function shortcutLabel(spec: string, apple = isApplePlatform): string {
  const shortcut = parseShortcut(spec)
  if (!shortcut) return ''
  const key = keyName(shortcut.key)
  if (apple) {
    // Apple's order: Control, Option, Shift, Command.
    return [
      shortcut.ctrl && '⌃',
      shortcut.alt && '⌥',
      shortcut.shift && '⇧',
      shortcut.mod && '⌘',
      key,
    ]
      .filter(Boolean)
      .join('')
  }
  return [
    (shortcut.mod || shortcut.ctrl) && 'Ctrl',
    shortcut.alt && 'Alt',
    shortcut.shift && 'Shift',
    key,
  ]
    .filter(Boolean)
    .join('+')
}

/**
 * The shortcut as `aria-keyshortcuts` takes it. `mod` is offered both ways,
 * "Control+K Meta+K", since either key works.
 */
export function shortcutAria(spec: string): string {
  const shortcut = parseShortcut(spec)
  if (!shortcut) return ''
  const rest = [shortcut.alt && 'Alt', shortcut.shift && 'Shift', keyName(shortcut.key)].filter(
    Boolean,
  ) as string[]
  if (shortcut.mod) return `${['Control', ...rest].join('+')} ${['Meta', ...rest].join('+')}`
  return (shortcut.ctrl ? ['Control', ...rest] : rest).join('+')
}
