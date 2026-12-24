// The names that were renamed after v1.37.0, used the old way: each works for
// one release. Delete a case, or the whole file, when its old name goes.
import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState, type ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { PersonaMenu } from '../src/chat/components/persona-menu'
import { RecentChatsPanel } from '../src/chat/components/recent-chats-panel'
import { SourcePicker } from '../src/chat/components/source-picker'
import { FollowupChips } from '../src/chat/components/followup-chips'
import { SuggestedQuestions } from '../src/chat/components/suggestions/suggested-questions'
import { SuggestionList } from '../src/chat/components/suggestions/suggestion-list'
import { CodeEditor } from '../src/components/code-editor'
import { ActiveFacetChips } from '../src/components/facet-filters/active-facet-chips'
import { LoadError } from '../src/components/load-error'
import { ContentWidthPicker } from '../src/components/settings/content-width-picker'
import { ContentWidthToggle } from '../src/components/settings/content-width-toggle'
import { ConversationMapStylePicker } from '../src/components/settings/conversation-map-style-picker'
import { FeatureToggles } from '../src/components/settings/feature-toggles'
import { HighlightPicker } from '../src/components/settings/highlight-picker'
import { PalettePicker } from '../src/components/settings/palette-picker'
import { QueueStylePicker } from '../src/components/settings/queue-style-picker'
import { ThemeModePicker } from '../src/components/settings/theme-mode-picker'
import { SideDialog } from '../src/components/side-dialog'
import { MenuPanelSearch } from '../src/components/side-menu/panel-parts'
import { SlideOver } from '../src/components/slide-over'
import { TenantSwitcher } from '../src/components/tenant-switcher'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../src/primitives/accordion'
import { Alert, type AlertTone } from '../src/primitives/alert'
import { Button } from '../src/primitives/button'
import { DateField, DateRangeField } from '../src/primitives/date-field'
import { DatePicker } from '../src/primitives/date-picker'
import { Pill } from '../src/primitives/pill'
import { PillList } from '../src/primitives/pill-list'
import { Popover } from '../src/primitives/popover'
import { SearchField } from '../src/primitives/search-field'
import { SectionLabel } from '../src/primitives/section-label'
import { Select } from '../src/primitives/select'
import { StatTile } from '../src/primitives/stat-tile'
import { Switch } from '../src/primitives/switch'
import { RunLog } from '../src/workflows/components/run-log'

/** Clicks the control named, and reports what the callback was given. */
async function picks(ui: (spy: () => void) => ReactNode, role: string, name: string | RegExp) {
  const spy = vi.fn()
  render(<>{ui(spy)}</>)
  await userEvent.click(screen.getByRole(role, { name }))
  return spy
}

