import { describe, expect, it } from 'vitest'
import { matchesShortcut, parseShortcut, shortcutAria, shortcutLabel } from './keyLabels'

/** Fires a key press at `target` and reports whether `spec` matched it there. */
function press(spec: string, init: KeyboardEventInit, target: Element = document.body) {
  const shortcut = parseShortcut(spec)!
  let matched = false
  const listen = (e: Event) => (matched = matchesShortcut(e as KeyboardEvent, shortcut))
  document.addEventListener('keydown', listen)
  target.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, ...init }))
  document.removeEventListener('keydown', listen)
  return matched
}

describe('parseShortcut', () => {
  it('reads modifiers and a key joined by +', () => {
    expect(parseShortcut('mod+k')).toEqual({
      key: 'k',
      mod: true,
      ctrl: false,
      alt: false,
      shift: false,
    })
    expect(parseShortcut('Ctrl+Shift+P')).toEqual({
      key: 'P',
      mod: false,
      ctrl: true,
      alt: false,
      shift: true,
    })
    expect(parseShortcut('option+n')).toMatchObject({ key: 'n', alt: true, mod: false })
    expect(parseShortcut('cmd+k')).toMatchObject({ mod: true })
  })

  it('reads a lone letter as ⌘ or Ctrl with it, as shortcut="k" always meant', () => {
    expect(parseShortcut('k')).toMatchObject({ key: 'k', mod: true })
  })

  it('reads any other single key as pressed on its own', () => {
    expect(parseShortcut('/')).toEqual({
      key: '/',
      mod: false,
      ctrl: false,
      alt: false,
      shift: false,
    })
  })

  it('refuses what it cannot read', () => {
    expect(parseShortcut('')).toBeNull()
    expect(parseShortcut('mod+')).toBeNull()
    expect(parseShortcut('hyper+k')).toBeNull()
  })
})

describe('shortcutLabel', () => {
  it('says ⌘ on Apple hardware and spells Ctrl out everywhere else', () => {
    expect(shortcutLabel('mod+k', true)).toBe('⌘K')
    expect(shortcutLabel('mod+k', false)).toBe('Ctrl+K')
  })

  it('keeps Apple’s modifier order, and joins with + elsewhere', () => {
    expect(shortcutLabel('ctrl+shift+p', true)).toBe('⌃⇧P')
    expect(shortcutLabel('ctrl+shift+p', false)).toBe('Ctrl+Shift+P')
    expect(shortcutLabel('alt+n', true)).toBe('⌥N')
    expect(shortcutLabel('alt+n', false)).toBe('Alt+N')
  })

  it('draws a key pressed on its own as itself, and nothing for what it cannot read', () => {
    expect(shortcutLabel('/', true)).toBe('/')
    expect(shortcutLabel('/', false)).toBe('/')
    expect(shortcutLabel('hyper+k', false)).toBe('')
  })

  it('uses the platform in use when not told', () => {
    // jsdom reports no platform, which reads as not Apple.
    expect(shortcutLabel('mod+k')).toBe('Ctrl+K')
  })
})

describe('shortcutAria', () => {
  it('offers both command keys for mod, and names keys as aria-keyshortcuts does', () => {
    expect(shortcutAria('mod+k')).toBe('Control+K Meta+K')
    expect(shortcutAria('ctrl+shift+p')).toBe('Control+Shift+P')
    expect(shortcutAria('alt+n')).toBe('Alt+N')
    expect(shortcutAria('/')).toBe('/')
    expect(shortcutAria('hyper+k')).toBe('')
  })
})

describe('matchesShortcut', () => {
  it('takes ⌘ or Ctrl for mod, and nothing else', () => {
    expect(press('mod+k', { key: 'k', ctrlKey: true })).toBe(true)
    expect(press('mod+k', { key: 'K', metaKey: true })).toBe(true)
    expect(press('mod+k', { key: 'k' })).toBe(false)
    expect(press('mod+k', { key: 'k', ctrlKey: true, altKey: true })).toBe(false)
    expect(press('mod+k', { key: 'j', ctrlKey: true })).toBe(false)
  })

  it('holds a spelled-out modifier to that key', () => {
    expect(press('ctrl+k', { key: 'k', ctrlKey: true })).toBe(true)
    expect(press('ctrl+k', { key: 'k', metaKey: true })).toBe(false)
    expect(press('ctrl+shift+p', { key: 'P', ctrlKey: true, shiftKey: true })).toBe(true)
    expect(press('ctrl+shift+p', { key: 'p', ctrlKey: true })).toBe(false)
  })

  it('takes a slash on its own, with Shift where the layout needs it, but not with ⌘ or Ctrl', () => {
    expect(press('/', { key: '/' })).toBe(true)
    expect(press('/', { key: '/', shiftKey: true })).toBe(true)
    expect(press('/', { key: '/', ctrlKey: true })).toBe(false)
  })

  it('leaves a key pressed on its own to whatever field is being typed in', () => {
    const field = document.createElement('input')
    const area = document.createElement('textarea')
    const editor = document.createElement('div')
    editor.setAttribute('contenteditable', 'true')
    const button = document.createElement('button')
    document.body.append(field, area, editor, button)
    expect(press('/', { key: '/' }, field)).toBe(false)
    expect(press('/', { key: '/' }, area)).toBe(false)
    expect(press('/', { key: '/' }, editor)).toBe(false)
    expect(press('/', { key: '/' }, button)).toBe(true)
    // A shortcut with ⌘ or Ctrl still works from inside a field.
    expect(press('mod+k', { key: 'k', ctrlKey: true }, field)).toBe(true)
    field.remove()
    area.remove()
    editor.remove()
    button.remove()
  })
})
