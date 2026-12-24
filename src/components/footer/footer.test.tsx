import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { NavigateProvider } from '../../primitives/link'
import { Footer } from './footer'
import type { FooterLink } from './types'

// jsdom has no top layer: `showModal` and `close` only have to flip `open`.
beforeAll(() => {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '')
  }
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open')
  }
})
afterEach(() => vi.unstubAllGlobals())

/** A window that matches only the media queries named. */
function stubWindow(...matching: string[]) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: matching.includes(query),
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }))
}

const links: FooterLink[] = [
  { label: 'Privacy', href: '#privacy' },
  { label: 'Documentation', href: 'https://example.com/docs', external: true },
]
const supportLink: FooterLink = {
  label: 'Support',
  modal: { content: <p>Check the builds in the footer.</p> },
}
const base = { appName: 'Acme', copyright: '© 2026 Acme, Inc.' }

describe('Footer', () => {
  it('is the page’s content-info landmark, with the name and the small print', () => {
    render(<Footer {...base} density="comfortable" />)
    const footer = screen.getByRole('contentinfo')
    expect(footer).toHaveTextContent('Acme')
    expect(footer).toHaveTextContent('© 2026 Acme, Inc.')
  })

  it('says all rights reserved after the copyright, in words the host can change or drop', () => {
    const { rerender } = render(<Footer {...base} />)
    expect(screen.getByRole('contentinfo')).toHaveTextContent(
      '© 2026 Acme, Inc. All rights reserved.',
    )
    rerender(<Footer {...base} rights="Tous droits réservés." />)
    expect(screen.getByRole('contentinfo')).toHaveTextContent(
      '© 2026 Acme, Inc. Tous droits réservés.',
    )
    expect(screen.getByRole('contentinfo')).not.toHaveTextContent('All rights reserved')
    rerender(<Footer {...base} rights={false} />)
    expect(screen.getByRole('contentinfo')).toHaveTextContent('© 2026 Acme, Inc.')
    expect(screen.getByRole('contentinfo')).not.toHaveTextContent('rights')
  })

  it('makes the name a link home only when given somewhere to go', () => {
    const { rerender } = render(<Footer {...base} density="comfortable" />)
    expect(screen.queryByRole('link')).toBeNull()
    rerender(<Footer {...base} density="comfortable" homeHref="#home" />)
    expect(screen.getByRole('link', { name: 'Acme, go to Home' })).toHaveAttribute('href', '#home')
  })

  it('lists the links in a navigation landmark with a name of its own', () => {
    const { rerender } = render(<Footer {...base} links={links} />)
    const nav = screen.getByRole('navigation', { name: 'Help and legal' })
    expect(
      within(nav)
        .getAllByRole('link')
        .map((a) => a.textContent),
    ).toEqual(['Privacy', 'Documentation (opens in a new tab)'])
    rerender(<Footer {...base} links={links} linksLabel="Aide et mentions légales" />)
    expect(screen.getByRole('navigation', { name: 'Aide et mentions légales' })).toBeVisible()
  })

  it('draws no navigation when it has no links', () => {
    const { rerender } = render(<Footer {...base} />)
    expect(screen.queryByRole('navigation')).toBeNull()
    rerender(<Footer {...base} links={[]} />)
    expect(screen.queryByRole('navigation')).toBeNull()
  })

  it('shows the Status link to whoever the host gives it to, and to no one else', () => {
    const status: FooterLink = { label: 'Status', href: '#status' }
    const { rerender } = render(<Footer {...base} links={[...links, status]} />)
    expect(screen.getByRole('link', { name: 'Status' })).toHaveAttribute('href', '#status')
    // The footer has no role to check: a member's list simply has no such link.
    rerender(<Footer {...base} links={links} />)
    expect(screen.queryByRole('link', { name: 'Status' })).toBeNull()
  })

  it('opens an external link in a new tab, and says so to a screen reader', () => {
    render(<Footer {...base} links={links} externalLabel="ouvre un nouvel onglet" />)
    const docs = screen.getByRole('link', { name: 'Documentation (ouvre un nouvel onglet)' })
    expect(docs).toHaveAttribute('target', '_blank')
    expect(docs).toHaveAttribute('rel', 'noopener noreferrer')
    const privacy = screen.getByRole('link', { name: 'Privacy' })
    expect(privacy).not.toHaveAttribute('target')
    expect(privacy).not.toHaveAttribute('rel')
  })

  it('hands an internal link to the host’s router and never an external one', async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn((_href: string, event: { preventDefault(): void }) =>
      event.preventDefault(),
    )
    render(<Footer {...base} links={links} onNavigate={onNavigate} />)
    await user.click(screen.getByRole('link', { name: 'Privacy' }))
    expect(onNavigate).toHaveBeenCalledWith('#privacy', expect.anything())
    onNavigate.mockClear()
    await user.click(screen.getByRole('link', { name: /Documentation/ }))
    expect(onNavigate).not.toHaveBeenCalled()
  })

  it('keeps an external link out of a router set once for the app', async () => {
    const user = userEvent.setup()
    const route = vi.fn((_href: string, event: { preventDefault(): void }) =>
      event.preventDefault(),
    )
    render(
      <NavigateProvider value={route}>
        <Footer {...base} links={links} />
      </NavigateProvider>,
    )
    await user.click(screen.getByRole('link', { name: /Documentation/ }))
    expect(route).not.toHaveBeenCalled()
    await user.click(screen.getByRole('link', { name: 'Privacy' }))
    expect(route).toHaveBeenCalledTimes(1)
  })
})

