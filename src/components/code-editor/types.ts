import type { ReactNode, Ref } from 'react'
import type { EditorLabels } from './labels'
import type { EditorOptions } from './editor-options'

export type CodeLanguage = 'json' | 'yaml' | 'csv' | 'html' | 'text'

export type CodeTokenKind =
  | 'key'
  | 'string'
  | 'number'
  | 'literal'
  | 'punctuation'
  | 'comment'
  | 'invalid'
  | 'plain'
  | 'space'

export type CodeToken = { kind: CodeTokenKind; text: string }

/** One problem, 1-based like every editor's status bar. */
export type CodeDiagnostic = {
  line: number
  column: number
  message: string
}

export type CodeEditorHandle = {
  /** Validate the latest controlled value and focus the editor when it is invalid. */
  checkValid: () => boolean
  focus: () => void
}

export type CodeEditorProps = {
  /** Wording of the toolbar, search and messages. Any left out keeps the library's. */
  labels?: Partial<EditorLabels>
  /** The find button and search bar. Defaults to `true`. */
  showFind?: boolean
  /** The editor's options control. Defaults to `true`. */
  showOptions?: boolean
  /** Controlled text, matching Monaco's editor contract. */
  value?: string
  /** Initial text for an uncontrolled editor. Ignored when `value` is provided. */
  defaultValue?: string
  /** Called after an edit in either controlled or uncontrolled mode. */
  onValueChange?: (value: string) => void
  /**
   * The old name of `onValueChange`.
   * @deprecated Renamed to `onValueChange`. Goes after one release.
   */
  onChange?: (value: string) => void
  /** Controlled language. */
  language?: CodeLanguage
  /** Initial language used when `language` is not provided. */
  defaultLanguage?: CodeLanguage
  /** The textarea's accessible name. Required — see `Select`. */
  label: string
  /** Prevents focus and editing while preserving the rendered code. */
  disabled?: boolean
  /** Text can be focused and selected but not edited. */
  readOnly?: boolean
  /**
   * `true` (the default) runs the built-in check for the language: JSON.parse
   * for JSON, tabs and unclosed quotes for YAML, CSV quoting rules, and nothing
   * for plain text.
   * Pass a function to replace it, `false` to turn it off.
   */
  validate?: boolean | ((value: string) => CodeDiagnostic | null)
  /** Called whenever the diagnostic changes, so a form can block a save. */
  onDiagnosticChange?: (diagnostic: CodeDiagnostic | null) => void
  /** Called only when an explicit `ref.checkValid()` attempt fails. */
  onInvalid?: (diagnostic: CodeDiagnostic) => void
  /** Spaces per indent step — what Tab inserts and what the guides are spaced by. */
  tabSize?: number
  /** Header content on the left — usually a file name. No header without it or `actions`. */
  title?: ReactNode
  /** Header content on the right — Format, Copy. */
  actions?: ReactNode
  /** Monaco-style display options. Each setting can also be changed from the built-in menu. */
  options?: EditorOptions
  /** On the outer box. Give it a height; the code scrolls inside it. */
  className?: string
  id?: string
  ref?: Ref<CodeEditorHandle>
}
