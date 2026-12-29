import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef, useState, type ReactNode, type RefObject } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Field } from '../../primitives/field'
import { TextInput } from '../../primitives/text-input'
import { Textarea } from '../../primitives/textarea'
import { PageBand } from '../page-header'
import { Modal } from '../../primitives/modal'
import {
  Wizard,
  WizardFieldErrors,
  WizardFields,
  type WizardHandle,
  type WizardProps,
  type WizardStep,
} from './index'

type Draft = { name: string }

const steps: WizardStep<Draft>[] = [
  {
    id: 'details',
    title: 'Details',
    render: ({ data, setData }) => (
      <label>
        Name
        <input value={data.name} onChange={(event) => setData({ name: event.target.value })} />
      </label>
    ),
  },
  {
    id: 'review',
    title: 'Review',
    render: ({ data, goTo }) => (
      <>
        <p>{data.name}</p>
        <button type="button" onClick={() => goTo('details')}>
          Edit name
        </button>
      </>
    ),
  },
]

const button = (name: string) => screen.getByRole('button', { name })

/** A step in the stepper, which is a button once `stepNavigation` lets it be picked. */
const pick = (name: string) =>
  within(screen.getByRole('list', { name: 'Steps' })).getByRole('button', {
    name: new RegExp(name),
  })

function deferred<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((done) => {
    resolve = done
  })
  return { promise, resolve }
}