describe('onChange, renamed to onValueChange', () => {
  it.each([
    [
      'PalettePicker',
      (spy: () => void) => (
        <PalettePicker
          options={[
            { id: 'navy', label: 'Navy', canvas: '#fff', panel: '#fff', action: '#00f' },
            { id: 'deep', label: 'Deep', canvas: '#fff', panel: '#fff', action: '#008' },
          ]}
          value="navy"
          onChange={spy}
        />
      ),
      'Deep',
      'deep',
    ],
    [
      'HighlightPicker',
      (spy: () => void) => (
        <HighlightPicker
          options={[
            { id: 'orange', label: 'Orange', swatch: '#f80' },
            { id: 'teal', label: 'Teal', swatch: '#088' },
          ]}
          value="orange"
          onChange={spy}
        />
      ),
      'Teal',
      'teal',
    ],
    [
      'ContentWidthPicker',
      (spy: () => void) => <ContentWidthPicker value="standard" onChange={spy} />,
      'Wide',
      'wide',
    ],
    [
      'ConversationMapStylePicker',
      (spy: () => void) => <ConversationMapStylePicker value="corner" onChange={spy} />,
      'Outline',
      'outline',
    ],
    [
      'QueueStylePicker',
      (spy: () => void) => <QueueStylePicker value="simple" onChange={spy} />,
      'Advanced',
      'advanced',
    ],
  ])('%s', async (_, ui, name, expected) => {
    expect(await picks(ui, 'radio', name)).toHaveBeenCalledWith(expected)
  })

  it('ThemeModePicker', async () => {
    const spy = await picks(
      (onChange) => <ThemeModePicker value="light" onChange={onChange} />,
      'button',
      'Dark',
    )
    expect(spy).toHaveBeenCalledWith('dark')
  })

  it('ContentWidthToggle', async () => {
    const spy = await picks(
      (onChange) => <ContentWidthToggle value="standard" onChange={onChange} widenLabel="Widen" />,
      'button',
      'Widen',
    )
    expect(spy).toHaveBeenCalledWith('wide')
  })

  it('text fields', async () => {
    const editor = vi.fn()
    const search = vi.fn()
    render(
      <>
        <CodeEditor label="Config" value="a" onChange={editor} />
        <MenuPanelSearch label="Find" value="" onChange={search} />
      </>,
    )
    await userEvent.type(screen.getByRole('textbox', { name: 'Config' }), 'b')
    await userEvent.type(screen.getByRole('searchbox', { name: 'Find' }), 'x')
    expect(editor).toHaveBeenCalledWith('ab')
    expect(search).toHaveBeenCalledWith('x')
  })

  it('date fields', async () => {
    // The calendar opens over the page, which jsdom reads as unclickable.
    const user = userEvent.setup({ pointerEventsCheck: 0 })
    const one = vi.fn()
    const range = vi.fn()
    render(
      <>
        <DateField label="Due date" value="2026-09-30" onChange={one} />
        <DateRangeField
          label="Period"
          value={{ from: '2026-09-01', to: '2026-09-02' }}
          onChange={range}
        />
      </>,
    )
    await user.clear(screen.getByRole('textbox', { name: 'Due date' }))
    await user.tab()
    expect(one).toHaveBeenCalledWith(null)
    await user.click(screen.getByRole('button', { name: /Period/ }))
    await user.click(await screen.findByRole('gridcell', { name: /September 14th, 2026/ }))
    await user.click(await screen.findByRole('gridcell', { name: /September 20th, 2026/ }))
    await user.click(screen.getByRole('button', { name: 'Apply' }))
    expect(range).toHaveBeenCalledWith({ from: '2026-09-14', to: '2026-09-20' })
  })

  it('DatePicker', async () => {
    const spy = await picks(
      (onChange) => <DatePicker label="Due date" value="2026-03-10" onChange={onChange} />,
      'gridcell',
      /March 20th, 2026/,
    )
    expect(spy).toHaveBeenCalledWith('2026-03-20')
  })

  it('Select', async () => {
    const spy = vi.fn()
    render(<Select aria-label="Fruit" options={[{ value: 'fig', label: 'Fig' }]} onChange={spy} />)
    await userEvent.click(screen.getByRole('combobox', { name: 'Fruit' }))
    await userEvent.click(screen.getByRole('option', { name: 'Fig' }))
    expect(spy).toHaveBeenCalledWith('fig')
  })

  it('SourcePicker', async () => {
    const spy = await picks(
      (onChange) => (
        <SourcePicker
          sources={[{ id: 'drive', name: 'Shared drive' }]}
          value={{ picked: [{ id: 'drive', name: 'Shared drive' }], range: 'any' }}
          onChange={onChange}
        />
      ),
      'button',
      'Read all sources again',
    )
    expect(spy).toHaveBeenCalledWith({ picked: [], range: 'any' })
  })

  it('Switch, now onCheckedChange', async () => {
    const spy = await picks(
      (onChange) => <Switch label="Sources" checked={false} onChange={onChange} />,
      'switch',
      'Sources',
    )
    expect(spy).toHaveBeenCalledWith(true)
  })

  it('FeatureToggles, now onFlagChange', async () => {
    const spy = await picks(
      (onChange) => (
        <FeatureToggles
          catalogue={[
            { id: 'chat', title: 'Chat', features: [{ id: 'sources', label: 'Show sources' }] },
          ]}
          flags={{ sources: false }}
          onChange={onChange}
        />
      ),
      'switch',
      /Show sources/,
    )
    expect(spy).toHaveBeenCalledWith('sources', true)
  })

  it('PersonaMenu takes persona and onChange', async () => {
    const onChange = vi.fn()
    render(
      <PersonaMenu
        personas={[
          { id: 'a', name: 'Analyst', hint: 'Numbers' },
          { id: 'l', name: 'Legal', hint: 'Contracts' },
        ]}
        persona="a"
        compact={false}
        onChange={onChange}
      />,
    )
    await userEvent.click(screen.getAllByRole('button', { name: /Analyst/ })[0])
    await userEvent.click(screen.getByRole('button', { name: /Legal/ }))
    expect(onChange).toHaveBeenCalledWith('l')
  })
})

