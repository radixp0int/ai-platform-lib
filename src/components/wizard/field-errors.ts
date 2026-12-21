/**
 * Throw this from a step's `validate` to say which fields are wrong. The step reads the
 * messages from `errors` (keyed by the names you chose) and marks each field itself, with
 * `Field`, `aria-invalid` and `FieldError`. The `message` heads the step like any other
 * error, and the wizard moves focus to the first field that is marked.
 *
 * Fields belong to the step in view, so use it in a step's own `validate`. The final
 * `validate` is the safety net for steps jumped over, where nothing could be marked:
 * throw a plain `Error` from there.
 */
export class WizardFieldErrors extends Error {
  readonly fields: Readonly<Record<string, string>>

  constructor(
    fields: Readonly<Record<string, string>>,
    message = 'Fix what is marked below to continue.',
  ) {
    super(message)
    this.name = 'WizardFieldErrors'
    this.fields = fields
  }
}