describe('Footer links that open a dialog', () => {
  it('is a button that says it opens a dialog, with no address', () => {
    render(<Footer {...base} links={[supportLink, ...links]} />)
    const support = screen.getByRole('button', { name: 'Support' })
    expect(support).toHaveAttribute('aria-haspopup', 'dialog')
    expect(support).not.toHaveAttribute('href')
    expect(screen.getAllByRole('link')).toHaveLength(2)
  })

  it('opens the content in a dialog named by the link, and closes it again', async () => {
    const user = userEvent.setup()
    render(<Footer {...base} links={[supportLink]} />)
    expect(screen.queryByRole('dialog')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Support' }))
    const dialog = screen.getByRole('dialog', { name: 'Support' })
    expect(dialog).toHaveTextContent('Check the builds in the footer.')
    await user.click(within(dialog).getByRole('button', { name: 'Close dialog' }))
    expect(document.querySelector('dialog')).not.toHaveAttribute('open')
  })

  it('takes its title, description, size and close label from the link', async () => {
    const user = userEvent.setup()
    render(
      <Footer
        {...base}
        links={[
          {
            label: 'Help',
            modal: {
              title: 'Troubleshooting',
              description: 'Start with the question closest to yours.',
              content: <p>Steps</p>,
              closeLabel: 'Fermer',
            },
          },
        ]}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Help' }))
    const dialog = screen.getByRole('dialog', { name: 'Troubleshooting' })
    expect(dialog).toHaveAccessibleDescription('Start with the question closest to yours.')
    expect(within(dialog).getByRole('button', { name: 'Fermer' })).toBeInTheDocument()
  })

  it('opens the dialog of the link pressed when two links have one', async () => {
    const user = userEvent.setup()
    render(
      <Footer
        {...base}
        links={[
          supportLink,
          { label: 'Status guide', modal: { content: <p>If the notice is red.</p> } },
        ]}
      />,
    )
    await user.click(screen.getByRole('button', { name: 'Status guide' }))
    expect(screen.getByRole('dialog', { name: 'Status guide' })).toHaveTextContent(
      'If the notice is red.',
    )
  })

  it('keeps the same dialog open when a link comes in before it', async () => {
    const user = userEvent.setup()
    const { rerender } = render(<Footer {...base} links={[supportLink]} />)
    await user.click(screen.getByRole('button', { name: 'Support' }))
    expect(screen.getByRole('dialog', { name: 'Support' })).toBeInTheDocument()
    // An admin signs in, and the host puts a Status link first.
    rerender(<Footer {...base} links={[{ label: 'Status', href: '#status' }, supportLink]} />)
    expect(screen.getByRole('dialog', { name: 'Support' })).toHaveTextContent(
      'Check the builds in the footer.',
    )
  })

  it('draws the dialog beside the footer, so it does not take the navy’s colours', async () => {
    const user = userEvent.setup()
    render(<Footer {...base} links={[supportLink]} />)
    await user.click(screen.getByRole('button', { name: 'Support' }))
    expect(screen.getByRole('contentinfo')).not.toContainElement(screen.getByRole('dialog'))
  })

  it('never hands a dialog link to the router', async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()
    render(<Footer {...base} links={[supportLink]} onNavigate={onNavigate} />)
    await user.click(screen.getByRole('button', { name: 'Support' }))
    expect(onNavigate).not.toHaveBeenCalled()
  })
})

describe('Footer builds', () => {
  it('lists each build as a term and its value, in a row of its own when full', () => {
    const builds = [
      { label: 'UI', value: '1.9.4' },
      { label: 'API', value: '2.14.0' },
    ]
    const { container, rerender } = render(
      <Footer {...base} density="comfortable" builds={builds} />,
    )
    expect(screen.getAllByRole('term').map((t) => t.textContent)).toEqual(['UI', 'API'])
    expect(screen.getAllByRole('definition').map((d) => d.textContent)).toEqual(['1.9.4', '2.14.0'])
    expect(container.querySelector('[data-footer-build]')).not.toBeNull()
    rerender(<Footer {...base} density="comfortable" builds={[]} />)
    expect(container.querySelector('[data-footer-build]')).toBeNull()
  })

  it('shows a dash for a build that is not known, and reads it as unavailable', () => {
    const builds = [{ label: 'UI', value: '1.9.4' }, { label: 'API' }]
    const { rerender } = render(<Footer {...base} builds={builds} />)
    const api = screen.getAllByRole('definition')[1]
    expect(api).toHaveTextContent('—unavailable')
    expect(api.querySelector('[aria-hidden="true"]')).toHaveTextContent('—')
    rerender(<Footer {...base} builds={builds} unavailableLabel="indisponible" />)
    expect(screen.getAllByRole('definition')[1]).toHaveTextContent('—indisponible')
  })

  it('draws no build row when it has no builds', () => {
    const { container } = render(<Footer {...base} density="comfortable" links={links} />)
    expect(container.querySelector('[data-footer-build]')).toBeNull()
  })
})

describe('Footer density', () => {
  it('is full when asked to be, with the name and the mark', () => {
    const { container } = render(
      <Footer {...base} density="comfortable" builds={[{ label: 'UI', value: '1' }]} />,
    )
    expect(screen.getByRole('contentinfo')).toHaveAttribute('data-density', 'comfortable')
    expect(screen.getByRole('contentinfo')).toHaveTextContent('Acme')
    expect(container.querySelector('[data-footer-build]')).not.toBeNull()
  })

  it('is compact when asked to be: one row, and the name is left to the top bar', () => {
    const { container } = render(
      <Footer {...base} density="compact" links={links} builds={[{ label: 'UI', value: '1' }]} />,
    )
    const footer = screen.getByRole('contentinfo')
    expect(footer).toHaveAttribute('data-density', 'compact')
    expect(footer).not.toHaveTextContent(/^Acme/)
    expect(container.querySelector('[data-footer-build]')).toBeNull()
    // The small print, the builds and the links are all still there.
    expect(footer).toHaveTextContent('© 2026 Acme, Inc. All rights reserved.')
    expect(screen.getByRole('term')).toHaveTextContent('UI')
    expect(screen.getByRole('navigation')).toBeInTheDocument()
  })

  it('keeps the mark when compact, without the name, and the mark goes home', () => {
    const { container, rerender } = render(<Footer {...base} density="compact" homeHref="#home" />)
    expect(container.querySelector('.ui-orb')).not.toBeNull()
    // The mark has no words, so the link carries the name for a screen reader.
    const home = screen.getByRole('link', { name: 'Acme, go to Home' })
    expect(home).toHaveAttribute('href', '#home')
    expect(home).toContainElement(container.querySelector('.ui-orb') as HTMLElement)
    expect(screen.getByRole('contentinfo')).not.toHaveTextContent(/^Acme/)
    // With nowhere to go it is only a mark: no link, and nothing for a screen reader.
    rerender(<Footer {...base} density="compact" />)
    expect(container.querySelector('.ui-orb')).not.toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
  })

  it('hands the compact mark to the host’s router', async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn((_href: string, event: { preventDefault(): void }) =>
      event.preventDefault(),
    )
    render(<Footer {...base} density="compact" homeHref="#home" onNavigate={onNavigate} />)
    await user.click(screen.getByRole('link', { name: 'Acme, go to Home' }))
    expect(onNavigate).toHaveBeenCalledWith('#home', expect.anything())
  })

  it('is full on a wide window and compact on a smaller laptop or a tablet, by default', () => {
    stubWindow()
    const { unmount } = render(<Footer {...base} />)
    expect(screen.getByRole('contentinfo')).toHaveAttribute('data-density', 'comfortable')
    unmount()
    stubWindow('(max-width: 1366px)')
    render(<Footer {...base} />)
    expect(screen.getByRole('contentinfo')).toHaveAttribute('data-density', 'compact')
  })

  it('takes the widest window it calls compact from `compactMaxWidth`', () => {
    stubWindow('(max-width: 1024px)')
    const { rerender } = render(<Footer {...base} compactMaxWidth={1024} />)
    expect(screen.getByRole('contentinfo')).toHaveAttribute('data-density', 'compact')
    // The default 1366 is a different question, and this window does not answer it.
    rerender(<Footer {...base} />)
    expect(screen.getByRole('contentinfo')).toHaveAttribute('data-density', 'comfortable')
  })

  it('does not look at the window when told its density', () => {
    stubWindow('(max-width: 1366px)')
    render(<Footer {...base} density="comfortable" />)
    expect(screen.getByRole('contentinfo')).toHaveAttribute('data-density', 'comfortable')
  })
})