describe('onClose, renamed to onOpenChange', () => {
  it('Popover closes on Escape', () => {
    const onClose = vi.fn()
    function Host() {
      const [anchor, setAnchor] = useState<HTMLElement | null>(null)
      return (
        <>
          <span ref={setAnchor}>Anchor</span>
          <Popover anchor={anchor} open label="More" width={200} onClose={onClose}>
            Inside
          </Popover>
        </>
      )
    }
    render(<Host />)
    fireEvent.keyDown(screen.getByText('Inside'), { key: 'Escape' })
    expect(onClose).toHaveBeenCalled()
  })

  it('SlideOver and RunLog', async () => {
    const drawer = vi.fn()
    const log = vi.fn()
    render(
      <>
        <RunLog
          entries={[]}
          trimmed={0}
          open
          stepTitles={new Map()}
          onSelectStep={() => {}}
          onClose={log}
        />
        <SlideOver open label="filters" onClose={drawer}>
          Body
        </SlideOver>
      </>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Close filters' }))
    expect(drawer).toHaveBeenCalled()
  })

  it('SideDialog', async () => {
    // jsdom has no modal dialog: stand-ins that keep `open` honest.
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.setAttribute('open', '')
    }
    HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
      this.removeAttribute('open')
    }
    const onClose = vi.fn()
    render(
      <SideDialog open title="Details" onClose={onClose}>
        Body
      </SideDialog>,
    )
    await userEvent.click(screen.getByRole('button', { name: /close/i }))
    expect(onClose).toHaveBeenCalled()
  })
})