describe('Wizard', () => {
  it('keeps the edit form hidden until the existing draft loads, and can retry a failed load', async () => {
    const unavailable = new Error('The record is temporarily unavailable.')
    const loaded = deferred<Draft>()
    const loadData = vi.fn().mockRejectedValueOnce(unavailable).mockReturnValueOnce(loaded.promise)
    const onError = vi.fn()
    render(<Wizard steps={steps} loadData={loadData} onSubmit={vi.fn()} onError={onError} />)

    expect(screen.getByRole('status')).toHaveTextContent('Loading')
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
    expect(await screen.findByRole('alert')).toHaveTextContent(unavailable.message)
    expect(onError).toHaveBeenCalledWith(unavailable, 'load')
    fireEvent.click(button('Try again'))
    expect(screen.getByRole('status')).toHaveTextContent('Loading')
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument()

    await act(() => loaded.resolve({ name: 'Existing draft' }))
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Existing draft')
  })

  it('validates before a single save and returns the result only when saving succeeds', async () => {
    const validated = deferred<void>()
    const saved = deferred<{ id: string }>()
    const validate = vi.fn(() => validated.promise)
    const onSubmit = vi.fn(() => saved.promise)
    const onSuccess = vi.fn()
    render(
      <Wizard
        steps={steps}
        initialData={{ name: 'New draft' }}
        validate={validate}
        onSubmit={onSubmit}
        onSuccess={onSuccess}
      />,
    )

    fireEvent.click(button('Next'))
    const form = button('Finish').closest('form')!
    act(() => {
      fireEvent.submit(form)
      fireEvent.submit(form)
    })
    expect(screen.getByRole('status')).toHaveTextContent('Validating')
    expect(button('Edit name')).toBeDisabled()
    expect(validate).toHaveBeenCalledTimes(1)
    expect(onSubmit).not.toHaveBeenCalled()

    await act(() => validated.resolve())
    expect(screen.getByRole('status')).toHaveTextContent('Saving')
    expect(onSubmit).toHaveBeenCalledExactlyOnceWith({ name: 'New draft' }, expect.any(AbortSignal))
    expect(onSuccess).not.toHaveBeenCalled()

    await act(() => saved.resolve({ id: 'saved-1' }))
    expect(screen.getByRole('status')).toHaveTextContent('Changes saved.')
    expect(onSuccess).toHaveBeenCalledExactlyOnceWith({ id: 'saved-1' })
  })

  it('lets the user correct a draft after validation and save errors', async () => {
    const invalid = new Error('Enter a name.')
    const conflict = new Error('That name is in use.')
    const validate = vi.fn().mockRejectedValueOnce(invalid)
    const onSubmit = vi.fn().mockRejectedValueOnce(conflict)
    const onError = vi.fn()
    render(
      <Wizard
        steps={steps}
        initialData={{ name: '' }}
        validate={validate}
        onSubmit={onSubmit}
        onError={onError}
      />,
    )

    fireEvent.click(button('Next'))
    fireEvent.click(button('Finish'))
    expect(await screen.findByText(invalid.message)).toBeVisible()
    expect(onError).toHaveBeenCalledWith(invalid, 'validate')
    expect(onSubmit).not.toHaveBeenCalled()

    fireEvent.click(button('Edit name'))
    fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'Taken' } })
    fireEvent.click(button('Next'))
    fireEvent.click(button('Finish'))
    expect(await screen.findByText(conflict.message)).toBeVisible()
    expect(onError).toHaveBeenCalledWith(conflict, 'submit')
    expect(screen.getByRole('heading', { name: 'Review' })).toBeVisible()

    fireEvent.click(button('Edit name'))
    const name = screen.getByRole('textbox', { name: 'Name' })
    expect(name).toHaveValue('Taken')
    fireEvent.change(name, { target: { value: 'Available' } })
    fireEvent.click(button('Next'))
    fireEvent.click(button('Finish'))
    expect(await screen.findByText('Changes saved.')).toBeVisible()
    expect(onSubmit).toHaveBeenLastCalledWith({ name: 'Available' }, expect.any(AbortSignal))
  })

  it('aborts work on exit and ignores a late save result', async () => {
    const saved = deferred<void>()
    const onSubmit = vi.fn((_data: Draft, _signal: AbortSignal) => saved.promise)
    const onSuccess = vi.fn()
    const { unmount } = render(
      <Wizard
        steps={steps}
        initialData={{ name: 'Draft' }}
        onSubmit={onSubmit}
        onSuccess={onSuccess}
      />,
    )
    fireEvent.click(button('Next'))
    fireEvent.click(button('Finish'))
    const signal = onSubmit.mock.calls[0][1]

    unmount()
    expect(signal.aborted).toBe(true)
    await act(() => saved.resolve())
    expect(onSuccess).not.toHaveBeenCalled()
  })

  it('has a Cancel apart from Back, and Back only once there is a step to return to', () => {
    const onCancel = vi.fn()
    render(
      <Wizard steps={steps} initialData={{ name: '' }} onSubmit={vi.fn()} onCancel={onCancel} />,
    )

    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument()
    fireEvent.click(button('Cancel'))
    expect(onCancel).toHaveBeenCalledOnce()

    fireEvent.click(button('Next'))
    expect(screen.getByRole('heading', { name: 'Review' })).toBeVisible()
    fireEvent.click(button('Back'))
    expect(screen.getByRole('heading', { name: 'Details' })).toBeVisible()
    expect(onCancel).toHaveBeenCalledOnce()
  })

  it('says where the person is, what each step is for, and what they chose', () => {
    const described: WizardStep<Draft>[] = [
      { ...steps[0], description: 'Name the record.', summary: (data) => data.name },
      steps[1],
    ]
    render(
      <Wizard
        steps={described}
        initialData={{ name: 'Quarterly' }}
        note="Only your team can see this."
        onSubmit={vi.fn()}
      />,
    )
    const items = () => within(screen.getByRole('list', { name: 'Steps' })).getAllByRole('listitem')
    expect(items()[0]).toHaveAttribute('aria-current', 'step')
    expect(screen.getByText('Name the record.')).toBeVisible()
    expect(screen.getByText('Only your team can see this.')).toBeVisible()

    fireEvent.click(button('Next'))
    expect(items()[1]).toHaveAttribute('aria-current', 'step')
    expect(screen.getByText('Quarterly', { selector: 'span' })).toBeVisible()
  })

  describe('picking steps in the stepper', () => {
    const three: WizardStep<Draft>[] = [
      { id: 'one', title: 'One', render: () => <p>First step</p> },
      { id: 'two', title: 'Two', render: () => <p>Second step</p> },
      { id: 'three', title: 'Three', render: () => <p>Third step</p> },
    ]
    const stepper = () => within(screen.getByRole('list', { name: 'Steps' }))

    it('leaves the stepper as a display by default', () => {
      render(<Wizard steps={three} initialData={{ name: '' }} onSubmit={vi.fn()} />)
      expect(stepper().queryByRole('button')).not.toBeInTheDocument()
    })

    it('offers only the steps already reached when asked for visited', () => {
      render(
        <Wizard
          steps={three}
          initialData={{ name: '' }}
          onSubmit={vi.fn()}
          stepNavigation="visited"
        />,
      )
      expect(stepper().queryByRole('button')).not.toBeInTheDocument()

      fireEvent.click(button('Next'))
      fireEvent.click(button('Next'))
      const reached = stepper().getAllByRole('button')
      expect(reached).toHaveLength(2)
      expect(reached[0]).toHaveTextContent('One, completed')
      expect(reached[1]).toHaveTextContent('Two, completed')

      fireEvent.click(stepper().getByRole('button', { name: /One/ }))
      expect(screen.getByText('First step')).toBeVisible()
      // Two was passed and Three was reached, so both stay open, and Three is not yet finished.
      expect(stepper().getAllByRole('button')).toHaveLength(2)
      expect(within(stepper().getAllByRole('listitem')[1]).getByText(', completed')).toBeVisible()
      expect(within(stepper().getAllByRole('listitem')[2]).queryByText(', completed')).toBeNull()
    })

    it('offers every other step when asked for any', () => {
      render(
        <Wizard steps={three} initialData={{ name: '' }} onSubmit={vi.fn()} stepNavigation="any" />,
      )
      expect(stepper().getAllByRole('button')).toHaveLength(2)
      fireEvent.click(stepper().getByRole('button', { name: /Three/ }))
      expect(screen.getByText('Third step')).toBeVisible()
      // Jumping ahead does not mark the step it skipped as finished.
      expect(within(stepper().getAllByRole('listitem')[1]).queryByText(', completed')).toBeNull()
    })
  })

  describe('saving progress', () => {
    it('adds no button unless the host can keep a draft', () => {
      render(<Wizard steps={steps} initialData={{ name: '' }} onSubmit={vi.fn()} />)
      expect(screen.queryByRole('button', { name: 'Save progress' })).not.toBeInTheDocument()
    })

    it('keeps the draft without validating it, and clears the note once the draft changes', async () => {
      const kept = deferred<void>()
      const onSaveProgress = vi.fn(
        (_data: Draft, _signal: AbortSignal, _progress: { step: string }) => kept.promise,
      )
      const validate = vi.fn()
      render(
        <Wizard
          steps={steps}
          initialData={{ name: '' }}
          validate={validate}
          onSubmit={vi.fn()}
          onSaveProgress={onSaveProgress}
        />,
      )

      fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), {
        target: { value: 'Half done' },
      })
      fireEvent.click(button('Save progress'))
      expect(screen.getByRole('status')).toHaveTextContent('Saving progress')
      expect(button('Saving…')).toHaveAttribute('aria-busy', 'true')
      expect(button('Next')).toBeDisabled()

      await act(() => kept.resolve())
      expect(onSaveProgress).toHaveBeenCalledExactlyOnceWith(
        { name: 'Half done' },
        expect.any(AbortSignal),
        // It is told where the person is, so the draft can be picked up on the same step.
        { step: 'details' },
      )
      expect(validate).not.toHaveBeenCalled()
      expect(screen.getByRole('status')).toHaveTextContent('Progress saved')
      expect(screen.getByRole('heading', { name: 'Details' })).toBeVisible()

      fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'More' } })
      expect(screen.getByRole('status')).toBeEmptyDOMElement()
    })

    it('shows why it could not keep the draft and leaves the draft as it was', async () => {
      const refused = new Error('You are offline.')
      const onError = vi.fn()
      render(
        <Wizard
          steps={steps}
          initialData={{ name: 'Draft' }}
          onSubmit={vi.fn()}
          onError={onError}
          onSaveProgress={vi.fn().mockRejectedValue(refused)}
        />,
      )
      fireEvent.click(button('Save progress'))
      expect(await screen.findByText(refused.message)).toBeVisible()
      expect(onError).toHaveBeenCalledWith(refused, 'saveProgress')
      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('Draft')
      expect(button('Save progress')).toBeEnabled()
    })
  })

  it('puts the stepper down the side when asked', () => {
    render(
      <Wizard steps={steps} initialData={{ name: '' }} onSubmit={vi.fn()} orientation="vertical" />,
    )
    expect(screen.getByRole('list', { name: 'Steps' }).className).toContain('lg:flex-col')
  })

  describe('steps in the page band', () => {
    const inBand = (
      props: Pick<WizardProps<Draft, void>, 'stepNavigation' | 'onSubmit' | 'onError'> = {
        onSubmit: vi.fn(),
      },
    ) => (
      <PageBand title="Add record">
        <Wizard steps={steps} initialData={{ name: 'Report' }} orientation="band" {...props} />
      </PageBand>
    )

    it('draws the steps in the band, and leaves the card with only the step', () => {
      const { container } = render(inBand())
      const list = screen.getByRole('list', { name: 'Steps' })
      expect(container.querySelector('header')).toContainElement(list)
      expect(container.querySelector('form')).not.toContainElement(list)
      expect(within(list).getAllByRole('listitem')[0]).toHaveAttribute('aria-current', 'step')
      // The band says which step this is, so the card's heading does not repeat it.
      expect(within(container.querySelector('form')!).queryByText('Step 1 of 2')).toBeNull()
    })

    it('draws a band of its own across the top of the card when there is no page band', () => {
      const { container } = render(
        <Wizard steps={steps} initialData={{ name: '' }} onSubmit={vi.fn()} />,
      )
      const form = container.querySelector('form')!
      const list = screen.getByRole('list', { name: 'Steps' })
      // The same bars as in a page's band, on the navy, ahead of the step.
      expect(form.firstElementChild).toContainElement(list)
      expect(form.firstElementChild).toHaveClass('bg-brand-900')
      expect(within(list).getAllByRole('listitem')[0]).toHaveAttribute('aria-current', 'step')
    })

    it('draws the own band while the draft loads, so the card keeps its height', () => {
      const { container } = render(
        <Wizard
          steps={steps}
          loadData={() => new Promise<Draft>(() => undefined)}
          onSubmit={vi.fn()}
        />,
      )
      expect(container.firstElementChild).toContainElement(
        screen.getByRole('list', { name: 'Steps' }),
      )
      expect(screen.getByRole('status')).toHaveTextContent('Loading…')
    })

    it('makes the band the default, with no orientation given', () => {
      const { container } = render(
        <PageBand title="Add record">
          {<Wizard steps={steps} initialData={{ name: '' }} onSubmit={vi.fn()} />}
        </PageBand>,
      )
      expect(container.querySelector('header [data-page-band-steps]')).toContainElement(
        screen.getByRole('list', { name: 'Steps' }),
      )
    })

    it('keeps modal wizard steps inside the modal instead of the page band', () => {
      const previous = HTMLDialogElement.prototype.showModal
      HTMLDialogElement.prototype.showModal = function () {
        this.setAttribute('open', '')
      }
      try {
        render(
          <PageBand title="Add record">
            <Modal open onOpenChange={() => {}} title="Edit">
              <Wizard steps={steps} initialData={{ name: '' }} onSubmit={vi.fn()} />
            </Modal>
          </PageBand>,
        )
        expect(screen.getByRole('dialog')).toContainElement(
          screen.getByRole('list', { name: 'Steps' }),
        )
      } finally {
        HTMLDialogElement.prototype.showModal = previous
      }
    })

    it('moves on and back through the band like any stepper', () => {
      render(inBand({ stepNavigation: 'visited', onSubmit: vi.fn() }))
      fireEvent.click(button('Next'))
      expect(screen.getByRole('heading', { level: 2, name: 'Review' })).toBeVisible()
      fireEvent.click(within(screen.getByRole('list', { name: 'Steps' })).getByRole('button'))
      expect(screen.getByRole('heading', { level: 2, name: 'Details' })).toBeVisible()
    })

    it('draws the steps while the draft loads, so the band keeps its height', () => {
      render(
        <PageBand title="Edit record">
          <Wizard
            steps={steps}
            loadData={() => new Promise<Draft>(() => undefined)}
            onSubmit={vi.fn()}
            orientation="band"
          />
        </PageBand>,
      )
      const items = within(screen.getByRole('list', { name: 'Steps' })).getAllByRole('listitem')
      expect(items).toHaveLength(2)
      expect(items.map((li) => li.getAttribute('aria-current'))).toEqual([null, null])
    })

    it('turns the step red when saving fails, and back once something changes', async () => {
      render(
        inBand({
          onSubmit: vi.fn().mockRejectedValue(new Error('That name is taken.')),
          onError: vi.fn(),
        }),
      )
      fireEvent.click(button('Next'))
      fireEvent.click(button('Finish'))
      expect(await screen.findByText('That name is taken.')).toBeVisible()
      const review = within(screen.getByRole('list', { name: 'Steps' })).getAllByRole('listitem')[1]
      expect(review).toHaveTextContent('Needs attention')
      expect(review.querySelector('span[aria-hidden="true"]')).toHaveClass('bg-band-danger')
      fireEvent.click(button('Edit name'))
      expect(screen.queryByText('That name is taken.')).not.toBeInTheDocument()
      expect(screen.getByRole('list', { name: 'Steps' })).not.toHaveTextContent('Needs attention')
    })
  })

  describe('the heading and the note', () => {
    it('stack by default: a header bar over the fields, the note under them', () => {
      const { container } = render(
        <Wizard steps={steps} initialData={{ name: '' }} onSubmit={vi.fn()} note="Kept private." />,
      )
      expect(container.querySelector('form > div.grid')?.className).not.toContain('grid-cols')
      const bar = screen.getByRole('heading', { level: 2, name: 'Details' }).parentElement
        ?.parentElement
      expect(bar).toHaveClass('border-b', 'bg-tint/3')
      expect(screen.getByText('Kept private.').parentElement).toHaveClass('order-2', 'border-t')
      expect(screen.getByText('Kept private.')).toBeVisible()
    })

    it('go in a column beside the fields from xl with sidePanel', () => {
      const { container } = render(
        <Wizard
          steps={steps}
          initialData={{ name: '' }}
          onSubmit={vi.fn()}
          note="Kept private."
          sidePanel
        />,
      )
      expect(container.querySelector('form > div.grid')?.className).toContain('xl:grid-cols-[18rem')
      expect(screen.getByText('Kept private.').parentElement?.className).toContain('xl:mt-auto')
      // Below xl they are the same header bar and note as the default.
      expect(screen.getByText('Kept private.').parentElement?.className).toContain(
        'max-xl:border-t',
      )
    })

    it('lets WizardFields choose one column or two from the card, not the window', () => {
      render(
        <Wizard
          steps={[
            {
              id: 'one',
              title: 'One',
              render: () => (
                <WizardFields>
                  <input aria-label="First" />
                  <input aria-label="Second" />
                </WizardFields>
              ),
            },
          ]}
          initialData={{ name: '' }}
          onSubmit={vi.fn()}
        />,
      )
      const grid = screen.getByRole('textbox', { name: 'First' }).parentElement
      expect(grid).toHaveClass('grid', '@4xl:grid-cols-2')
      expect(grid?.closest('.\\@container')).not.toBeNull()
    })
  })

  describe('when something is missing', () => {
    const checked: WizardStep<Draft>[] = [
      {
        ...steps[0],
        validate: ({ name }) => {
          if (!name.trim()) throw new Error('Name it to continue.')
        },
        notices: ({ name }) =>
          name === 'Draft'
            ? [{ tone: 'warning', title: 'Looks unfinished', body: 'Add detail.' }]
            : [],
      },
      steps[1],
    ]

    it('holds the step on a failed check, says why above the fields, and moves on once it passes', async () => {
      const onError = vi.fn()
      render(
        <Wizard steps={checked} initialData={{ name: '' }} onSubmit={vi.fn()} onError={onError} />,
      )

      fireEvent.click(button('Next'))
      const alert = await screen.findByRole('alert')
      expect(alert).toHaveTextContent('Name it to continue.')
      expect(onError).toHaveBeenCalledWith(expect.any(Error), 'validate')
      expect(screen.getByRole('heading', { name: 'Details' })).toBeVisible()
      // Above the fields, where it is seen first.
      expect(
        alert.compareDocumentPosition(screen.getByRole('textbox', { name: 'Name' })) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy()

      fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'Ada' } })
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      fireEvent.click(button('Next'))
      expect(await screen.findByRole('heading', { name: 'Review' })).toBeVisible()
    })

    it('never runs the step check going back, and a check can be asynchronous', async () => {
      const check = deferred<void>()
      const validate = vi.fn(() => check.promise)
      render(
        <Wizard
          steps={[{ ...steps[0], validate }, steps[1]]}
          initialData={{ name: 'Ada' }}
          onSubmit={vi.fn()}
        />,
      )
      fireEvent.click(button('Next'))
      expect(button('Validating…')).toHaveAttribute('aria-busy', 'true')
      await act(() => check.resolve())
      expect(await screen.findByRole('heading', { name: 'Review' })).toBeVisible()

      fireEvent.click(button('Back'))
      expect(validate).toHaveBeenCalledTimes(1)
    })

    it('shows a notice without blocking Next', async () => {
      render(<Wizard steps={checked} initialData={{ name: 'Draft' }} onSubmit={vi.fn()} />)
      expect(screen.getByText('Looks unfinished')).toBeVisible()
      expect(screen.getByText('Add detail.')).toBeVisible()
      fireEvent.click(button('Next'))
      expect(await screen.findByRole('heading', { name: 'Review' })).toBeVisible()
      expect(screen.queryByText('Looks unfinished')).not.toBeInTheDocument()
    })
  })

  describe('marking fields invalid', () => {
    const marked: WizardStep<Draft>[] = [
      {
        ...steps[0],
        validate: ({ name }) => {
          if (!name.trim()) throw new WizardFieldErrors({ name: 'Enter a name.' })
        },
        render: ({ data, setData, errors }) => (
          <>
            <label>
              Name
              <input
                value={data.name}
                aria-invalid={Boolean(errors.name)}
                onChange={(event) => setData({ name: event.target.value })}
              />
            </label>
            {errors.name && <p>{errors.name}</p>}
            <label>
              Other
              <input aria-invalid={Boolean(errors.other)} />
            </label>
          </>
        ),
      },
      steps[1],
    ]

    it('hands the step the messages of the fields a failed check named, and takes focus there', async () => {
      render(
        <Wizard steps={marked} initialData={{ name: '' }} onSubmit={vi.fn()} onError={vi.fn()} />,
      )
      fireEvent.click(button('Next'))

      const name = await screen.findByRole('textbox', { name: 'Name' })
      expect(name).toHaveAttribute('aria-invalid', 'true')
      expect(screen.getByText('Enter a name.')).toBeVisible()
      expect(screen.getByRole('textbox', { name: 'Other' })).toHaveAttribute(
        'aria-invalid',
        'false',
      )
      // The error's own message heads the step, and the step stays.
      expect(screen.getByRole('alert')).toHaveTextContent('Fix what is marked below to continue.')
      expect(screen.getByRole('heading', { name: 'Details' })).toBeVisible()
      expect(name).toHaveFocus()
    })

    it('clears the marks with the message as soon as the draft changes, and moves on once it passes', async () => {
      render(
        <Wizard steps={marked} initialData={{ name: '' }} onSubmit={vi.fn()} onError={vi.fn()} />,
      )
      fireEvent.click(button('Next'))
      const name = await screen.findByRole('textbox', { name: 'Name' })

      fireEvent.change(name, { target: { value: 'Ada' } })
      expect(name).toHaveAttribute('aria-invalid', 'false')
      expect(screen.queryByText('Enter a name.')).not.toBeInTheDocument()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      fireEvent.click(button('Next'))
      expect(await screen.findByRole('heading', { name: 'Review' })).toBeVisible()
    })

    it('uses the message the error was given, and leaves the fields unmarked for a plain Error', async () => {
      const own: WizardStep<Draft>[] = [
        {
          ...marked[0],
          validate: () => {
            throw new WizardFieldErrors({ name: 'Enter a name.' }, 'Two things need fixing.')
          },
        },
        steps[1],
      ]
      const { unmount } = render(
        <Wizard steps={own} initialData={{ name: '' }} onSubmit={vi.fn()} onError={vi.fn()} />,
      )
      fireEvent.click(button('Next'))
      expect(await screen.findByRole('alert')).toHaveTextContent('Two things need fixing.')
      unmount()

      const plain: WizardStep<Draft>[] = [
        {
          ...marked[0],
          validate: () => {
            throw new Error('Something else is wrong.')
          },
        },
        steps[1],
      ]
      render(
        <Wizard steps={plain} initialData={{ name: '' }} onSubmit={vi.fn()} onError={vi.fn()} />,
      )
      fireEvent.click(button('Next'))
      expect(await screen.findByRole('alert')).toHaveTextContent('Something else is wrong.')
      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveAttribute('aria-invalid', 'false')
    })

    it('forgets the marks when the person moves to another step', async () => {
      render(
        <Wizard
          steps={marked}
          initialData={{ name: '' }}
          stepNavigation="any"
          onSubmit={vi.fn()}
          onError={vi.fn()}
        />,
      )
      fireEvent.click(button('Next'))
      await screen.findByText('Enter a name.')
      fireEvent.click(
        within(screen.getByRole('list', { name: 'Steps' })).getByRole('button', { name: /Review/ }),
      )
      fireEvent.click(
        within(screen.getByRole('list', { name: 'Steps' })).getByRole('button', {
          name: /Details/,
        }),
      )
      expect(screen.queryByText('Enter a name.')).not.toBeInTheDocument()
      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveAttribute('aria-invalid', 'false')
    })

    it('marks fields from the final check too, where the step in view shows them', async () => {
      const onSubmit = vi.fn()
      render(
        <Wizard
          steps={[marked[0]]}
          initialData={{ name: '' }}
          validate={({ name }) => {
            if (!name.trim()) throw new WizardFieldErrors({ name: 'Enter a name.' })
          }}
          onSubmit={onSubmit}
          onError={vi.fn()}
        />,
      )
      fireEvent.click(button('Finish'))
      expect(await screen.findByText('Enter a name.')).toBeVisible()
      expect(screen.getByRole('textbox', { name: 'Name' })).toHaveAttribute('aria-invalid', 'true')
      expect(onSubmit).not.toHaveBeenCalled()
    })
  })

  describe('holding a step on a pattern', () => {
    type Entry = { code: string; notes: string }
    const start: Entry = { code: 'ABC', notes: 'fine' }
    const asked = vi.fn()

    /** A step of two fields that each carry a pattern, then a step to arrive at. */
    const withPatterns = (extra: Partial<WizardStep<Entry>> = {}): WizardStep<Entry>[] => [
      {
        id: 'entry',
        title: 'Entry',
        validate: asked,
        render: ({ data, setData }) => (
          <>
            <TextInput
              aria-label="Code"
              pattern="[A-Z]{3}"
              value={data.code}
              onChange={(event) => setData({ ...data, code: event.target.value })}
            />
            <Textarea
              aria-label="Notes"
              pattern="[a-z ]+"
              value={data.notes}
              onChange={(event) => setData({ ...data, notes: event.target.value })}
            />
          </>
        ),
        ...extra,
      },
      { id: 'done', title: 'Done', render: () => <p>All set</p> },
    ]
    /** An intro in front of the entry, so there is a step to go back to. */
    const afterAnIntro = (): WizardStep<Entry>[] => [
      { id: 'intro', title: 'Intro', render: () => <p>Start here</p> },
      ...withPatterns(),
    ]
    const field = (name: string) => screen.getByLabelText(name)
    const type = (name: string, value: string) =>
      fireEvent.change(field(name), { target: { value } })
    type Extra = Partial<
      Pick<WizardProps<Entry>, 'steps' | 'validate' | 'onSaveProgress' | 'stepNavigation'>
    >
    const open = (data: Partial<Entry>, props: Extra = {}) => {
      asked.mockClear()
      const onError = vi.fn()
      const onSubmit = vi.fn()
      render(
        <Wizard
          steps={withPatterns()}
          initialData={{ ...start, ...data }}
          onSubmit={onSubmit}
          onError={onError}
          {...props}
        />,
      )
      return { onError, onSubmit }
    }

    it.each([
      ['a text input', 'Code', { code: 'AB' }],
      ['a textarea', 'Notes', { notes: 'Not Lower' }],
    ])('does not go next while %s breaks its pattern', async (_name, label, data) => {
      const { onError } = open(data)
      fireEvent.click(button('Next'))

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Fix what is marked below to continue.',
      )
      expect(screen.getByRole('heading', { name: 'Entry' })).toBeVisible()
      expect(screen.queryByText('All set')).not.toBeInTheDocument()
      expect(field(label)).toHaveAttribute('aria-invalid', 'true')
      expect(field(label)).toHaveFocus()
      // The step's own check is never reached, and the page hears about the stop.
      expect(asked).not.toHaveBeenCalled()
      expect(onError).toHaveBeenCalledWith(expect.any(WizardFieldErrors), 'validate')
    })

    it.each([
      ['a text input', 'Code', { code: 'AB' }, 'ABC'],
      ['a textarea', 'Notes', { notes: 'Not Lower' }, 'not lower'],
    ])('goes next once %s matches again', async (_name, label, data, fixed) => {
      open(data)
      fireEvent.click(button('Next'))
      await screen.findByRole('alert')

      type(label, fixed)
      // The stop is lifted as the draft changes, and the field is no longer marked.
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(field(label)).not.toHaveAttribute('aria-invalid', 'true')
      fireEvent.click(button('Next'))
      expect(await screen.findByRole('heading', { name: 'Done' })).toBeVisible()
      expect(asked).toHaveBeenCalledTimes(1)
    })

    it('says what is wrong in each field it marks, when the fields are in a Field', async () => {
      const inFields: WizardStep<Entry>[] = [
        {
          id: 'entry',
          title: 'Entry',
          render: ({ data, setData }) => (
            <>
              <Field label="Code">
                <TextInput
                  pattern="[A-Z]{3}"
                  title="Use three capital letters."
                  value={data.code}
                  onChange={(event) => setData({ ...data, code: event.target.value })}
                />
              </Field>
              <Field label="Notes">
                <Textarea
                  pattern="[a-z ]+"
                  title="Lower case words only."
                  value={data.notes}
                  onChange={(event) => setData({ ...data, notes: event.target.value })}
                />
              </Field>
            </>
          ),
        },
        { id: 'done', title: 'Done', render: () => <p>All set</p> },
      ]
      open({ code: 'AB', notes: 'Not Lower' }, { steps: inFields })
      // Nothing is said while the person has not been asked to, even about a value that is wrong.
      expect(screen.queryByText('Use three capital letters.')).not.toBeInTheDocument()
      fireEvent.click(button('Next'))
      await screen.findByText('Fix what is marked below to continue.')

      // The bar says what to do; each field says what is wrong with it.
      expect(screen.getByText('Use three capital letters.')).toHaveAttribute('role', 'alert')
      expect(screen.getByText('Lower case words only.')).toHaveAttribute('role', 'alert')
      expect(field('Code')).toHaveAccessibleDescription('Use three capital letters.')
      expect(field('Code')).toHaveFocus()

      type('Code', 'ABC')
      expect(screen.queryByText('Use three capital letters.')).not.toBeInTheDocument()
      expect(screen.getByText('Lower case words only.')).toBeInTheDocument()
    })

    it('marks every field that is wrong, and takes focus to the first of them', async () => {
      open({ code: 'AB', notes: 'Not Lower' })
      fireEvent.click(button('Next'))
      await screen.findByRole('alert')

      expect(field('Code')).toHaveAttribute('aria-invalid', 'true')
      expect(field('Notes')).toHaveAttribute('aria-invalid', 'true')
      expect(field('Code')).toHaveFocus()
    })

    it('goes next when every pattern is met, and an empty field is not wrong', async () => {
      open({ code: '', notes: '' })
      fireEvent.click(button('Next'))
      expect(await screen.findByRole('heading', { name: 'Done' })).toBeVisible()
      expect(asked).toHaveBeenCalledTimes(1)
    })

    it('asks only about the pattern, so a field that is held is always one that is marked', async () => {
      // An empty value passes a pattern, and the wizard does not ask `required` of a field.
      const lone = (own: { required?: boolean; type?: string }): WizardStep<Entry>[] => [
        {
          ...withPatterns()[0],
          render: ({ data }) => (
            <TextInput
              aria-label="Code"
              pattern="[A-Z]{3}"
              value={data.code}
              onChange={() => undefined}
              {...own}
            />
          ),
        },
        withPatterns()[1],
      ]
      for (const own of [{ required: true }, { type: 'email' }]) {
        const { unmount } = render(
          <Wizard
            steps={lone(own)}
            initialData={{ ...start, code: '' }}
            onSubmit={vi.fn()}
            onError={vi.fn()}
          />,
        )
        fireEvent.click(button('Next'))
        expect(await screen.findByRole('heading', { name: 'Done' })).toBeVisible()
        unmount()
      }
    })

    it('does not go next on Enter in a field either', async () => {
      open({ code: 'AB' })
      const user = userEvent.setup()
      await user.click(field('Code'))
      await user.keyboard('{Enter}')

      expect(await screen.findByRole('alert')).toBeVisible()
      expect(screen.getByRole('heading', { name: 'Entry' })).toBeVisible()
      expect(asked).not.toHaveBeenCalled()
    })

    it('holds Finish on the last step, and saves once the pattern is met', async () => {
      const { onSubmit } = open({ code: 'AB' }, { steps: [withPatterns()[0]] })
      fireEvent.click(button('Finish'))

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Fix what is marked below to continue.',
      )
      expect(onSubmit).not.toHaveBeenCalled()

      type('Code', 'ABC')
      fireEvent.click(button('Finish'))
      await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    })

    it('holds the final check back as well, so it is not asked to look at a draft that is wrong', async () => {
      const validate = vi.fn()
      open({ code: 'AB' }, { steps: [withPatterns()[0]], validate })
      fireEvent.click(button('Finish'))
      await screen.findByRole('alert')
      expect(validate).not.toHaveBeenCalled()
    })

    it('does not hold a field that cannot be edited', async () => {
      const locked: WizardStep<Entry>[] = [
        {
          ...withPatterns()[0],
          render: ({ data }) => (
            <>
              <TextInput aria-label="Code" pattern="[A-Z]{3}" value={data.code} disabled />
              <Textarea aria-label="Notes" pattern="[a-z ]+" value={data.notes} readOnly />
            </>
          ),
        },
        withPatterns()[1],
      ]
      open({ code: 'AB', notes: 'Not Lower' }, { steps: locked })
      fireEvent.click(button('Next'))
      expect(await screen.findByRole('heading', { name: 'Done' })).toBeVisible()
    })

    it('does not hold Save progress, which never validates', async () => {
      const onSaveProgress = vi.fn()
      open({ code: 'AB' }, { onSaveProgress })

      fireEvent.click(button('Save progress'))
      expect(await screen.findByText('Progress saved')).toBeVisible()
      expect(onSaveProgress).toHaveBeenCalledWith({ ...start, code: 'AB' }, expect.anything(), {
        step: 'entry',
      })
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('holds picking a later step in the stepper, as it holds Next', async () => {
      open({ code: 'AB' }, { stepNavigation: 'any' })

      fireEvent.click(pick('Done'))
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Fix what is marked below to continue.',
      )
      expect(screen.getByRole('heading', { name: 'Entry' })).toBeVisible()
      expect(field('Code')).toHaveAttribute('aria-invalid', 'true')
      expect(asked).not.toHaveBeenCalled()
    })

    it('lets a jump from code go, and remembers the step it leaves, so Finish sends the person back', async () => {
      const skipAhead: WizardStep<Entry>[] = [
        {
          ...withPatterns()[0],
          render: (context) => (
            <>
              {withPatterns()[0].render(context)}
              <button type="button" onClick={() => context.goTo('done')}>
                Skip ahead
              </button>
            </>
          ),
        },
        withPatterns()[1],
      ]
      const { onSubmit } = open({ code: 'AB' }, { steps: skipAhead })
      fireEvent.click(button('Skip ahead'))
      expect(await screen.findByText('All set')).toBeVisible()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()

      // The value that was left is not saved: Finish goes back to it, with the field marked.
      fireEvent.click(button('Finish'))
      expect(await screen.findByRole('heading', { name: 'Entry' })).toBeVisible()
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Fix what is marked below to continue.',
      )
      expect(field('Code')).toHaveAttribute('aria-invalid', 'true')
      expect(onSubmit).not.toHaveBeenCalled()
    })

    it('forgets the stop when the person goes back to another step', async () => {
      open({ code: 'AB' }, { steps: afterAnIntro(), stepNavigation: 'any' })
      fireEvent.click(button('Next'))
      fireEvent.click(button('Next'))
      await screen.findByRole('alert')

      fireEvent.click(button('Back'))
      expect(await screen.findByRole('heading', { name: 'Intro' })).toBeVisible()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })
  })

  describe('a step left with a broken pattern', () => {
    type Entry = { code: string; strict: boolean }
    const asked = vi.fn()

    /** An intro with a switch for how strict the code must be, the entry, then the end. */
    const strictness = (): WizardStep<Entry>[] => [
      {
        id: 'intro',
        title: 'Intro',
        render: ({ data, setData }) => (
          <label>
            Strict
            <input
              type="checkbox"
              checked={data.strict}
              onChange={(event) => setData({ ...data, strict: event.target.checked })}
            />
          </label>
        ),
      },
      {
        id: 'entry',
        title: 'Entry',
        validate: asked,
        render: ({ data, setData }) => (
          <TextInput
            aria-label="Code"
            pattern={data.strict ? '[A-Z]{3}' : '.*'}
            value={data.code}
            onChange={(event) => setData({ ...data, code: event.target.value })}
          />
        ),
      },
      { id: 'done', title: 'Done', render: () => <p>All set</p> },
    ]
    const heading = (name: string) => screen.findByRole('heading', { name })
    const open = (
      data: Partial<Entry>,
      props: Partial<Pick<WizardProps<Entry>, 'steps' | 'stepNavigation'>> = {},
    ) => {
      asked.mockClear()
      const onSubmit = vi.fn()
      render(
        <Wizard
          steps={strictness()}
          initialData={{ code: 'AB', strict: true, ...data }}
          onSubmit={onSubmit}
          onError={vi.fn()}
          stepNavigation="any"
          {...props}
        />,
      )
      return { onSubmit }
    }
    /** Over to the entry, then back to the intro, leaving the entry as it is. */
    const leaveEntry = async () => {
      fireEvent.click(button('Next'))
      await heading('Entry')
      fireEvent.click(button('Back'))
      await heading('Intro')
    }

    it('sends the person back to it when they pick a later step, and marks its fields', async () => {
      open({})
      await leaveEntry()

      fireEvent.click(pick('Done'))
      expect(await heading('Entry')).toBeVisible()
      expect(screen.queryByText('All set')).not.toBeInTheDocument()
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Fix what is marked below to continue.',
      )
      const code = screen.getByLabelText('Code')
      expect(code).toHaveAttribute('aria-invalid', 'true')
      expect(code).toHaveFocus()
      expect(asked).not.toHaveBeenCalled()

      // Fixed, it is let go: leaving it and picking on again is not sent back to it.
      fireEvent.change(code, { target: { value: 'ABC' } })
      fireEvent.click(button('Back'))
      await heading('Intro')
      fireEvent.click(pick('Done'))
      expect(await heading('Done')).toBeVisible()
    })

    it('lets Next go on to the broken step itself, which is as far as it can go', async () => {
      open({})
      await leaveEntry()
      fireEvent.click(button('Next'))
      expect(await heading('Entry')).toBeVisible()
      // Nothing is marked yet: the person is on their way to the field, not past it.
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('does not hold going back, or a step that was left whole', async () => {
      open({ strict: false })
      await leaveEntry()
      fireEvent.click(pick('Done'))
      expect(await heading('Done')).toBeVisible()
    })

    it('goes back to an earlier step without being held, wherever the broken one is', async () => {
      open({})
      fireEvent.click(pick('Entry'))
      await heading('Entry')
      fireEvent.click(pick('Intro'))
      expect(await heading('Intro')).toBeVisible()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    })

    it('forgets a step whose pattern no longer fails when the person comes to it', async () => {
      open({})
      await leaveEntry()
      // The switch is how the entry's pattern was decided, so turning it off mends the entry.
      fireEvent.click(screen.getByLabelText('Strict'))

      fireEvent.click(pick('Done'))
      expect(await heading('Entry')).toBeVisible()
      expect(screen.queryByRole('alert')).not.toBeInTheDocument()
      expect(screen.getByLabelText('Code')).not.toHaveAttribute('aria-invalid', 'true')

      fireEvent.click(button('Next'))
      expect(await heading('Done')).toBeVisible()
    })

    it('does not send the person to a step the draft has since left out', async () => {
      const skipping = strictness().map((step) =>
        step.id === 'entry' ? { ...step, skip: (data: Entry) => !data.strict } : step,
      )
      open({}, { steps: skipping })
      await leaveEntry()
      fireEvent.click(screen.getByLabelText('Strict'))

      fireEvent.click(pick('Done'))
      expect(await heading('Done')).toBeVisible()
    })
  })

  describe('a pattern field the person cannot see', () => {
    type Entry = { code: string }
    const draw = Object.getOwnPropertyDescriptor(Element.prototype, 'checkVisibility')

    /** jsdom draws nothing, so say what a browser would: a `hidden` part and a closed section are not drawn. */
    beforeEach(() => {
      Object.defineProperty(Element.prototype, 'checkVisibility', {
        configurable: true,
        value(this: Element) {
          if (this.closest('[hidden]')) return false
          for (
            let section = this.closest('details');
            section;
            section = section.parentElement?.closest('details') ?? null
          ) {
            if (!section.open && !this.closest('summary')) return false
          }
          return true
        },
      })
    })
    afterEach(() => {
      if (draw) Object.defineProperty(Element.prototype, 'checkVisibility', draw)
      else delete (Element.prototype as { checkVisibility?: unknown }).checkVisibility
    })

    const around =
      (wrap: (field: ReactNode) => ReactNode): WizardStep<Entry>['render'] =>
      ({ data, setData }) =>
        wrap(
          <TextInput
            aria-label="Code"
            pattern="[A-Z]{3}"
            value={data.code}
            onChange={(event) => setData({ code: event.target.value })}
          />,
        )
    const open = (render_: WizardStep<Entry>['render']) =>
      render(
        <Wizard
          steps={[
            { id: 'entry', title: 'Entry', render: render_ },
            { id: 'done', title: 'Done', render: () => <p>All set</p> },
          ]}
          initialData={{ code: 'AB' }}
          onSubmit={vi.fn()}
          onError={vi.fn()}
        />,
      )

    it('does not hold the step on a field that is not drawn, which nothing could mark', async () => {
      open(around((field) => <div hidden>{field}</div>))
      fireEvent.click(button('Next'))
      expect(await screen.findByRole('heading', { name: 'Done' })).toBeVisible()
    })

    it('opens a closed section that holds the broken field, so it can be marked and reached', async () => {
      open(
        around((field) => (
          <details>
            <summary>More</summary>
            {field}
          </details>
        )),
      )
      const section = screen.getByText('More').closest('details')!
      expect(section.open).toBe(false)

      fireEvent.click(button('Next'))
      expect(await screen.findByRole('alert')).toBeVisible()
      expect(section.open).toBe(true)
      expect(screen.getByLabelText('Code')).toHaveAttribute('aria-invalid', 'true')
      expect(screen.getByLabelText('Code')).toHaveFocus()
    })

    it('leaves a section closed when opening it would not bring the field into view', async () => {
      open(
        around((field) => (
          <details>
            <summary>More</summary>
            <div hidden>{field}</div>
          </details>
        )),
      )
      const section = screen.getByText('More').closest('details')!
      fireEvent.click(button('Next'))
      expect(await screen.findByRole('heading', { name: 'Done' })).toBeVisible()
      expect(section.open).toBe(false)
    })

    it('asks a field in the summary of a closed section, which is always drawn', async () => {
      open(
        around((field) => (
          <details>
            <summary>{field}</summary>
          </details>
        )),
      )
      fireEvent.click(button('Next'))
      expect(await screen.findByRole('alert')).toBeVisible()
    })
  })

  describe('starting on a step, and moving from outside', () => {
    type Journey = { name: string; email: string; plan: string; skipContact: boolean }
    const draft: Journey = {
      name: 'Ada',
      email: 'ada@example.com',
      plan: 'pro',
      skipContact: false,
    }
    /** What a step's own button was told by `goTo`. */
    const said = vi.fn()
    const checkAccount = vi.fn((data: Journey) => {
      if (!data.name.trim()) throw new Error('Enter a name.')
    })

    /** Four steps: the account has a check, the contact a pattern, and the contact can skip itself. */
    const journey = (): WizardStep<Journey>[] => [
      {
        id: 'account',
        title: 'Account',
        validate: checkAccount,
        render: ({ data, setData }) => (
          <TextInput
            aria-label="Name"
            value={data.name}
            onChange={(event) => setData({ ...data, name: event.target.value })}
          />
        ),
      },
      {
        id: 'contact',
        title: 'Contact',
        skip: (data) => data.skipContact,
        render: ({ data, setData }) => (
          <>
            <TextInput
              aria-label="Email"
              pattern="[^@\s]+@[^@\s]+\.[^@\s]+"
              value={data.email}
              onChange={(event) => setData({ ...data, email: event.target.value })}
            />
            <label>
              Skip contact
              <input
                type="checkbox"
                checked={data.skipContact}
                onChange={(event) => setData({ ...data, skipContact: event.target.checked })}
              />
            </label>
          </>
        ),
      },
      {
        id: 'plan',
        title: 'Plan',
        render: ({ data, setData, goTo }) => (
          <>
            <TextInput
              aria-label="Plan"
              value={data.plan}
              onChange={(event) => setData({ ...data, plan: event.target.value })}
            />
            <label>
              Skip contact
              <input
                type="checkbox"
                checked={data.skipContact}
                onChange={(event) => setData({ ...data, skipContact: event.target.checked })}
              />
            </label>
            <button type="button" onClick={() => said(goTo('review', { returnTo: 'nowhere' }))}>
              Jump
            </button>
            <button type="button" onClick={() => said(goTo('nowhere'))}>
              Jump nowhere
            </button>
          </>
        ),
      },
      { id: 'review', title: 'Review', render: () => <p>Check it</p> },
    ]
    type Extra = Partial<
      Pick<
        WizardProps<Journey>,
        'steps' | 'initialStep' | 'stepNavigation' | 'onStepChange' | 'returnLabel'
      >
    >
    const handle = () => createRef<WizardHandle>()
    const open = (data: Partial<Journey> = {}, props: Extra = {}, ref = handle()) => {
      const onSubmit = vi.fn()
      const view = render(
        <Wizard
          ref={ref}
          steps={journey()}
          initialData={{ ...draft, ...data }}
          onSubmit={onSubmit}
          onError={vi.fn()}
          {...props}
        />,
      )
      return { ref, onSubmit, ...view }
    }
    const heading = (name: string) => screen.findByRole('heading', { name })
    const jump = (
      ref: RefObject<WizardHandle | null>,
      ...args: Parameters<WizardHandle['goTo']>
    ) => {
      let moved: boolean | undefined
      act(() => {
        moved = ref.current?.goTo(...args)
      })
      return moved
    }

    it('supports a state setter as the callback ref without a render loop', () => {
      function Host() {
        const [wizard, setWizard] = useState<WizardHandle | null>(null)
        return (
          <>
            <span>Current: {wizard?.step}</span>
            <Wizard ref={setWizard} steps={journey()} initialData={draft} onSubmit={vi.fn()} />
          </>
        )
      }
      render(<Host />)
      expect(screen.getByText('Current: account')).toBeInTheDocument()
    })

    describe('starting on a step', () => {
      it('starts there, with the steps before it done and reachable, and says nothing of the start', async () => {
        const onStepChange = vi.fn()
        open({}, { initialStep: 'plan', stepNavigation: 'visited', onStepChange })

        expect(await heading('Plan')).toBeVisible()
        expect(button('Back')).toBeVisible()
        expect(button('Next')).toBeVisible()
        // The ones before are passed, so they can be picked; the one after has not been in view.
        expect(pick('Account')).toBeEnabled()
        expect(pick('Contact')).toBeEnabled()
        expect(
          within(screen.getByRole('list', { name: 'Steps' })).queryByRole('button', {
            name: /Review/,
          }),
        ).toBeNull()
        expect(screen.getByRole('list', { name: 'Steps' })).toHaveTextContent('Account, completed')
        expect(onStepChange).not.toHaveBeenCalled()
      })

      it.each([
        ['an id that is not a step', { initialStep: 'nowhere' }, {}],
        ['a step the draft skips', { initialStep: 'contact' }, { skipContact: true }],
      ])('starts on the first step for %s', async (_name, props, data) => {
        open(data, props)
        expect(await heading('Account')).toBeVisible()
        expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument()
        // It is where it starts, not a step that was left, so nothing takes focus.
        expect(screen.getByRole('heading', { name: 'Account' })).not.toHaveFocus()
      })

      it('goes back from the step it started on, and on to the end', async () => {
        const { onSubmit } = open({}, { initialStep: 'review' })
        expect(await heading('Review')).toBeVisible()
        fireEvent.click(button('Back'))
        expect(await heading('Plan')).toBeVisible()
        fireEvent.click(button('Next'))
        expect(await heading('Review')).toBeVisible()
        fireEvent.click(button('Finish'))
        await vi.waitFor(() => expect(onSubmit).toHaveBeenCalledWith(draft, expect.anything()))
      })

      it('starts there once the draft has loaded', async () => {
        const loaded = deferred<Journey>()
        render(
          <Wizard
            steps={journey()}
            loadData={() => loaded.promise}
            initialStep="contact"
            onSubmit={vi.fn()}
          />,
        )
        expect(screen.getByText('Loading…')).toBeVisible()
        await act(() => loaded.resolve(draft))
        expect(await heading('Contact')).toBeVisible()
      })
    })

    describe('moving it from outside', () => {
      it('jumps to a step, and the handle names the step in view', async () => {
        const { ref } = open()
        expect(ref.current?.step).toBe('account')

        expect(jump(ref, 'plan')).toBe(true)
        expect(await heading('Plan')).toBeVisible()
        expect(ref.current?.step).toBe('plan')
        // Focus goes to the new step's heading, as it does for Next.
        expect(screen.getByRole('heading', { name: 'Plan' })).toHaveFocus()
      })

      it('says it is there when the step is already in view, and does not move', async () => {
        const { ref } = open()
        expect(jump(ref, 'account')).toBe(true)
        expect(await heading('Account')).toBeVisible()
      })

      it('says no for an unknown step, a step the draft skips, and while a check is running', async () => {
        const slow = deferred<void>()
        const steps = journey()
        steps[0] = { ...steps[0], validate: () => slow.promise }
        const { ref } = open({ skipContact: true }, { steps })

        expect(jump(ref, 'nowhere')).toBe(false)
        expect(jump(ref, 'contact')).toBe(false)
        expect(screen.getByRole('heading', { name: 'Account' })).toBeVisible()

        fireEvent.click(button('Next'))
        await screen.findByRole('button', { name: 'Validating…' })
        expect(jump(ref, 'review')).toBe(false)
        await act(() => slow.resolve())
        expect(await heading('Plan')).toBeVisible()
      })

      it('is not held by a pattern the step it leaves breaks, which Next then sends the person back to', async () => {
        const { ref } = open({ email: 'not an email' }, { initialStep: 'contact' })
        await heading('Contact')

        // From outside, the person was not asking to go on, so they are let go.
        expect(jump(ref, 'plan')).toBe(true)
        expect(await heading('Plan')).toBeVisible()
        expect(screen.queryByRole('alert')).not.toBeInTheDocument()

        // But the value is remembered: going on from here sends them back to mend it.
        fireEvent.click(button('Next'))
        expect(await heading('Contact')).toBeVisible()
        expect(await screen.findByRole('alert')).toHaveTextContent(
          'Fix what is marked below to continue.',
        )
        expect(screen.getByLabelText('Email')).toHaveAttribute('aria-invalid', 'true')
      })

      it('does not hold the stepper, which a person drives, any less', async () => {
        open({ email: 'not an email' }, { initialStep: 'contact', stepNavigation: 'any' })
        await heading('Contact')
        fireEvent.click(pick('Review'))
        expect(await screen.findByRole('alert')).toBeVisible()
        expect(screen.getByRole('heading', { name: 'Contact' })).toBeVisible()
      })
    })

    describe('telling the page where the person is', () => {
      it('says each step the wizard changes to, however it got there', async () => {
        const onStepChange = vi.fn()
        const { ref } = open({}, { stepNavigation: 'any', onStepChange })

        fireEvent.click(button('Next'))
        await heading('Contact')
        fireEvent.click(button('Back'))
        await heading('Account')
        fireEvent.click(pick('Plan'))
        await heading('Plan')
        jump(ref, 'review')
        await heading('Review')

        expect(onStepChange.mock.calls).toEqual([['contact'], ['account'], ['plan'], ['review']])
      })

      it('says nothing when a jump ends where it is', async () => {
        const onStepChange = vi.fn()
        const { ref } = open({}, { onStepChange })
        jump(ref, 'account')
        expect(onStepChange).not.toHaveBeenCalled()
      })
    })

    describe('when the step in view goes away', () => {
      it('lands on the step that was next, and does not go back when the step returns', async () => {
        const onStepChange = vi.fn()
        open({}, { initialStep: 'contact', onStepChange })
        await heading('Contact')

        fireEvent.click(screen.getByLabelText('Skip contact'))
        // Not the first step, as before: the one that came after it.
        expect(await heading('Plan')).toBeVisible()
        expect(screen.getByRole('heading', { name: 'Plan' })).toHaveFocus()
        expect(onStepChange.mock.calls).toEqual([['plan']])

        // The contact is back in the order, and the person stays where they are.
        fireEvent.click(screen.getByLabelText('Skip contact'))
        expect(screen.getByRole('heading', { name: 'Plan' })).toBeVisible()
        expect(onStepChange).toHaveBeenCalledTimes(1)
        fireEvent.click(button('Back'))
        expect(await heading('Contact')).toBeVisible()
      })

      it('does not carry a way back over to the step it lands on', async () => {
        const { ref } = open({}, { initialStep: 'review' })
        await heading('Review')
        jump(ref, 'contact', { returnTo: 'review' })
        await heading('Contact')

        fireEvent.click(screen.getByLabelText('Skip contact'))
        expect(await heading('Plan')).toBeVisible()
        // The way back was for the contact, which is gone: this is an ordinary step.
        expect(button('Next')).toBeVisible()
      })

      it('lands on the step before when none is left after it', async () => {
        const steps = journey()
        steps[3] = { ...steps[3], skip: (data) => data.skipContact }
        steps[2] = { ...steps[2], skip: (data) => data.skipContact }
        const { rerender, ref } = open({}, { initialStep: 'plan', steps })
        await heading('Plan')
        rerender(
          <Wizard ref={ref} steps={[steps[0], steps[1]]} initialData={draft} onSubmit={vi.fn()} />,
        )
        expect(await heading('Contact')).toBeVisible()
      })

      it('follows a change to the steps the page passes, and does not take focus from outside', async () => {
        const { rerender, ref } = open({}, { initialStep: 'contact' })
        await heading('Contact')
        const outside = document.createElement('button')
        document.body.append(outside)
        outside.focus()

        const fewer = journey().filter((item) => item.id === 'account' || item.id === 'review')
        rerender(<Wizard ref={ref} steps={fewer} initialData={draft} onSubmit={vi.fn()} />)
        // Contact and Plan are gone, so the next one that remains is the Review.
        expect(await heading('Review')).toBeVisible()
        expect(outside).toHaveFocus()

        rerender(<Wizard ref={ref} steps={journey()} initialData={draft} onSubmit={vi.fn()} />)
        expect(screen.getByRole('heading', { name: 'Review' })).toBeVisible()
        outside.remove()
      })
    })

    describe('coming back after a jump', () => {
      it('goes back to the step it came from on Next, which says so', async () => {
        const { ref } = open({}, { initialStep: 'review' })
        await heading('Review')

        jump(ref, 'contact', { returnTo: 'review' })
        expect(await heading('Contact')).toBeVisible()
        expect(screen.queryByRole('button', { name: 'Next' })).not.toBeInTheDocument()
        fireEvent.click(button('Back to Review'))
        expect(await heading('Review')).toBeVisible()
        // It is over: on the review the button is Finish again, and nothing is kept.
        expect(button('Finish')).toBeVisible()
      })

      it("runs the step's own check first, and stays if it fails", async () => {
        checkAccount.mockClear()
        const { ref } = open({ name: '' }, { initialStep: 'review' })
        await heading('Review')

        jump(ref, 'account', { returnTo: 'review' })
        await heading('Account')
        fireEvent.click(button('Back to Review'))
        expect(await screen.findByRole('alert')).toHaveTextContent('Enter a name.')
        expect(screen.getByRole('heading', { name: 'Account' })).toBeVisible()
        expect(checkAccount).toHaveBeenCalledTimes(1)

        fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Ada' } })
        fireEvent.click(button('Back to Review'))
        expect(await heading('Review')).toBeVisible()
      })

      it('uses the words the page gives for it', async () => {
        const { ref } = open(
          {},
          { initialStep: 'review', returnLabel: (title) => `Done, to ${title.toLowerCase()}` },
        )
        await heading('Review')
        jump(ref, 'plan', { returnTo: 'review' })
        expect(await screen.findByRole('button', { name: 'Done, to review' })).toBeVisible()
      })

      it('ends when the person goes back, or picks a step, and Next is Next again', async () => {
        const { ref } = open({}, { initialStep: 'review', stepNavigation: 'any' })
        await heading('Review')
        jump(ref, 'plan', { returnTo: 'review' })
        await heading('Plan')

        fireEvent.click(button('Back'))
        await heading('Contact')
        fireEvent.click(button('Next'))
        expect(await heading('Plan')).toBeVisible()
        // On the same step as before, but no longer coming back to the review.
        expect(button('Next')).toBeVisible()
      })

      it('is ignored for a step that is not further on, or is not a step', async () => {
        const { ref } = open({}, { initialStep: 'review' })
        await heading('Review')

        jump(ref, 'contact', { returnTo: 'account' })
        expect(await heading('Contact')).toBeVisible()
        expect(button('Next')).toBeVisible()

        jump(ref, 'plan', { returnTo: 'nowhere' })
        expect(await heading('Plan')).toBeVisible()
        expect(button('Next')).toBeVisible()
      })

      it("is told by a step's own button whether it moved, and a way back that is not one is ignored", async () => {
        said.mockClear()
        open({}, { initialStep: 'plan' })
        await heading('Plan')

        fireEvent.click(button('Jump nowhere'))
        expect(said).toHaveBeenLastCalledWith(false)
        expect(screen.getByRole('heading', { name: 'Plan' })).toBeVisible()

        fireEvent.click(button('Jump'))
        expect(await heading('Review')).toBeVisible()
        expect(said).toHaveBeenLastCalledWith(true)
        expect(button('Finish')).toBeVisible()
      })

      it('ignores a way back to a step that is not further on, and to the step it is on', async () => {
        const { ref } = open({}, { initialStep: 'review' })
        await heading('Review')

        // Earlier than the step jumped to: Next stays Next.
        jump(ref, 'plan', { returnTo: 'account' })
        await heading('Plan')
        expect(button('Next')).toBeVisible()
        expect(screen.queryByRole('button', { name: 'Back to Account' })).not.toBeInTheDocument()

        // The step itself: there is nowhere further to come back to.
        jump(ref, 'plan', { returnTo: 'plan' })
        expect(button('Next')).toBeVisible()
      })

      it('is set on the step already in view as well', async () => {
        const { ref } = open({}, { initialStep: 'plan' })
        await heading('Plan')
        expect(button('Next')).toBeVisible()

        expect(jump(ref, 'plan', { returnTo: 'review' })).toBe(true)
        expect(await screen.findByRole('button', { name: 'Back to Review' })).toBeVisible()
      })

      it('goes through a step that was left broken on the way, and still comes back', async () => {
        const { ref } = open({ email: 'not an email' }, { initialStep: 'contact' })
        await heading('Contact')
        jump(ref, 'plan', { returnTo: 'review' })
        await heading('Plan')

        // The broken contact is in the way: the person is sent there, with the way back kept.
        fireEvent.click(button('Back to Review'))
        expect(await heading('Contact')).toBeVisible()
        expect(await screen.findByRole('alert')).toBeVisible()
        expect(button('Back to Review')).toBeVisible()

        fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'ada@example.com' } })
        fireEvent.click(button('Back to Review'))
        expect(await heading('Review')).toBeVisible()
      })
    })
  })

  describe('closing a notice', () => {
    const advice = (name: string) => [
      { tone: 'warning' as const, title: 'Looks unfinished', body: `Add detail to ${name}.` },
    ]
    const withNotices = (notices: WizardStep<Draft>['notices']): WizardStep<Draft>[] => [
      { ...steps[0], notices },
      steps[1],
    ]

    it('has a close button by default, named by dismissNoticeLabel, and closing hides the notice', () => {
      render(
        <Wizard
          steps={withNotices(() => advice('it'))}
          initialData={{ name: '' }}
          onSubmit={vi.fn()}
          dismissNoticeLabel="Close this notice"
        />,
      )
      fireEvent.click(button('Close this notice'))
      expect(screen.queryByText('Looks unfinished')).not.toBeInTheDocument()
      // The button that was pressed is gone, so focus lands on the step's heading.
      expect(screen.getByRole('heading', { name: 'Details' })).toHaveFocus()
    })

    it('leaves a notice with dismissible={false} without a close button', () => {
      render(
        <Wizard
          steps={withNotices(() => [{ title: 'Cannot be renamed', dismissible: false }])}
          initialData={{ name: '' }}
          onSubmit={vi.fn()}
        />,
      )
      expect(screen.getByText('Cannot be renamed')).toBeVisible()
      expect(screen.queryByRole('button', { name: 'Dismiss notice' })).not.toBeInTheDocument()
    })

    it('stays closed while the same words show, even after leaving the step and coming back', () => {
      render(
        <Wizard
          steps={withNotices(() => advice('it'))}
          initialData={{ name: '' }}
          onSubmit={vi.fn()}
        />,
      )
      fireEvent.click(button('Dismiss notice'))
      fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'Ada' } })
      expect(screen.queryByText('Looks unfinished')).not.toBeInTheDocument()
      fireEvent.click(button('Next'))
      fireEvent.click(button('Back'))
      expect(screen.queryByText('Looks unfinished')).not.toBeInTheDocument()
    })

    it('shows again when its words change', () => {
      render(
        <Wizard
          steps={withNotices(({ name }) => advice(name || 'it'))}
          initialData={{ name: '' }}
          onSubmit={vi.fn()}
        />,
      )
      fireEvent.click(button('Dismiss notice'))
      fireEvent.change(screen.getByRole('textbox', { name: 'Name' }), { target: { value: 'Ada' } })
      expect(screen.getByText('Add detail to Ada.')).toBeVisible()
    })

    it('keeps a named notice closed through a change of words, and shows it again once the draft stops asking and asks again', () => {
      render(
        <Wizard
          steps={withNotices(({ name }) =>
            name === 'x' ? [] : [{ id: 'detail', title: 'Looks unfinished', body: `For ${name}` }],
          )}
          initialData={{ name: '' }}
          onSubmit={vi.fn()}
        />,
      )
      const name = screen.getByRole('textbox', { name: 'Name' })
      fireEvent.click(button('Dismiss notice'))
      fireEvent.change(name, { target: { value: 'Ada' } })
      expect(screen.queryByText('Looks unfinished')).not.toBeInTheDocument()
      // The draft stops asking for it, then asks again: a new notice.
      fireEvent.change(name, { target: { value: 'x' } })
      fireEvent.change(name, { target: { value: 'Ada' } })
      expect(screen.getByText('Looks unfinished')).toBeVisible()
    })

    it('closes one notice and leaves the others', () => {
      render(
        <Wizard
          steps={withNotices(() => [{ title: 'First notice' }, { title: 'Second notice' }])}
          initialData={{ name: '' }}
          onSubmit={vi.fn()}
        />,
      )
      fireEvent.click(screen.getAllByRole('button', { name: 'Dismiss notice' })[0])
      expect(screen.queryByText('First notice')).not.toBeInTheDocument()
      expect(screen.getByText('Second notice')).toBeVisible()
    })

    it('never closes an error', async () => {
      render(
        <Wizard
          steps={[
            {
              ...steps[0],
              validate: () => {
                throw new Error('Name it to continue.')
              },
            },
            steps[1],
          ]}
          initialData={{ name: '' }}
          onSubmit={vi.fn()}
          onError={vi.fn()}
        />,
      )
      fireEvent.click(button('Next'))
      expect(await screen.findByRole('alert')).toHaveTextContent('Name it to continue.')
      expect(screen.queryByRole('button', { name: 'Dismiss notice' })).not.toBeInTheDocument()
    })
  })

  it('holds the final button busy while saving, and quiets everything else', async () => {
    const saved = deferred<void>()
    render(
      <Wizard
        steps={steps}
        initialData={{ name: 'Ada' }}
        stepNavigation="any"
        onSaveProgress={vi.fn()}
        onCancel={vi.fn()}
        onSubmit={() => saved.promise}
        submittingLabel="Creating…"
      />,
    )
    fireEvent.click(button('Next'))
    fireEvent.click(button('Finish'))

    const busy = button('Creating…')
    expect(busy).toHaveAttribute('aria-busy', 'true')
    // Not natively disabled, so it keeps focus; a press does nothing.
    expect(busy).toHaveAttribute('aria-disabled', 'true')
    expect(busy).not.toBeDisabled()
    for (const name of ['Cancel', 'Save progress', 'Back']) expect(button(name)).toBeDisabled()
    expect(within(screen.getByRole('list', { name: 'Steps' })).queryAllByRole('button')).toEqual([])

    await act(() => saved.resolve())
    expect(await screen.findByText('Changes saved.')).toBeVisible()
  })

  it('says it is saving progress on the Save progress button, and holds the rest', async () => {
    const kept = deferred<void>()
    render(
      <Wizard
        steps={steps}
        initialData={{ name: 'Ada' }}
        onSaveProgress={() => kept.promise}
        onSubmit={vi.fn()}
      />,
    )
    fireEvent.click(button('Save progress'))
    const saving = button('Saving…')
    expect(saving).toHaveAttribute('aria-busy', 'true')
    expect(button('Next')).toBeDisabled()
    await act(() => kept.resolve())
    expect(await screen.findByText('Progress saved')).toBeVisible()
  })
})
