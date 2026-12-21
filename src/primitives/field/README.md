# Field

A control with its label, its notes and its counter, wired to each other. Put
one control inside a `Field`, say what the field is, and write no `id`, no
`htmlFor` and no `aria-describedby`.

```tsx
<Field label="Code name" description="2 to 8 letters or digits." error={errors.code}>
  <TextInput value={code} onChange={(e) => setCode(e.target.value)} maxLength={8} showCount />
</Field>
```

What the field takes care of:

- The label points at the control, so a click on it focuses the control.
- `description` and `error` are listed in the control's `aria-describedby`, and
  the counter's spoken line with them.
- `error` marks the whole row invalid: the label turns red, the control gets
  `aria-invalid` and its red border, and the message is announced.

## The props

| Prop          | What it does                                                                                           |
| ------------- | ------------------------------------------------------------------------------------------------------ |
| `label`       | The visible label.                                                                                     |
| `description` | Help under the control.                                                                                |
| `error`       | What is wrong. Empty or left out when the value is fine.                                               |
| `optional`    | "Optional" after the label. A string says it in other words.                                           |
| `info`        | An "i" beside the label that explains the field on hover, keyboard focus or a tap. One short sentence. |

`info` is supplementary. Anything a person must read to fill the field in
belongs in `description`, which is always on screen.

## Which control owns its label

| Control                            | Label comes from                                 |
| ---------------------------------- | ------------------------------------------------ |
| `TextInput`, `Textarea`, `Slider`  | the `Field` (or `aria-label` in a toolbar)       |
| `Select`                           | the `Field`. Leave its own `label` prop out here |
| `Checkbox`, `Switch`, `ChoiceCard` | the control itself, beside the box               |
| A group of radios or cards         | a `FieldSet` with a `FieldLegend`                |
| `DateField`                        | its own `label` prop, for now                    |

One control per `Field`. A control with a label of its own does not need one.

## A counter

`showCount` with `maxLength` on a `TextInput` or `Textarea` shows "12 / 80" at
the end of the notes' row. The browser stops typing at the limit. The figure
warns from nine tenths of the way, and counts the way `maxLength` does (an
emoji is two), so the two never disagree.

A screen reader is not told every key. The figure is hidden from it, and a
line such as "68 characters remaining" settles a second after typing stops. It
is also in the control's description, so it is read when the control is
reached. Pass `countLabel={(remaining, max) => '…'}` to reword or translate it.

Without a `Field` the control draws the counter under itself.

## A pattern

`pattern` on a `TextInput` or `Textarea` is a regular expression the whole
value must match. An empty value always passes (asking for one is `required`,
which a plain form checks and a `Wizard` does not), and an expression that is
not valid is ignored. `title` is what to say when it is not met.

An input is checked by the browser. A native textarea has no `pattern`, so the
`Textarea` checks it itself and reports through the platform's own validity
(`setCustomValidity`), which means `validity.valid`, `checkValidity()`, `:invalid`
and the `invalid` event treat the two controls alike.

A control is marked (`aria-invalid`) once the person has left it, or something
asked it to report. A half-typed value is not called wrong. After that it follows
the value live. A `Wizard` will not move on from a step, or finish, while a field
in it is unmet; see the wizard's README.

Inside a `Field`, the field also says what is wrong, as its error under the
control: the `title`, which you write as the message, or "Does not match the
requested format." when there is none.

```tsx
<Field label="Region code" description="Three letters, as on the shipping label.">
  <TextInput pattern="[A-Z]{3}" title="Use three capital letters, such as USA." />
</Field>
```

An `error` of yours, or a `FieldError` you composed, takes its place, so there
is never a second note, and the pattern's message comes back if yours is cleared
while the value is still wrong. A control given its own `aria-invalid` says
nothing. Without a `Field` the control only marks itself, and the words are the
page's.

Writing a control that takes a pattern: `usePattern` does the above for any text
element. Give it the props, put its `ref`, `onChange`, `onBlur` and `onInvalid` on
the element after the caller's own, pass its `invalid` to `useFieldControl` as
`aria-invalid` (the caller's own still wins), and its `message` as `problem` so a
`Field` can say it (only while the caller's `aria-invalid` is left alone).

## Composing the parts

For a layout of your own, put the parts inside a `Field`. They find each other
the same way:

```tsx
<Field>
  <div className="flex justify-between">
    <FieldLabel>Webhook URL</FieldLabel>
    <a href="/docs/webhooks">How webhooks work</a>
  </div>
  <TextInput />
  <FieldDescription>We send a POST when a run finishes.</FieldDescription>
  <FieldError>Enter a URL that starts with https://.</FieldError>
</Field>
```

A `FieldError` inside a `Field` marks it invalid, so there is no flag to set.

## Writing a control that takes part

A control a `Field` can label calls `useFieldControl` with its own `id`,
`aria-describedby` and `aria-invalid`, and uses what comes back in their place.
A prop passed explicitly always wins. With a limit, it also passes the count:

```tsx
function MyInput({ id, 'aria-describedby': describedBy, 'aria-invalid': invalid, ...rest }) {
  const control = useFieldControl({ id, 'aria-describedby': describedBy, 'aria-invalid': invalid })
  return (
    <input
      {...rest}
      id={control.id}
      aria-invalid={control['aria-invalid']}
      aria-describedby={control['aria-describedby']}
    />
  )
}
```

`tests/field-controls.test.ts` lists every primitive that draws a form control
and fails until each is either wired this way or left out with a reason, so a
new control cannot forget.