describe('Footer tone and glass', () => {
  it('is navy with glass by default, and says which tone it wears', () => {
    const { container } = render(<Footer {...base} />)
    expect(screen.getByRole('contentinfo')).toHaveAttribute('data-tone', 'brand')
    expect(container.querySelector('[data-glass-dots="corner"]')).not.toBeNull()
  })

  it('takes another glass, or none', () => {
    const { container, rerender } = render(<Footer {...base} glass="pool" />)
    expect(container.querySelector('[data-glass-dots="pool"]')).not.toBeNull()
    rerender(<Footer {...base} glass={false} />)
    expect(container.querySelector('[data-glass-dots]')).toBeNull()
    expect(screen.getByRole('contentinfo')).toHaveClass('bg-brand-900')
  })

  it('has no glass when quiet, whatever `glass` says', () => {
    const { container } = render(<Footer {...base} tone="quiet" glass="corner" />)
    expect(screen.getByRole('contentinfo')).toHaveAttribute('data-tone', 'quiet')
    expect(container.querySelector('[data-glass-dots]')).toBeNull()
    expect(screen.getByRole('contentinfo')).toHaveClass('bg-canvas')
  })

  it('passes the rest to the footer element', () => {
    render(<Footer {...base} className="mt-8" id="page-foot" aria-label="Page footer" />)
    const footer = screen.getByRole('contentinfo')
    expect(footer).toHaveClass('mt-8')
    expect(footer).toHaveAttribute('id', 'page-foot')
  })
})

