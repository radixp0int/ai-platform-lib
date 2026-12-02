import { createRef } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { UiSizeProvider } from '../../lib/uiSize'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './accordion'

const sections = (extra: Record<string, unknown> = {}) => (
  <>
    <AccordionItem value="a">
      <AccordionTrigger>Alpha</AccordionTrigger>
      <AccordionContent>Alpha body</AccordionContent>
    </AccordionItem>
    <AccordionItem value="b" {...extra}>
      <AccordionTrigger>Beta</AccordionTrigger>
      <AccordionContent>Beta body</AccordionContent>
    </AccordionItem>
    <AccordionItem value="c">
      <AccordionTrigger>Gamma</AccordionTrigger>
      <AccordionContent>Gamma body</AccordionContent>
    </AccordionItem>
  </>
)

const trigger = (name: string) => screen.getByRole('button', { name: new RegExp(name) })
const expanded = (name: string) => trigger(name).getAttribute('aria-expanded') === 'true'

describe('Accordion single', () => {
  it('opens one section, and closes it again', async () => {
    render(<Accordion>{sections()}</Accordion>)
    expect(expanded('Alpha')).toBe(false)
    await userEvent.click(trigger('Alpha'))
    expect(expanded('Alpha')).toBe(true)
    await userEvent.click(trigger('Alpha'))
    expect(expanded('Alpha')).toBe(false)
  })

  it('has one open at a time', async () => {
    render(<Accordion>{sections()}</Accordion>)
    await userEvent.click(trigger('Alpha'))
    await userEvent.click(trigger('Beta'))
    expect(expanded('Alpha')).toBe(false)
    expect(expanded('Beta')).toBe(true)
  })

  it('starts on its defaultValue, and reports the value or null', async () => {
    const onValueChange = vi.fn()
    render(
      <Accordion defaultValue="a" onValueChange={onValueChange}>
        {sections()}
      </Accordion>,
    )
    expect(expanded('Alpha')).toBe(true)
    await userEvent.click(trigger('Beta'))
    expect(onValueChange).toHaveBeenLastCalledWith('b')
    await userEvent.click(trigger('Beta'))
    expect(onValueChange).toHaveBeenLastCalledWith(null)
  })

  it('can refuse to close the open section', async () => {
    render(
      <Accordion defaultValue="a" collapsible={false}>
        {sections()}
      </Accordion>,
    )
    await userEvent.click(trigger('Alpha'))
    expect(expanded('Alpha')).toBe(true)
  })

  it('shows what it is given when controlled, and only reports a change', async () => {
    const onValueChange = vi.fn()
    render(
      <Accordion value="a" onValueChange={onValueChange}>
        {sections()}
      </Accordion>,
    )
    await userEvent.click(trigger('Beta'))
    expect(onValueChange).toHaveBeenCalledWith('b')
    expect(expanded('Alpha')).toBe(true)
    expect(expanded('Beta')).toBe(false)
  })

  it('has nothing open when controlled with null', () => {
    render(<Accordion value={null}>{sections()}</Accordion>)
    expect(expanded('Alpha')).toBe(false)
  })

  it('works without an onValueChange', async () => {
    render(<Accordion>{sections()}</Accordion>)
    await userEvent.click(trigger('Gamma'))
    expect(expanded('Gamma')).toBe(true)
  })
})

describe('Accordion multiple', () => {
  it('opens several at once, and closes each on its own', async () => {
    const onValueChange = vi.fn()
    render(
      <Accordion type="multiple" onValueChange={onValueChange}>
        {sections()}
      </Accordion>,
    )
    await userEvent.click(trigger('Alpha'))
    await userEvent.click(trigger('Beta'))
    expect(expanded('Alpha') && expanded('Beta')).toBe(true)
    expect(onValueChange).toHaveBeenLastCalledWith(['a', 'b'])
    await userEvent.click(trigger('Alpha'))
    expect(onValueChange).toHaveBeenLastCalledWith(['b'])
    expect(expanded('Alpha')).toBe(false)
  })

  it('starts and stays on what it is given when controlled', async () => {
    const onValueChange = vi.fn()
    render(
      <Accordion type="multiple" value={['a', 'c']} onValueChange={onValueChange}>
        {sections()}
      </Accordion>,
    )
    expect(expanded('Alpha') && expanded('Gamma')).toBe(true)
    await userEvent.click(trigger('Beta'))
    expect(onValueChange).toHaveBeenCalledWith(['a', 'c', 'b'])
  })

  it('works without an onValueChange', async () => {
    render(
      <Accordion type="multiple" defaultValue={['a']}>
        {sections()}
      </Accordion>,
    )
    await userEvent.click(trigger('Beta'))
    expect(expanded('Beta')).toBe(true)
  })
})

