import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, userEvent, within } from 'storybook/test'
import { Button } from '../button'
import { RadioGroup, RadioGroupItem } from '../radio-group'
import { Select } from '../select'
import { Slider } from '../slider'
import { TextInput } from '../text-input'
import { Textarea } from '../textarea'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from './field'

const meta = {
  title: 'Primitives/Field',
  component: Field,
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Give `Field` a `label`, and a `description`, an `error`, `optional` or `info` as needed, and put one control inside it. The label, the notes and the control are wired to each other: there is no `id`, `htmlFor` or `aria-describedby` to write, and an `error` marks the control invalid. `TextInput`, `Textarea`, `Select` and `Slider` take part; a control with a limit (`showCount` and `maxLength`) hands its counter to the field to draw. For a layout of your own, compose `FieldLabel`, `FieldDescription` and `FieldError` inside a `Field` and they find each other the same way. Related controls go in a `FieldSet` with a `FieldLegend`.',
      },
    },
  },
} satisfies Meta<typeof Field>

export default meta
type Story = StoryObj<typeof meta>

export const WithDescription: Story = {
  render: () => (
    <Field
      label="Project name"
      description="Used in the workspace navigation and audit log."
      className="max-w-sm"
    >
      <TextInput placeholder="Claims assistant" />
    </Field>
  ),
}

export const WithError: Story = {
  render: () => (
    <Field label="API key" error="Use a key beginning with sk-." className="max-w-sm">
      <TextInput defaultValue="invalid-key" />
    </Field>
  ),
}

/** `optional` says so after the label. `info` explains the field on hover, focus or tap. */
export const OptionalAndInfo: Story = {
  render: () => (
    <FieldGroup className="max-w-sm">
      <Field label="Temperature" info="Lower is steadier; higher is more varied.">
        <TextInput defaultValue="0.2" inputMode="decimal" />
      </Field>
      <Field label="Notes" optional description="Only your team sees these.">
        <Textarea rows={3} />
      </Field>
    </FieldGroup>
  ),
}

/**
 * `showCount` with `maxLength` shows "12 / 80" beside the notes. The browser stops
 * typing at the limit, the figure warns from nine tenths of the way, and a screen
 * reader hears the count once typing pauses, not on every key.
 */
export const CharacterCount: Story = {
  render: function CountStory() {
    const [bio, setBio] = useState('Builds assistants for claims.')
    return (
      <FieldGroup className="max-w-sm">
        <Field label="Code name" description="Letters and digits.">
          <TextInput maxLength={8} showCount defaultValue="ORION" className="font-mono" />
        </Field>
        <Field label="Bio" description="Shown on your profile.">
          <Textarea
            rows={3}
            maxLength={80}
            showCount
            value={bio}
            onChange={(event) => setBio(event.target.value)}
          />
        </Field>
        <Field label="Over the limit" error="Shorten this to 10 characters.">
          <TextInput maxLength={10} showCount value="Far too long a value" onChange={() => {}} />
        </Field>
      </FieldGroup>
    )
  },
}

/**
 * `pattern` on a `TextInput` or `Textarea` is a regular expression the whole value must match. A
 * value that does not match marks the control once the person has left it, and a `Wizard` will
 * not move on from a step while it is unmet. A native textarea ignores `pattern`; this one does
 * not. Inside a `Field`, the control's `title` is what the field says is wrong once the person has
 * left it, so write it as the message. Leave it out and the field says a plain default. An `error`
 * of your own takes its place.
 */
