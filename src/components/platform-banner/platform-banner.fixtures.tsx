import { SparklesIcon } from '../../primitives/icons'
import type { PlatformBannerProps } from './types'

/**
 * The five notices a platform sends, as the stories, the unit tests and the
 * browser tests all use them, so a change to a notice is made once.
 *
 * `dismissible` is the host's call and not a prop: an incident stays up, the
 * rest can be closed. The copy is a sample; the banner holds none of its own.
 */
export const BANNER_KINDS = {
  new: {
    dismissible: true,
    props: {
      tone: 'info',
      label: 'New',
      icon: <SparklesIcon width={18} height={18} />,
      children:
        'Run traces are live. Open any run to see each step, its inputs and how long it took.',
      action: { label: 'See what’s new', href: '#whats-new' },
    },
  },
  maintenance: {
    dismissible: true,
    props: {
      tone: 'warning',
      label: 'Maintenance',
      children: 'Workflows and ingestion are read-only while we upgrade the database.',
      when: 'Sat 19 Dec, 02:00–04:00 UTC',
      action: { label: 'Status page', href: 'https://status.example.com', external: true },
    },
  },
  incident: {
    dismissible: false,
    props: {
      tone: 'danger',
      label: 'Incident',
      children: 'Runs are delayed. We’re working on a fix.',
      when: 'Since 14:12 UTC',
      action: { label: 'Follow updates', href: 'https://status.example.com', external: true },
    },
  },
  resolved: {
    dismissible: true,
    props: {
      tone: 'success',
      label: 'Resolved',
      children: 'Runs are back to normal. Anything queued during the delay has now started.',
      when: '14:12–15:03 UTC',
    },
  },
  message: {
    dismissible: true,
    props: {
      tone: 'info',
      children: 'Single sign-on is required from 5 January. Ask your admin to turn it on.',
    },
  },
} satisfies Record<string, { dismissible: boolean; props: PlatformBannerProps }>

export type BannerKind = keyof typeof BANNER_KINDS

export const BANNER_KIND_NAMES = Object.keys(BANNER_KINDS) as BannerKind[]