describe('Accordion look and parts', () => {
  it('draws a region for each section, hidden from everything while closed', () => {
    render(<Accordion defaultValue="a">{sections()}</Accordion>)
    const open = screen.getByRole('region', { name: 'Alpha' })
    expect(open).not.toHaveAttribute('inert')
    expect(open).toHaveTextContent('Alpha body')
    expect(document.getElementById(trigger('Beta').getAttribute('aria-controls')!)).toHaveAttribute(
      'inert',
    )
  })

  it('marks each item open or closed', () => {
    const { container } = render(<Accordion defaultValue="b">{sections()}</Accordion>)
    const states = [...container.querySelectorAll('.ui-accordion__item')].map((i) =>
      i.getAttribute('data-state'),
    )
    expect(states).toEqual(['closed', 'open', 'closed'])
  })

  it('puts the section titles in headings, at level 3 unless told another', () => {
    const { rerender } = render(<Accordion>{sections()}</Accordion>)
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(3)
    rerender(<Accordion headingLevel={2}>{sections()}</Accordion>)
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(3)
  })

  it('draws a node on a rail when it has one, and tightens in the compact size', () => {
    const { container, rerender } = render(<Accordion>{sections()}</Accordion>)
    expect(container.firstElementChild).not.toHaveAttribute('data-rail')
    expect(container.querySelector('.ui-accordion__node')).toBeNull()
    rerender(
      <UiSizeProvider value="compact">
        <Accordion rail>{sections()}</Accordion>
      </UiSizeProvider>,
    )
    expect(container.firstElementChild).toHaveAttribute('data-rail', 'true')
    expect(container.firstElementChild).toHaveAttribute('data-density', 'compact')
    expect(container.querySelectorAll('.ui-accordion__node')).toHaveLength(3)
  })

  it('shows an icon, a meta line and a summary beside the title', () => {
    render(
      <Accordion>
        <AccordionItem value="a">
          <AccordionTrigger
            icon={<svg data-testid="icon" />}
            meta={<em>3 steps</em>}
            summary="Done"
          >
            Alpha
          </AccordionTrigger>
          <AccordionContent className="body">Text</AccordionContent>
        </AccordionItem>
      </Accordion>,
    )
    expect(screen.getByTestId('icon')).toBeInTheDocument()
    expect(screen.getByText('3 steps')).toBeInTheDocument()
    expect(screen.getByText('Done')).toBeInTheDocument()
    expect(screen.getByText('Text')).toHaveClass('body')
  })

  it('takes a class on the list, an item and a trigger, and attributes on each', () => {
    const { container } = render(
      <Accordion className="list" data-testid="root">
        <AccordionItem value="a" className="item" data-x="1">
          <AccordionTrigger className="trig" data-y="2">
            Alpha
          </AccordionTrigger>
          <AccordionContent data-z="3">Body</AccordionContent>
        </AccordionItem>
      </Accordion>,
    )
    expect(container.firstElementChild).toHaveClass('list')
    expect(container.querySelector('.item')).toHaveAttribute('data-x', '1')
    expect(trigger('Alpha')).toHaveClass('trig')
    expect(trigger('Alpha')).toHaveAttribute('data-y', '2')
  })

  it('hands its element to a ref', () => {
    const object = createRef<HTMLDivElement>()
    const fn = vi.fn()
    const { rerender } = render(<Accordion ref={object}>{sections()}</Accordion>)
    expect(object.current).toBeInstanceOf(HTMLDivElement)
    rerender(<Accordion ref={fn}>{sections()}</Accordion>)
    expect(fn).toHaveBeenCalled()
  })
})

describe('Accordion steps', () => {
  const steps = (status: 'upcoming' | 'current' | 'complete', extra = {}) => (
    <Accordion>
      <AccordionItem value="a">
        <AccordionTrigger step={2} status={status} {...extra}>
          Connect
        </AccordionTrigger>
        <AccordionContent>x</AccordionContent>
      </AccordionItem>
    </Accordion>
  )

  it.each([
    ['upcoming', 'Step 2: '],
    ['current', 'Step 2, current: '],
    ['complete', 'Step 2, done: '],
  ] as const)('says a %s step in words', (status, words) => {
    const { container } = render(steps(status))
    expect(container.querySelector('.sr-only')).toHaveTextContent(words.trim())
    expect(container.querySelector('.sr-only')?.textContent).toBe(words)
    expect(trigger('Connect')).toHaveAttribute('data-status', status)
  })

  it('shows the number, or a tick once done', () => {
    const { container, rerender } = render(steps('current'))
    expect(container.querySelector('.ui-accordion__marker')).toHaveTextContent('2')
    rerender(steps('complete'))
    expect(container.querySelector('.ui-accordion__marker svg')).toBeInTheDocument()
  })

  it('is upcoming unless told otherwise, and words the step as it is told to', () => {
    const { container } = render(
      <Accordion>
        <AccordionItem value="a">
          <AccordionTrigger step={1} stepLabel={(n, s) => `Stage ${n} is ${s}: `}>
            Connect
          </AccordionTrigger>
          <AccordionContent>x</AccordionContent>
        </AccordionItem>
      </Accordion>,
    )
    expect(container.querySelector('.sr-only')?.textContent).toBe('Stage 1 is upcoming: ')
  })
})

