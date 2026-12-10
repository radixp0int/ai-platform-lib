import { useRef, useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { DownloadButton } from './download-button'
import type { DownloadButtonProps } from './types'

const meta = {
  title: 'Primitives/DownloadButton',
  component: DownloadButton,
  tags: ['autodocs'],
  args: { name: 'Tickets closed per week', target: () => null },
  argTypes: { target: { control: false }, background: { control: false } },
  parameters: {
    docs: {
      description: {
        component:
          'Saves what is on screen as a PNG, with its own confirmation, as `CopyButton` does: the glyph changes and a polite live region says “Downloaded”. `target` is the element to take — a ref, or a function that finds it from the button — and `name` is the file’s name. The picture is drawn in the browser, at `scale` (default 2) times its size, on `background` (default: the first solid background at or above the element), with the page’s font inside it. Tooltips, text read aloud, anything marked `data-export-skip` (including this button) and anything `exclude` picks are left out. `onDownload(file, { name, fileName, target })` is called with the picture before it is saved: return `false` to keep the browser from saving it, or a promise to make the button wait. `onDownloadError` hears of a failure. It draws only HTML and SVG: no `<canvas>`, `<video>` or cross-origin image.',
      },
    },
  },
} satisfies Meta<typeof DownloadButton>

export default meta
type Story = StoryObj<typeof meta>

const bars = [42, 55, 48, 70, 66, 90, 78, 84]

/** A ref to the element, with the button beside it. */
export const Playground: Story = {
  render: function Playground(args) {
    const chart = useRef<HTMLDivElement>(null)
    return (
      <div className="flex w-88 max-w-full items-start gap-2">
        <div
          ref={chart}
          className="flex h-28 flex-1 items-end gap-1.5 rounded-surface border border-line bg-panel-solid p-3"
        >
          {bars.map((height, i) => (
            <span
              key={i}
              className="flex-1 rounded-t-control bg-brand-fg/70"
              style={{ height: `${height}%` }}
            />
          ))}
        </div>
        <DownloadButton {...args} target={chart} />
      </div>
    )
  },
}

/** A card that holds its own button, which finds the card it sits in. */
function Tickets(props: DownloadButtonProps) {
  return (
    <section
      aria-label="Tickets"
      className="flex w-88 max-w-full flex-col gap-3 rounded-surface border border-line bg-panel-solid p-4"
    >
      <header className="flex items-center justify-between">
        <h3 className="text-sm font-extrabold text-ink-strong">Tickets closed per week</h3>
        <DownloadButton {...props} target={(button) => button.closest('section')} />
      </header>
      <div className="flex h-20 items-end gap-1.5">
        {bars.map((height, i) => (
          <span
            key={i}
            className="flex-1 rounded-t-control bg-brand-fg/70"
            style={{ height: `${height}%` }}
          />
        ))}
      </div>
    </section>
  )
}

/** No ref to give: the button finds the card it sits in. */
export const FindsItsTarget: Story = {
  render: (args) => <Tickets {...args} />,
}

/** Words for each state, for a host that is not in English. */
export const CustomLabels: Story = {
  ...FindsItsTarget,
  args: {
    label: 'Guardar como imagen',
    doneLabel: 'Imagen guardada',
    failedLabel: 'No se pudo guardar la imagen',
  },
}

export const Disabled: Story = { ...FindsItsTarget, args: { disabled: true } }

/**
 * `onDownload` gets the picture before it is saved. Returning `false` keeps
 * the browser from saving it, so the host can upload it, show it, or copy it;
 * the button goes quietly back to rest.
 */
export const HostTakesTheFile: Story = {
  render: function HostTakesTheFile(args) {
    const [taken, setTaken] = useState<string>()
    return (
      <div className="flex flex-col gap-2">
        <Tickets
          {...args}
          scale={1}
          onDownload={(file, { fileName }) => {
            setTaken(`${fileName}, ${Math.max(1, Math.round(file.size / 1024))} KB, not saved`)
            return false
          }}
        />
        <p aria-live="polite" className="text-xs text-ink-soft">
          {taken ?? 'Nothing taken yet.'}
        </p>
      </div>
    )
  },
}