export const Pattern: Story = {
  render: () => (
    <FieldGroup className="max-w-sm">
      <Field label="Region code" description="Three letters, as on the shipping label.">
        <TextInput
          defaultValue="us"
          pattern="[A-Z]{3}"
          title="Use three capital letters, such as USA."
          className="font-mono"
        />
      </Field>
      <Field label="Tags" description="Words that describe it, one space apart.">
        <Textarea
          rows={2}
          defaultValue="Not lower case"
          pattern="[a-z]+( [a-z]+)*"
          title="Use lower-case words, one space apart."
        />
      </Field>
      <Field label="Contact" description="A work email address.">
        <TextInput
          defaultValue="priya@example.com"
          pattern="[^@\s]+@[^@\s]+\.[^@\s]+"
          title="Enter an email address, such as name@example.com."
        />
      </Field>
    </FieldGroup>
  ),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    // Visit each control and leave it, as a person filling in the form would.
    await userEvent.click(canvas.getByLabelText('Region code'))
    await userEvent.tab()
    await userEvent.tab()
    await userEvent.tab()
    await expect(canvas.getByLabelText('Region code')).toHaveAttribute('aria-invalid', 'true')
    await expect(canvas.getByLabelText('Tags')).toHaveAttribute('aria-invalid', 'true')
    await expect(canvas.getByLabelText('Contact')).not.toHaveAttribute('aria-invalid', 'true')
    await expect(canvas.getByText('Use three capital letters, such as USA.')).toBeVisible()
    await expect(canvas.getByText('Use lower-case words, one space apart.')).toBeVisible()
    await expect(canvas.queryByText(/Enter an email address/)).toBeNull()
  },
}

/** The parts, for a layout of your own. They are wired to the control the same way. */
export const ComposedByHand: Story = {
  render: () => (
    <Field className="max-w-sm">
      <div className="flex items-baseline justify-between">
        <FieldLabel>Webhook URL</FieldLabel>
        <a href="#docs" className="text-xs underline">
          How webhooks work
        </a>
      </div>
      <TextInput placeholder="https://" />
      <FieldDescription>We send a POST when a run finishes.</FieldDescription>
      <FieldError>Enter a URL that starts with https://.</FieldError>
    </Field>
  ),
}

export const Disabled: Story = {
  render: () => (
    <Field data-disabled label="Tenant ID" className="max-w-sm">
      <TextInput disabled defaultValue="tnt_8f42c19b" />
    </Field>
  ),
}

/** Every control in one form, the way a settings page composes them. */
export const FormComposition: Story = {
  render: function FormStory() {
    const [budget, setBudget] = useState(45)
    const [plan, setPlan] = useState('team')
    return (
      <form className="max-w-xl" onSubmit={(e) => e.preventDefault()}>
        <FieldGroup>
          <Field label="Project name">
            <TextInput placeholder="Claims assistant" />
          </Field>
          <Field label="Instructions" description="Plain text.">
            <Textarea
              placeholder="Describe how this assistant should respond…"
              maxLength={500}
              showCount
            />
          </Field>
          <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1">
            <Field label="Region">
              <Select
                defaultValue="us-east"
                options={[
                  { value: 'us-east', label: 'US East' },
                  { value: 'us-west', label: 'US West' },
                  { value: 'eu-west', label: 'EU West' },
                ]}
              />
            </Field>
            <Field label="Monthly budget">
              <Slider
                min={10}
                max={100}
                step={5}
                value={budget}
                onValueChange={setBudget}
                formatValue={(v) => `$${v}`}
              />
            </Field>
          </div>
          <FieldSet>
            <FieldLegend>Plan</FieldLegend>
            <FieldDescription id="form-plan-help">
              Choose the collaboration level for this workspace.
            </FieldDescription>
            <RadioGroup
              name="form-plan"
              value={plan}
              onValueChange={setPlan}
              aria-describedby="form-plan-help"
            >
              {[
                ['starter', 'Starter'],
                ['team', 'Team'],
                ['enterprise', 'Enterprise'],
              ].map(([value, label]) => (
                <div key={value} className="flex items-center gap-2.5">
                  <RadioGroupItem id={`form-plan-${value}`} value={value} />
                  <FieldLabel htmlFor={`form-plan-${value}`}>{label}</FieldLabel>
                </div>
              ))}
            </RadioGroup>
          </FieldSet>
          <Button type="submit" variant="primary" className="self-start">
            Save settings
          </Button>
        </FieldGroup>
      </form>
    )
  },
}