describe('other renamed props', () => {
  it('onPick, now onSelect', async () => {
    const chip = vi.fn()
    const question = vi.fn()
    const row = vi.fn()
    render(
      <>
        <FollowupChips items={['Why?']} onPick={chip} />
        <SuggestedQuestions suggestions={[{ text: 'What changed?' }]} onPick={question} />
        <SuggestionList
          id="sg"
          label="Matches"
          items={[{ text: 'Renewal terms' }]}
          query=""
          active={0}
          compact={false}
          onPick={row}
        />
      </>,
    )
    await userEvent.click(screen.getByRole('button', { name: /Why/ }))
    await userEvent.click(screen.getByRole('button', { name: /What changed/ }))
    const option = screen.getByRole('option', { name: /Renewal terms/ })
    expect(option).toHaveAttribute('aria-selected', 'true')
    fireEvent.mouseDown(option)
    expect(chip).toHaveBeenCalledWith('Why?')
    expect(question).toHaveBeenCalledWith('What changed?')
    expect(row).toHaveBeenCalledWith('Renewal terms')
  })

  it('currentId, now activeId', () => {
    render(
      <TenantSwitcher
        tenants={[
          { id: 'acme', name: 'Acme Holdings', initials: 'AH' },
          { id: 'globex', name: 'Globex', initials: 'GX' },
        ]}
        currentId="globex"
        onSelect={() => {}}
      />,
    )
    expect(screen.getByRole('button', { name: /Switch tenant/ })).toHaveAccessibleName(/Globex/)
  })

  it('emptyLabel, now empty', () => {
    render(<RecentChatsPanel chats={[]} activeId="" onSelect={() => {}} emptyLabel="Nothing yet" />)
    expect(screen.getByText('Nothing yet')).toBeInTheDocument()
  })

  it('a pill’s leadingIcon, onClose and closeLabel', async () => {
    const onClose = vi.fn()
    render(
      <>
        <Pill leadingIcon={<svg data-testid="one" />} onClose={onClose} closeLabel="Clear">
          Finance
        </Pill>
        <PillList items={[{ id: 'a', label: 'Legal', leadingIcon: <svg data-testid="two" /> }]} />
      </>,
    )
    await userEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(onClose).toHaveBeenCalled()
    expect(screen.getByTestId('one')).toBeInTheDocument()
    expect(screen.getByTestId('two')).toBeInTheDocument()
  })

  it('onRemoveCustom, now onRemoveCustomFacet', async () => {
    const spy = vi.fn()
    render(
      <ActiveFacetChips
        groups={[]}
        selection={{}}
        queries={[]}
        customFacets={[{ id: 'custom', type: 'Supplier', value: 'Acme' }]}
        onRemoveValue={() => {}}
        onClearGroup={() => {}}
        onClearAll={() => {}}
        onRemoveCustom={spy}
        title="Active"
        clearAllLabel="Clear all"
        emptyHint="None"
      />,
    )
    await userEvent.click(screen.getByRole('button', { name: /Acme/ }))
    expect(spy).toHaveBeenCalledWith('custom')
  })

  it('fieldSize, now size', () => {
    render(
      <>
        <SearchField label="Old" fieldSize="sm" />
        <SearchField label="New" size="sm" />
      </>,
    )
    const old = screen.getByLabelText('Old')
    const now = screen.getByLabelText('New')
    expect(old.parentElement!.className).toBe(now.parentElement!.className)
  })

  it('LoadError size, now variant', () => {
    const at = (ui: ReactNode) => render(<>{ui}</>).container.innerHTML
    expect(
      at(
        <LoadError size="page" title="Gone">
          Try again
        </LoadError>,
      ),
    ).toBe(
      at(
        <LoadError variant="page" title="Gone">
          Try again
        </LoadError>,
      ),
    )
  })
})

describe('renamed values', () => {
  const html = (ui: ReactNode) => render(<>{ui}</>).container.innerHTML

  it('StatTile small and large are sm and lg', () => {
    expect(html(<StatTile size="small" value="1" label="Runs" />)).toBe(
      html(<StatTile size="sm" value="1" label="Runs" />),
    )
    expect(html(<StatTile size="large" value="1" label="Runs" />)).toBe(
      html(<StatTile size="lg" value="1" label="Runs" />),
    )
  })

  it('SectionLabel caution is warning', () => {
    expect(html(<SectionLabel tone="caution">Note</SectionLabel>)).toBe(
      html(<SectionLabel tone="warning">Note</SectionLabel>),
    )
  })

  it('a destructive button is danger-solid', () => {
    expect(html(<Button variant="destructive">Delete</Button>)).toBe(
      html(<Button variant="danger-solid">Delete</Button>),
    )
  })

  it('an error alert is a danger alert', () => {
    const alert = (tone: AlertTone) => <Alert tone={tone} title="Failed" />
    expect(html(alert('error'))).toBe(
      html(alert('danger')).replace('data-tone="danger"', 'data-tone="error"'),
    )
  })

  it('a complete step is done, and keeps its data-status', () => {
    const { container } = render(
      <Accordion>
        <AccordionItem value="a">
          <AccordionTrigger step={2} status="complete">
            Check
          </AccordionTrigger>
          <AccordionContent>Body</AccordionContent>
        </AccordionItem>
      </Accordion>,
    )
    expect(container.querySelector('.sr-only')?.textContent).toBe('Step 2, done: ')
    expect(screen.getByRole('button', { name: /Check/ })).toHaveAttribute('data-status', 'complete')
    expect(container.querySelector('.ui-accordion__marker svg')).toBeInTheDocument()
  })
})
