import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { NavigateProvider, type NavigateHandler } from '../../primitives/link'
import { PlatformBanner } from './platform-banner'
import type { PlatformBannerProps } from './types'
import { BANNER_KIND_NAMES, BANNER_KINDS } from './platform-banner.fixtures'

// The handlers prevent the default the way a router would, so jsdom is never
// asked to load a page.
const router = () => vi.fn<NavigateHandler>((_href, event) => event.preventDefault())

describe('PlatformBanner', () => {
  it('is an info status by default, with its message', () => {
    render(<PlatformBanner>Runs are delayed</PlatformBanner>)
    const banner = screen.getByRole('status')
    expect(banner).toHaveTextContent('Runs are delayed')
    expect(banner).toHaveAttribute('data-tone', 'info')
    expect(banner.querySelector('svg')).toBeInTheDocument()
  })

  it.each(BANNER_KIND_NAMES)('says the %s notice in words, and in its tone', (name) => {
    const { props }: { props: PlatformBannerProps } = BANNER_KINDS[name]
    render(<PlatformBanner {...props} />)
    const banner = screen.getByRole(props.tone === 'danger' ? 'alert' : 'status')
    expect(banner).toHaveAttribute('data-tone', props.tone)
    expect(banner).toHaveTextContent(String(props.children))
    if (props.label) expect(screen.getByText(String(props.label))).toBeInTheDocument()
    if (props.when) expect(screen.getByText(String(props.when))).toBeInTheDocument()
  })

  it('takes another role', () => {
    render(
      <PlatformBanner tone="danger" role="note">
        Heads up
      </PlatformBanner>,
    )
    expect(screen.getByRole('note')).toBeInTheDocument()
  })

  it('swaps the glyph for another, or takes it away', () => {
    const { rerender } = render(
      <PlatformBanner icon={<b data-testid="mine" />}>Single sign-on</PlatformBanner>,
    )
    expect(screen.getByTestId('mine')).toBeInTheDocument()
    rerender(<PlatformBanner icon={false}>Single sign-on</PlatformBanner>)
    expect(screen.getByRole('status').querySelector('svg')).toBeNull()
  })

  it('shows the kind and the time only when given', () => {
    const { rerender } = render(
      <PlatformBanner label="Maintenance" when="Sat 19 Dec">
        Read-only
      </PlatformBanner>,
    )
    expect(screen.getByText('Maintenance')).toBeInTheDocument()
    expect(screen.getByText('Sat 19 Dec')).toHaveClass('font-mono')
    rerender(<PlatformBanner>Read-only</PlatformBanner>)
    expect(screen.queryByText('Maintenance')).not.toBeInTheDocument()
    expect(screen.queryByText('Sat 19 Dec')).not.toBeInTheDocument()
  })

  it('adds a class and passes the rest to the strip', () => {
    render(
      <PlatformBanner className="mine" data-testid="strip">
        Hi
      </PlatformBanner>,
    )
    expect(screen.getByTestId('strip')).toHaveClass('mine', 'min-h-11')
  })

  describe('the glass', () => {
    const dots = () => screen.getByRole('status').querySelector('[data-glass-dots]')

    it('is on an info banner, and can be turned off', () => {
      const { rerender } = render(<PlatformBanner>New</PlatformBanner>)
      expect(dots()).toBeInTheDocument()
      rerender(<PlatformBanner glass={false}>New</PlatformBanner>)
      expect(dots()).toBeNull()
    })

    it.each(['warning', 'success'] as const)('is not on a %s banner', (tone) => {
      render(<PlatformBanner tone={tone}>Heads up</PlatformBanner>)
      expect(dots()).toBeNull()
    })
  })

  describe('the action', () => {
    const SEE_NEW = { label: 'See what’s new', href: '/whats-new' }
    const STATUS = { label: 'Status page', href: 'https://status.example.com', external: true }

    /** The banner inside a host with a router, which is how a link is usually routed. */
    function renderRouted(props: Partial<PlatformBannerProps>) {
      const navigate = router()
      render(
        <NavigateProvider value={navigate}>
          <PlatformBanner {...props}>Read-only</PlatformBanner>
        </NavigateProvider>,
      )
      return navigate
    }

    it('is a link to an address, routed by the host', () => {
      const navigate = renderRouted({ action: SEE_NEW })
      const link = screen.getByRole('link', { name: SEE_NEW.label })
      expect(link).toHaveAttribute('href', '/whats-new')
      expect(link).not.toHaveAttribute('target')
      expect(link).toHaveClass('h-7')
      fireEvent.click(link)
      expect(navigate).toHaveBeenCalledWith('/whats-new', expect.anything())
    })

    it('can take its own onNavigate', () => {
      const onNavigate = router()
      const navigate = renderRouted({ action: SEE_NEW, onNavigate })
      fireEvent.click(screen.getByRole('link', { name: SEE_NEW.label }))
      expect(onNavigate).toHaveBeenCalledOnce()
      expect(navigate).not.toHaveBeenCalled()
    })

    it('opens a new tab, says so in words, and is not handed to the router', () => {
      const navigate = renderRouted({ action: STATUS })
      const link = screen.getByRole('link', { name: 'Status page (opens in a new tab)' })
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
      expect(link.querySelector('svg')).toBeInTheDocument()
      fireEvent.click(link)
      expect(navigate).not.toHaveBeenCalled()
    })

    it('can say it in another language', () => {
      renderRouted({ action: STATUS, externalLabel: 'se abre en una pestaña nueva' })
      expect(
        screen.getByRole('link', { name: 'Status page (se abre en una pestaña nueva)' }),
      ).toBeInTheDocument()
    })

    it('is a button when it does something on the page', async () => {
      const onClick = vi.fn()
      renderRouted({ action: { label: 'Refresh', onClick } })
      expect(screen.queryByRole('link')).not.toBeInTheDocument()
      await userEvent.click(screen.getByRole('button', { name: 'Refresh' }))
      expect(onClick).toHaveBeenCalledOnce()
    })

    it('is absent when there is none', () => {
      renderRouted({})
      expect(screen.queryByRole('link')).not.toBeInTheDocument()
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })
  })

  describe('dismissing', () => {
    it('has no × unless the host can close it', () => {
      render(<PlatformBanner tone="danger">Runs are delayed</PlatformBanner>)
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })

    it('has a × with a name that can change, and tells the host', async () => {
      const onDismiss = vi.fn()
      const { rerender } = render(<PlatformBanner onDismiss={onDismiss}>New</PlatformBanner>)
      await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
      expect(onDismiss).toHaveBeenCalledOnce()
      rerender(
        <PlatformBanner onDismiss={onDismiss} dismissLabel="Dismiss the all-clear">
          New
        </PlatformBanner>,
      )
      expect(screen.getByRole('button', { name: 'Dismiss the all-clear' })).toHaveAttribute(
        'title',
        'Dismiss the all-clear',
      )
    })
  })
})