describe('Accordion disabled', () => {
  it('locks every trigger when the accordion is disabled', async () => {
    render(<Accordion disabled>{sections()}</Accordion>)
    for (const name of ['Alpha', 'Beta', 'Gamma']) expect(trigger(name)).toBeDisabled()
  })

  it('locks one item', async () => {
    const { container } = render(<Accordion>{sections({ disabled: true })}</Accordion>)
    expect(trigger('Beta')).toBeDisabled()
    expect(trigger('Alpha')).toBeEnabled()
    expect(container.querySelector('[data-disabled]')).toBeInTheDocument()
  })
})

describe('Accordion keys', () => {
  it('moves between triggers with the arrows, wrapping at the ends', async () => {
    render(<Accordion>{sections()}</Accordion>)
    trigger('Alpha').focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(trigger('Beta')).toHaveFocus()
    await userEvent.keyboard('{ArrowDown}{ArrowDown}')
    expect(trigger('Alpha')).toHaveFocus()
    await userEvent.keyboard('{ArrowUp}')
    expect(trigger('Gamma')).toHaveFocus()
  })

  it('jumps with Home and End', async () => {
    render(<Accordion>{sections()}</Accordion>)
    trigger('Beta').focus()
    await userEvent.keyboard('{End}')
    expect(trigger('Gamma')).toHaveFocus()
    await userEvent.keyboard('{Home}')
    expect(trigger('Alpha')).toHaveFocus()
  })

  it('passes over a disabled trigger', async () => {
    render(<Accordion>{sections({ disabled: true })}</Accordion>)
    trigger('Alpha').focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(trigger('Gamma')).toHaveFocus()
  })

  it('leaves other keys alone', async () => {
    render(<Accordion>{sections()}</Accordion>)
    trigger('Alpha').focus()
    await userEvent.keyboard('a')
    expect(trigger('Alpha')).toHaveFocus()
  })

  it('walks only its own triggers, not those of one nested inside', async () => {
    render(
      <Accordion>
        <AccordionItem value="outer">
          <AccordionTrigger>Outer one</AccordionTrigger>
          <AccordionContent>
            <Accordion defaultValue="inner">
              <AccordionItem value="inner">
                <AccordionTrigger>Inner</AccordionTrigger>
                <AccordionContent>x</AccordionContent>
              </AccordionItem>
            </Accordion>
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="outer2">
          <AccordionTrigger>Outer two</AccordionTrigger>
          <AccordionContent>y</AccordionContent>
        </AccordionItem>
      </Accordion>,
    )
    trigger('Outer one').focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(trigger('Outer two')).toHaveFocus()
  })

  it('lets the caller take a click or a key first', async () => {
    const onClick = vi.fn((e) => e.preventDefault())
    const onKeyDown = vi.fn((e) => e.preventDefault())
    render(
      <Accordion>
        <AccordionItem value="a">
          <AccordionTrigger onClick={onClick} onKeyDown={onKeyDown}>
            Alpha
          </AccordionTrigger>
          <AccordionContent>x</AccordionContent>
        </AccordionItem>
        <AccordionItem value="b">
          <AccordionTrigger>Beta</AccordionTrigger>
          <AccordionContent>y</AccordionContent>
        </AccordionItem>
      </Accordion>,
    )
    await userEvent.click(trigger('Alpha'))
    expect(onClick).toHaveBeenCalledTimes(1)
    expect(expanded('Alpha')).toBe(false)
    trigger('Alpha').focus()
    await userEvent.keyboard('{ArrowDown}')
    expect(onKeyDown).toHaveBeenCalled()
    expect(trigger('Alpha')).toHaveFocus()
  })
})

describe('Accordion parts outside their parents', () => {
  it('refuse to render', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() =>
      render(
        <AccordionItem value="a">
          <span />
        </AccordionItem>,
      ),
    ).toThrow('AccordionItem must be used inside Accordion')
    expect(() =>
      render(
        <Accordion>
          <AccordionTrigger>x</AccordionTrigger>
        </Accordion>,
      ),
    ).toThrow('AccordionTrigger must be used inside AccordionItem')
    expect(() =>
      render(
        <Accordion>
          <AccordionContent>x</AccordionContent>
        </Accordion>,
      ),
    ).toThrow('AccordionContent must be used inside AccordionItem')
  })
})
