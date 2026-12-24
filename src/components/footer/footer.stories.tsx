import type { Meta, StoryObj } from '@storybook/react-vite'
import { userEvent, within } from 'storybook/test'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../../primitives/accordion'
import { SearchIcon, SideMenuIcon } from '../../primitives/icons'
import { PageBand } from '../page-header'
import { TopBar, TopBarButton } from '../top-bar'
import { Footer } from './footer'
import type { FooterLink } from './types'

const FAQS = [
  {
    value: 'slow',
    question: 'A reply is taking longer than usual',
    answer:
      'A long question across many sources can take a minute. If a service notice shows at the bottom of the page, the platform is slow for everyone: wait a few minutes and ask again.',
  },
  {
    value: 'sources',
    question: 'An answer is missing a source I expected',
    answer:
      'Check that the source is connected under Ingestion, and that your role can see it. A source that is still syncing appears once it finishes.',
  },
  {
    value: 'signed-out',
    question: 'I was signed out',
    answer: 'A session ends after a period of inactivity. Sign in again: your chats are kept.',
  },
  {
    value: 'contact',
    question: 'What should I send to support?',
    answer:
      'Say what you did and what you saw, and include the UI and API builds shown at the bottom of the page, such as UI 1.9.4 and API 2.14.0.',
  },
]

/** What `Support` opens: the questions people ask most, one open at a time. */
function SupportFaqs() {
  return (
    <Accordion type="single" collapsible>
      {FAQS.map((faq) => (
        <AccordionItem key={faq.value} value={faq.value}>
          <AccordionTrigger>{faq.question}</AccordionTrigger>
          <AccordionContent>
            <p className="max-w-[60ch]">{faq.answer}</p>
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  )
}

/** A stand-in for a host's own logo: any `<svg>` or `<img>` is fitted to the mark's box. */
function SampleLogo() {
  return (
    <svg viewBox="0 0 24 24" role="img" aria-label="Acme logo">
      <rect width="24" height="24" rx="6" fill="#fff" />
      <path
        d="M6.5 17.5 12 6.5l5.5 11"
        fill="none"
        stroke="#002a52"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

const LINKS: FooterLink[] = [
  {
    label: 'Support',
    modal: {
      title: 'Support',
      description: 'The questions people ask most.',
      content: <SupportFaqs />,
      size: 'lg',
    },
  },
  { label: 'Privacy', href: '#privacy' },
  { label: 'Terms', href: '#terms' },
  { label: 'Documentation', href: 'https://example.com/docs', external: true },
]

const meta = {
  title: 'Components/Footer',
  component: Footer,
  tags: ['autodocs'],
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'The foot of a platform page: the small print with its rights line, three or four links and the UI and API builds. A link can open a dialog in place, so Support can open its FAQs. On a smaller laptop or a tablet (a window up to 1366px wide) it is compact: one row, with the name left to the top bar. `brand` closes a page in the colour of its top bar; `quiet` is for an app whose bottom edge belongs to something else. The look is up to the host as well: `tone`, `glass` and `density`, the `mark` and its size, `align`, the column width, link underlines and the divider. Every word comes from the host: the footer holds no copy and no clock.',
      },
    },
  },
  args: {
    appName: 'Acme',
    homeHref: '#home',
    copyright: '© 2026 Acme, Inc.',
    links: LINKS,
    builds: [
      { label: 'UI', value: '1.9.4' },
      { label: 'API', value: '2.14.0' },
    ],
  },
} satisfies Meta<typeof Footer>
export default meta
type Story = StoryObj<typeof meta>

/** `auto`: compact up to 1366px wide, full above. Resize the window to see it change. */
export const Default: Story = {}

/** Two rows, with the name and its mark. The builds sit under a hairline. */
export const Full: Story = { args: { density: 'comfortable' } }

/** One row for a smaller laptop or a tablet: the mark, small print and builds on the left, the links on the right. The name is the top bar's. */
export const Compact: Story = { args: { density: 'compact' } }

/** At tablet width the groups wrap rather than squeeze, and every link stays a target. */
export const Tablet: Story = {
  args: { density: 'auto' },
  globals: { viewport: { value: 'tablet', isRotated: false } },
}

/** A link with a `modal` is a button. It opens its content in a dialog, and focus goes back to it on close. */
export const SupportOpen: Story = {
  args: { density: 'compact' },
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Support' }))
  },
}

/**
 * The host adds a Status link for admins only. The footer does not know who is looking, so the
 * list it is given is already the right one; the status page checks the role itself.
 */
export const ForAdmins: Story = {
  args: {
    density: 'compact',
    links: [...LINKS, { label: 'Status', href: '#status' }],
  },
}

/** A build that is not known yet, such as an API that has not answered, shows a dash and is read as unavailable. */
export const ApiUnavailable: Story = {
  args: {
    density: 'compact',
    builds: [{ label: 'UI', value: '1.9.4' }, { label: 'API' }],
  },
}

/** For an app whose bottom edge is a composer or a dock: the canvas, with a hairline on top. */
export const Quiet: Story = { args: { density: 'compact', tone: 'quiet' } }

/** The flat band, with no glass. */
export const Flat: Story = { args: { density: 'comfortable', glass: false } }

/** Name and small print, and nothing else: no links, no builds. */
export const Minimal: Story = {
  args: { density: 'comfortable', links: undefined, builds: undefined },
}

/** `mark` swaps the platform's orb for the host's logo, fitted to `markSize` (here 24px, up from the compact 20). */
export const CustomMark: Story = {
  args: { density: 'compact', mark: <SampleLogo />, markSize: 24 },
}

/** `mark={null}` draws no mark. Compact is then the small print, builds and links alone. */
export const NoMark: Story = { args: { density: 'compact', mark: null } }

/** `align="center"` in a full footer stacks the lines and centres each. */
export const Centred: Story = { args: { density: 'comfortable', align: 'center' } }

/** In a compact footer it keeps one line, centred, and wraps to centred lines when it has to. */
export const CentredCompact: Story = { args: { density: 'compact', align: 'center' } }

/** `linkUnderline="always"` underlines every link, so a link does not depend on colour to be seen. */
export const UnderlinedLinks: Story = { args: { density: 'compact', linkUnderline: 'always' } }

/** `showDivider={false}` takes the hairline off the builds row of a full footer. */
export const NoDivider: Story = { args: { density: 'comfortable', showDivider: false } }

/** `columnClassName` sets the content column: here the whole width, for an app shell with a side menu. */
export const FullWidth: Story = {
  args: { density: 'compact', columnClassName: 'w-full px-6' },
}

/** The footer closes the page the top bar opened. */
export const InAPage: Story = {
  parameters: { layout: 'fullscreen' },
  render: (args) => (
    <div className="flex min-h-svh flex-col bg-canvas">
      <TopBar
        appName="Acme"
        homeHref="#home"
        leading={
          <TopBarButton aria-label="Toggle menu">
            <SideMenuIcon />
          </TopBarButton>
        }
        trailing={
          <TopBarButton aria-label="Search">
            <SearchIcon />
          </TopBarButton>
        }
      />
      <main className="flex flex-1 flex-col">
        <PageBand title="Runs" description="Every run in this workspace, newest first." />
        <div className="mx-auto w-full max-w-[1180px] flex-1 px-8 py-10 max-md:px-4">
          <p className="max-w-prose text-body text-ink-soft">
            The page’s content goes here. The footer sits under it, and at the bottom of the window
            when the page is short.
          </p>
        </div>
      </main>
      <Footer {...args} />
    </div>
  ),
}