describe('Footer look props', () => {
  const boxOf = (container: HTMLElement, selector: string) =>
    (container.querySelector(selector) as HTMLElement).parentElement as HTMLElement

  it('draws the platform’s orb as the mark, in a box of 20px when compact and 16px when full', () => {
    const { container, rerender } = render(<Footer {...base} density="compact" />)
    expect(boxOf(container, '.ui-orb')).toHaveStyle({ width: '20px', height: '20px' })
    rerender(<Footer {...base} density="comfortable" />)
    expect(boxOf(container, '.ui-orb')).toHaveStyle({ width: '16px', height: '16px' })
  })

  it('swaps the orb for the host’s mark, which is fitted to the same box', () => {
    const { container } = render(
      <Footer {...base} density="compact" mark={<svg data-testid="logo" />} />,
    )
    expect(container.querySelector('.ui-orb')).toBeNull()
    expect(boxOf(container, '[data-testid="logo"]')).toHaveStyle({ width: '20px', height: '20px' })
  })

  it('sizes the mark’s box with `markSize`, whatever the density', () => {
    const { container, rerender } = render(<Footer {...base} density="compact" markSize={28} />)
    expect(boxOf(container, '.ui-orb')).toHaveStyle({ width: '28px', height: '28px' })
    rerender(<Footer {...base} density="comfortable" markSize={24} />)
    expect(boxOf(container, '.ui-orb')).toHaveStyle({ width: '24px', height: '24px' })
  })

  it('draws no mark with `null`: compact has no link home, and full keeps the name’s', () => {
    const { container, rerender } = render(
      <Footer {...base} density="compact" homeHref="#home" mark={null} />,
    )
    expect(container.querySelector('.ui-orb')).toBeNull()
    expect(screen.queryByRole('link')).toBeNull()
    rerender(<Footer {...base} density="comfortable" homeHref="#home" mark={null} />)
    expect(container.querySelector('.ui-orb')).toBeNull()
    expect(screen.getByRole('link', { name: 'Acme, go to Home' })).toHaveTextContent('Acme')
  })

  it('aligns to the start unless told to centre, in either density', () => {
    const column = (container: HTMLElement) =>
      container.querySelector('footer > div') as HTMLElement
    const { container, rerender } = render(<Footer {...base} glass={false} density="compact" />)
    expect(screen.getByRole('contentinfo')).toHaveAttribute('data-align', 'start')
    expect(column(container)).toHaveClass('justify-between')
    rerender(<Footer {...base} glass={false} density="compact" align="center" />)
    expect(screen.getByRole('contentinfo')).toHaveAttribute('data-align', 'center')
    expect(column(container)).toHaveClass('justify-center', 'text-center')
    rerender(<Footer {...base} glass={false} density="comfortable" align="center" />)
    expect(column(container)).toHaveClass('items-center', 'text-center')
  })

  it('centres the links and the builds too when centred', () => {
    render(
      <Footer
        {...base}
        density="comfortable"
        align="center"
        links={links}
        builds={[{ label: 'UI', value: '1' }]}
      />,
    )
    expect(screen.getByRole('list')).toHaveClass('justify-center')
    expect(screen.getByRole('term').closest('dl')).toHaveClass('justify-center')
  })

  it('sits in the page column, or in the one it is given', () => {
    const column = (container: HTMLElement) =>
      container.querySelector('footer > div') as HTMLElement
    const { container, rerender } = render(<Footer {...base} glass={false} />)
    expect(column(container)).toHaveClass('max-w-[1180px]', 'px-8')
    // The page's own column, so it widens with the page under the Wide content width.
    expect(column(container)).toHaveClass('wide:max-w-none', 'wide:px-6')
    rerender(<Footer {...base} glass={false} columnClassName="w-full px-6" />)
    expect(column(container)).toHaveClass('w-full', 'px-6')
    expect(column(container)).not.toHaveClass('max-w-[1180px]')
  })

  it('underlines a link on hover, or always', () => {
    const { rerender } = render(<Footer {...base} links={links} />)
    expect(screen.getByRole('link', { name: 'Privacy' })).toHaveClass('hover:underline')
    expect(screen.getByRole('link', { name: 'Privacy' })).not.toHaveClass('underline')
    rerender(<Footer {...base} links={links} linkUnderline="always" />)
    expect(screen.getByRole('link', { name: 'Privacy' })).toHaveClass('underline')
    rerender(<Footer {...base} links={[supportLink]} linkUnderline="always" />)
    expect(screen.getByRole('button', { name: 'Support' })).toHaveClass('underline')
  })

  it('draws the hairline over the builds, unless told not to', () => {
    const builds = [{ label: 'UI', value: '1' }]
    const { container, rerender } = render(
      <Footer {...base} density="comfortable" builds={builds} />,
    )
    expect(container.querySelector('[data-footer-build]')).toHaveClass('border-t')
    rerender(<Footer {...base} density="comfortable" builds={builds} showDivider={false} />)
    expect(container.querySelector('[data-footer-build]')).not.toHaveClass('border-t')
  })
})
